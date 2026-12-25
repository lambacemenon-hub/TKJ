"""Pemeriksaan jaringan baca-saja; seluruh perintah ditentukan di sisi server."""

from __future__ import annotations

import json
import os
from collections.abc import Callable
from dataclasses import dataclass
from ipaddress import IPv4Address, IPv6Address, ip_address, ip_network
from typing import Any

from netmiko import ConnectHandler
from netmiko.exceptions import (
    NetmikoAuthenticationException,
    NetmikoBaseException,
    NetmikoTimeoutException,
)

IPAddress = IPv4Address | IPv6Address


@dataclass(frozen=True)
class CheckResult:
    check_id: str
    passed: bool
    feedback: str


@dataclass(frozen=True)
class Rubric:
    commands: tuple[str, ...]
    checks: tuple[str, ...]


RUBRICS: dict[str, Rubric] = {
    "basic-routing-vlan": Rubric(
        commands=(
            "ip -j link show up",
            "ip -j -d link show type vlan",
            "ip -j address show",
            "ip -j route show",
        ),
        checks=("interfaces", "vlan", "addressing", "routing"),
    ),
    "ospf-routing": Rubric(
        commands=(
            "ip -j link show up",
            "ip -j address show",
            "ip -j route show",
            "vtysh -c 'show ip ospf neighbor json'",
        ),
        checks=("interfaces", "addressing", "routing", "ospf"),
    ),
    "nat": Rubric(
        commands=("sudo -n /usr/sbin/nft list ruleset",),
        checks=("nat",),
    ),
    "firewall-hardening": Rubric(
        commands=("sudo -n /usr/sbin/nft list ruleset",),
        checks=("firewall",),
    ),
}

_FEEDBACK = {
    "interfaces": (
        "Ada antarmuka jaringan aktif.",
        "Belum ditemukan antarmuka aktif selain loopback. Periksa kabel virtual "
        "dan status antarmuka lab.",
    ),
    "vlan": (
        "Antarmuka VLAN terdeteksi.",
        "Belum ditemukan antarmuka VLAN. Periksa ID VLAN dan konfigurasi "
        "tagging pada kedua ujung link.",
    ),
    "addressing": (
        "Alamat IP terpasang pada antarmuka jaringan.",
        "Alamat IP belum terdeteksi. Periksa alamat, prefix, dan antarmuka "
        "yang digunakan.",
    ),
    "routing": (
        "Rute jaringan aktif ditemukan.",
        "Rute jaringan belum ditemukan. Periksa next-hop dan tabel routing.",
    ),
    "ospf": (
        "Neighbor OSPF mencapai status Full.",
        "Neighbor OSPF belum mencapai status Full. Periksa area, network, "
        "hello/dead timer, dan konektivitas link.",
    ),
    "nat": (
        "Aturan SNAT/masquerade ditemukan.",
        "Aturan NAT belum ditemukan. Periksa kebijakan source NAT pada "
        "router lab.",
    ),
    "firewall": (
        "Kebijakan firewall ditemukan.",
        "Kebijakan drop/reject atau default-drop belum ditemukan. Terapkan "
        "aturan firewall lab yang membatasi lalu lintas.",
    ),
}


def allowed_networks(value: str | None = None) -> tuple[Any, ...]:
    raw = value if value is not None else os.getenv("LAB_ALLOWED_CIDRS", "")
    networks = tuple(
        ip_network(part.strip(), strict=False)
        for part in raw.split(",")
        if part.strip()
    )
    if not networks:
        raise ValueError("LAB_ALLOWED_CIDRS harus berisi minimal satu CIDR lab.")
    if any(not network.is_private for network in networks):
        raise ValueError("CIDR grader hanya boleh memakai jaringan privat.")
    return networks


def validate_lab_target(
    target: str,
    networks: tuple[Any, ...] | None = None,
) -> IPAddress:
    address = ip_address(target)
    if (
        address.is_global
        or address.is_loopback
        or address.is_link_local
        or address.is_multicast
        or address.is_unspecified
        or address.is_reserved
    ):
        raise ValueError("Target harus alamat privat perangkat lab yang diizinkan.")

    permitted = networks if networks is not None else allowed_networks()
    if not any(
        address.version == network.version and address in network
        for network in permitted
    ):
        raise ValueError("Alamat target tidak termasuk subnet lab yang diizinkan.")
    return address


def _json_output(value: str) -> Any:
    try:
        return json.loads(value)
    except (json.JSONDecodeError, TypeError):
        return None


