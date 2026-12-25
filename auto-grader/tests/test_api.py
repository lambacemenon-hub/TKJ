from fastapi.testclient import TestClient

from main import app

client = TestClient(app)


def test_health_endpoint_is_available_without_exposing_configuration() -> None:
    response = client.get("/healthz")

    assert response.status_code == 200
    assert response.json() == {"status": "ok"}


def test_grade_endpoint_requires_service_token(monkeypatch) -> None:
    monkeypatch.setenv("GRADER_API_TOKEN", "test-service-token")

    response = client.post(
        "/api/v1/grade",
        json={"target_ip": "10.80.0.11", "rubric_id": "basic-routing-vlan"},
    )

    assert response.status_code == 401


def test_grade_endpoint_rejects_public_target_before_connecting(monkeypatch) -> None:
    monkeypatch.setenv("GRADER_API_TOKEN", "test-service-token")
    monkeypatch.setenv("LAB_ALLOWED_CIDRS", "10.80.0.0/16")

    response = client.post(
        "/api/v1/grade",
        headers={"Authorization": "Bearer test-service-token"},
        json={"target_ip": "8.8.8.8", "rubric_id": "basic-routing-vlan"},
    )

    assert response.status_code == 403
    assert "alamat privat" in response.json()["detail"].lower()


def test_grade_endpoint_does_not_accept_credentials_in_request(monkeypatch) -> None:
    monkeypatch.setenv("GRADER_API_TOKEN", "test-service-token")
    monkeypatch.setenv("LAB_ALLOWED_CIDRS", "10.80.0.0/16")
    monkeypatch.setenv("LAB_SSH_USERNAME", "grader")
    monkeypatch.delenv("LAB_SSH_KEY_PATH", raising=False)
    monkeypatch.delenv("LAB_SSH_KNOWN_HOSTS", raising=False)

    response = client.post(
        "/api/v1/grade",
        headers={"Authorization": "Bearer test-service-token"},
        json={
            "target_ip": "10.80.0.11",
            "rubric_id": "basic-routing-vlan",
            "username": "attacker-controlled",
            "password": "must-not-be-used",
        },
    )

    assert response.status_code == 503
    assert "host ssh" in response.json()["detail"].lower()


def test_grade_endpoint_rejects_unknown_rubric(monkeypatch) -> None:
    monkeypatch.setenv("GRADER_API_TOKEN", "test-service-token")

    response = client.post(
        "/api/v1/grade",
        headers={"Authorization": "Bearer test-service-token"},
        json={"target_ip": "10.80.0.11", "rubric_id": "arbitrary-command"},
    )

    assert response.status_code == 422
