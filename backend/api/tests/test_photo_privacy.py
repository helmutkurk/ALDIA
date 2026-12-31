"""Synthetic permission matrix; no external services or personal images."""

from io import BytesIO
from uuid import UUID

import pytest
from PIL import Image
from test_auth_security import account, csrf
from test_auth_security import login as staff_login
from test_citizens import citizen_client as citizen_client
from test_citizens import login, post_report
from test_reports import fields, photo

from app.models import Report


@pytest.mark.parametrize("status", ["pending", "rejected", "verified"])
@pytest.mark.parametrize("public", [True, False])
def test_photo_permission_matrix(citizen_client, status, public):
    client = citizen_client
    owner, other = login(client), login(client)
    report = post_report(client, owner).json()
    path = f"/api/reports/{report['id']}"
    client.app.state.services.settings.public_verified_photos = public
    with client.app.state.services.database.sessions() as session:
        row = session.get(Report, UUID(report["id"]))
        row.status = status
        session.commit()
    for headers, allowed in [
        ({}, status == "verified" and public),
        (other, status == "verified" and public),
        (owner, True),
    ]:
        for suffix in ("photo", "thumbnail"):
            response = client.get(f"{path}/{suffix}", headers=headers)
            assert response.status_code == (200 if allowed else 404)
            assert response.headers["cache-control"] == "no-store"
    for role in ("operator", "supervisor", "admin"):
        account(client, role=role, username=role)
        assert staff_login(client, username=role).status_code == 200
        for suffix in ("photo", "thumbnail"):
            assert client.get(f"{path}/{suffix}").status_code == 200
        client.cookies.clear()
    with client.app.state.services.database.sessions() as session:
        row = session.get(Report, UUID(report["id"]))
        row.state = "oculto"
        session.commit()
    for suffix in ("photo", "thumbnail"):
        assert client.get(f"{path}/{suffix}", headers=owner).status_code == 404
    assert staff_login(client, username="operator").status_code == 200
    for suffix in ("photo", "thumbnail"):
        assert client.get(f"{path}/{suffix}").status_code == 200


def test_public_data_and_write_permissions(citizen_client):
    client = citizen_client
    owner = login(client)
    report = client.post(
        "/api/reports",
        headers=owner,
        data=fields(note="synthetic public note"),
        files={"photo": ("synthetic.jpg", photo(exif=True), "image/jpeg")},
    ).json()
    path = f"/api/reports/{report['id']}"
    assert client.get("/api/citizens/me/reports").status_code == 401
    assert client.get("/api/citizens/me/reports", headers=owner).json()["total"] == 1
    for headers in ({}, owner):
        for endpoint in (
            "/api/reports",
            path,
            "/api/reports.csv",
            "/api/open311/v2/requests.json",
            "/api/reports/clusters?bbox=-91,14,-90,15&zoom=16",
            "/api/reports/nearby?lat=14.6349&lon=-90.5069&category=pothole",
        ):
            response = client.get(endpoint, headers=headers)
            assert response.status_code == 200, (endpoint, response.text)
            assert report["id"] in response.text, endpoint
            assert response.headers["cache-control"] == "no-store"
        detail = client.get(path, headers=headers).json()
        assert (detail["latitude"], detail["longitude"]) == (14.6349, -90.5069)
        assert detail["note"] == "synthetic public note"
        assert client.get("/api/queue", headers=headers).status_code == 401
        assert (
            client.post(
                path + "/assign", headers=headers, json={"assignee": None}
            ).status_code
            == 401
        )
        assert (
            client.post(
                path + "/transition", headers=headers, json={"to": "en_revision"}
            ).status_code
            == 401
        )
    for suffix in ("photo", "thumbnail"):
        assert not Image.open(BytesIO(client.get(f"{path}/{suffix}").content)).getexif()
    account(client)
    assert staff_login(client).status_code == 200
    assert (
        client.post(
            path + "/transition",
            headers=csrf(client),
            json={"to": "en_revision", "internal_note": "synthetic private note"},
        ).status_code
        == 200
    )
    assert "synthetic private note" in client.get(path).text
    client.cookies.clear()
    assert "synthetic private note" not in client.get(path).text
    for _ in range(65):
        assert client.get(path).status_code == 200