def _has_active_interface(value: str) -> bool:
    data = _json_output(value)
    return isinstance(data, list) and any(
        isinstance(item, dict)
        and item.get("ifname") != "lo"
        and item.get("operstate") == "UP"
        for item in data
    )


def _has_vlan(value: str) -> bool:
    data = _json_output(value)
    return isinstance(data, list) and any(
        isinstance(item, dict)
        and isinstance(item.get("linkinfo"), dict)
        and item["linkinfo"].get("info_kind") == "vlan"
        and isinstance(item["linkinfo"].get("info_data"), dict)
        and item["linkinfo"]["info_data"].get("id") in {10, 20, 30, 40, 100}
        for item in data
    )


def _has_ip_address(value: str) -> bool:
    data = _json_output(value)
    if not isinstance(data, list):
        return False
    return any(
        isinstance(item, dict)
        and item.get("ifname") != "lo"
        and any(
            isinstance(info, dict)
            and info.get("family") in {"inet", "inet6"}
            and info.get("scope") != "host"
            for info in item.get("addr_info", [])
        )
        for item in data
    )


def _has_route(value: str) -> bool:
    data = _json_output(value)
    return isinstance(data, list) and any(
        isinstance(route, dict)
        and route.get("type", "unicast") == "unicast"
        and isinstance(route.get("dst", "default"), str)
        and route.get("dst", "default") not in {"local", "broadcast"}
        for route in data
    )


def _ospf_is_full(value: str) -> bool:
    return "full" in value.lower()


def _has_nat_rule(value: str) -> bool:
    lowered = value.lower()
    return "masquerade" in lowered or "snat" in lowered


def _has_firewall_policy(value: str) -> bool:
    lowered = value.lower()
    padded = f" {lowered} "
    return "policy drop" in lowered or " drop " in padded or " reject " in padded


def evaluate_outputs(
    rubric_id: str,
    outputs: dict[str, str],
) -> list[CheckResult]:
    rubric = RUBRICS.get(rubric_id)
    if rubric is None:
        raise ValueError("ID rubrik tidak dikenal.")

    predicates: dict[str, Callable[[str], bool]] = {
        "interfaces": _has_active_interface,
        "vlan": _has_vlan,
        "addressing": _has_ip_address,
        "routing": _has_route,
        "ospf": _ospf_is_full,
        "nat": _has_nat_rule,
        "firewall": _has_firewall_policy,
    }

    results = []
    for command, check_id in zip(rubric.commands, rubric.checks, strict=True):
        passed = predicates[check_id](outputs.get(command, ""))
        results.append(
            CheckResult(
                check_id=check_id,
                passed=passed,
                feedback=_FEEDBACK[check_id][0 if passed else 1],
            )
        )
    return results


def collect_outputs(
    target: str,
    rubric_id: str,
    *,
    username: str,
    key_file: str,
    key_passphrase: str | None,
    device_type: str = "linux",
    known_hosts_file: str,
    connect_timeout: int = 8,
    read_timeout: int = 12,
) -> dict[str, str]:
    validate_lab_target(target)
    rubric = RUBRICS.get(rubric_id)
    if rubric is None:
        raise ValueError("ID rubrik tidak dikenal.")
    if device_type != "linux":
        raise ValueError("Jenis perangkat tidak didukung; gunakan profil Linux lab.")
    if not os.path.isfile(known_hosts_file):
        raise ValueError("Daftar host key SSH lab belum dikonfigurasi.")

    if not os.path.isfile(key_file):
        raise ValueError("Kunci privat SSH layanan grader belum tersedia.")

    connection = ConnectHandler(
        device_type="linux",
        host=target,
        username=username,
        use_keys=True,
        key_file=key_file,
        passphrase=key_passphrase or None,
        conn_timeout=connect_timeout,
        auth_timeout=connect_timeout,
        banner_timeout=connect_timeout,
        read_timeout_override=read_timeout,
        ssh_strict=True,
        system_host_keys=False,
        alt_host_keys=True,
        alt_key_file=known_hosts_file,
        fast_cli=False,
    )
    try:
        outputs: dict[str, str] = {}
        for command in rubric.commands:
            output = connection.send_command(command, read_timeout=read_timeout)
            outputs[command] = output[:64_000]
        return outputs
    finally:
        connection.disconnect()


__all__ = [
    "CheckResult",
    "NetmikoAuthenticationException",
    "NetmikoBaseException",
    "NetmikoTimeoutException",
    "RUBRICS",
    "allowed_networks",
    "collect_outputs",
    "evaluate_outputs",
    "validate_lab_target",
]
