"""API grader yang menerima target dan rubrik, bukan kredensial perangkat."""

from __future__ import annotations

import asyncio
import hmac
import logging
import os
from concurrent.futures import ThreadPoolExecutor
from functools import partial
from typing import Annotated

from fastapi import Depends, FastAPI, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from netmiko.exceptions import (
    NetmikoAuthenticationException,
    NetmikoBaseException,
    NetmikoTimeoutException,
)
from pydantic import BaseModel, Field, IPvAnyAddress

from graders.network_grader import (
    RUBRICS,
    allowed_networks,
    collect_outputs,
    evaluate_outputs,
    validate_lab_target,
)

logging.basicConfig(level=os.getenv("LOG_LEVEL", "INFO"))
logger = logging.getLogger("tkj.auto_grader")
bearer = HTTPBearer(auto_error=False)
app = FastAPI(
    title="Auto-Grader Lab TKJ",
    version="1.0.0",
    description="Pemeriksaan baca-saja pada target lab privat yang diizinkan.",
    docs_url=None,
    redoc_url=None,
)
grade_pool = ThreadPoolExecutor(max_workers=4, thread_name_prefix="lab-grade")


class GradeRequest(BaseModel):
    target_ip: IPvAnyAddress
    rubric_id: str = Field(min_length=1, max_length=64)


class GradeCheck(BaseModel):
    check_id: str
    passed: bool
    feedback: str


class GradeResponse(BaseModel):
    target_ip: str
    rubric_id: str
    passed: bool
    checks: list[GradeCheck]


def require_api_token(
    credentials: Annotated[
        HTTPAuthorizationCredentials | None,
        Depends(bearer),
    ],
) -> None:
    expected = os.getenv("GRADER_API_TOKEN", "")
    if not expected:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Token API grader belum dikonfigurasi.",
        )
    if credentials is None or credentials.scheme.lower() != "bearer":
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Autentikasi API grader diperlukan.",
            headers={"WWW-Authenticate": "Bearer"},
        )
    if not hmac.compare_digest(
        credentials.credentials.encode("utf-8"),
        expected.encode("utf-8"),
    ):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Token API grader tidak valid.",
            headers={"WWW-Authenticate": "Bearer"},
        )


@app.get("/healthz")
def health_check() -> dict[str, str]:
    return {"status": "ok"}


@app.post(
    "/api/v1/grade",
    response_model=GradeResponse,
    dependencies=[Depends(require_api_token)],
)
async def grade_lab(request: GradeRequest) -> GradeResponse:
    rubric = request.rubric_id
    if rubric not in RUBRICS:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="ID rubrik tidak tersedia.",
        )

    try:
        target = validate_lab_target(str(request.target_ip), allowed_networks())
    except ValueError as error:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=str(error),
        ) from error

    username = os.getenv("LAB_SSH_USERNAME", "")
    key_file = os.getenv("LAB_SSH_KEY_PATH", "")
    key_passphrase = os.getenv("LAB_SSH_KEY_PASSPHRASE", "")
    known_hosts = os.getenv("LAB_SSH_KNOWN_HOSTS", "")
    if not username or not key_file or not known_hosts:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Kredensial layanan dan verifikasi host SSH lab belum siap.",
        )

    try:
        outputs = await asyncio.get_running_loop().run_in_executor(
            grade_pool,
            partial(
                collect_outputs,
                str(target),
                rubric,
                username=username,
                key_file=key_file,
                key_passphrase=key_passphrase,
                device_type=os.getenv("LAB_DEVICE_TYPE", "linux"),
                known_hosts_file=known_hosts,
                connect_timeout=int(os.getenv("LAB_CONNECT_TIMEOUT", "8")),
                read_timeout=int(os.getenv("LAB_READ_TIMEOUT", "12")),
            ),
        )
        checks = evaluate_outputs(rubric, outputs)
    except NetmikoTimeoutException as error:
        logger.warning("Batas waktu koneksi lab; rubric=%s", rubric)
        raise HTTPException(
            status_code=status.HTTP_504_GATEWAY_TIMEOUT,
            detail="Perangkat lab tidak merespons tepat waktu. Periksa sesi lab, "
            "rute VPN, dan status SSH, lalu coba lagi.",
        ) from error
    except NetmikoAuthenticationException as error:
        logger.warning("Autentikasi grader ke lab ditolak; rubric=%s", rubric)
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="Autentikasi layanan ke perangkat lab gagal. Minta pengelola "
            "lab memeriksa akun grader dan kunci host.",
        ) from error
    except (NetmikoBaseException, OSError, ValueError) as error:
        logger.warning(
            "Pemeriksaan lab gagal; rubric=%s; jenis=%s",
            rubric,
            type(error).__name__,
        )
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="Pemeriksaan lab gagal. Periksa perangkat, profil koneksi, "
            "CIDR yang diizinkan, dan konfigurasi rubrik.",
        ) from error
    except Exception as error:
        logger.exception("Kesalahan internal grader; rubric=%s", rubric)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Terjadi kesalahan internal saat menilai konfigurasi lab.",
        ) from error

    return GradeResponse(
        target_ip=str(target),
        rubric_id=rubric,
        passed=all(check.passed for check in checks),
        checks=[
            GradeCheck(
                check_id=check.check_id,
                passed=check.passed,
                feedback=check.feedback,
            )
            for check in checks
        ],
    )
