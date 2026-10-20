import pytest
from unittest.mock import patch, MagicMock
from app.services.email_service import (
    send_invite_email,
    send_receipt_email,
    send_publish_notification,
)
from app.core.config import settings


@pytest.fixture(autouse=True)
def mock_resend_api():
    """Ensure RESEND_API_KEY is populated for testing unless overridden."""
    with patch.object(settings, "RESEND_API_KEY", "re_test_dummy_key_12345"):
        yield


def test_send_invite_email_success():
    with patch("resend.Emails.send", return_value={"id": "msg_invite_123"}) as mock_send:
        result = send_invite_email(
            to_email="colleague@schematic.dev",
            inviter_name="Ada Lovelace",
            workspace_name="Core Infra Systems",
            invite_url="https://schematic.dev/invites/token123",
            role="editor",
        )
        assert result is True
        mock_send.assert_called_once()
        call_args = mock_send.call_args[0][0]
        assert call_args["to"] == ["colleague@schematic.dev"]
        assert "Ada Lovelace" in call_args["subject"]
        assert "Core Infra Systems" in call_args["subject"]
        assert "https://schematic.dev/invites/token123" in call_args["html"]
        assert "#0E2238" in call_args["html"]  # blueprint ink token
        assert "#A67C3D" in call_args["html"]  # brass token


def test_send_receipt_email_success():
    with patch("resend.Emails.send", return_value={"id": "msg_receipt_456"}) as mock_send:
        result = send_receipt_email(
            to_email="billing@company.com",
            customer_name="Grace Hopper",
            invoice_id="INV-2026-0042",
            amount_inr=299.00,
            plan_name="Solo Architecture Plan",
            receipt_url="https://schematic.dev/invoices/INV-2026-0042.pdf",
        )
        assert result is True
        mock_send.assert_called_once()
        call_args = mock_send.call_args[0][0]
        assert call_args["to"] == ["billing@company.com"]
        assert "INV-2026-0042" in call_args["subject"]
        assert "Solo Architecture Plan" in call_args["html"]
        assert "299.00" in call_args["html"]
        assert "INV-2026-0042.pdf" in call_args["html"]


def test_send_publish_notification_success():
    with patch("resend.Emails.send", return_value={"id": "msg_pub_789"}) as mock_send:
        result = send_publish_notification(
            to_email="engineer@company.com",
            user_name="Alan Turing",
            scene_title="Distributed Raft Cluster",
            public_url="https://schematic.dev/p/raft-cluster-v1",
            og_image_url="https://schematic.dev/api/v1/public/og-image/preview.png",
        )
        assert result is True
        mock_send.assert_called_once()
        call_args = mock_send.call_args[0][0]
        assert call_args["to"] == ["engineer@company.com"]
        assert "Distributed Raft Cluster" in call_args["subject"]
        assert "https://schematic.dev/p/raft-cluster-v1" in call_args["html"]
        assert "preview.png" in call_args["html"]


def test_send_email_missing_key_fails_soft():
    with patch.object(settings, "RESEND_API_KEY", ""):
        result = send_invite_email(
            to_email="test@company.com",
            inviter_name="Test",
            workspace_name="Workspace",
            invite_url="https://test.com",
        )
        assert result is False


def test_send_email_exception_fails_soft():
    with patch("resend.Emails.send", side_effect=RuntimeError("Resend API 500 Network Outage")):
        result = send_publish_notification(
            to_email="engineer@company.com",
            user_name="Alan",
            scene_title="Raft",
            public_url="https://schematic.dev/p/raft",
        )
        # Must fail soft, returning False without raising
        assert result is False
