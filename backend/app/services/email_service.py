import logging
from typing import Optional
import resend
from app.core.config import settings

logger = logging.getLogger(__name__)


def _render_layout(title: str, preheader: str, content_html: str) -> str:
    """Renders a responsive, high-contrast industrial blueprint email matching Schematic tokens."""
    return f"""<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>{title}</title>
  <style>
    body {{
      margin: 0;
      padding: 0;
      background-color: #0A1726;
      color: #C9D6E3;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
      -webkit-font-smoothing: antialiased;
    }}
    .container {{
      max-width: 600px;
      margin: 32px auto;
      background-color: #0E2238;
      border: 1px solid #1E3A5F;
      border-radius: 2px;
      overflow: hidden;
      box-shadow: 0 4px 24px rgba(0, 0, 0, 0.4);
    }}
    .header {{
      padding: 24px 32px;
      border-bottom: 1px solid #1E3A5F;
      background: linear-gradient(180deg, #132B45 0%, #0E2238 100%);
    }}
    .brand-mark {{
      font-family: 'JetBrains Mono', 'SF Mono', Consolas, monospace;
      font-size: 11px;
      letter-spacing: 0.15em;
      color: #A67C3D;
      text-transform: uppercase;
      margin-bottom: 6px;
    }}
    .header-title {{
      font-size: 20px;
      font-weight: 700;
      color: #F4F2EC;
      margin: 0;
      letter-spacing: -0.01em;
    }}
    .body-content {{
      padding: 32px;
      color: #C9D6E3;
      font-size: 15px;
      line-height: 1.6;
    }}
    .code-box {{
      font-family: 'JetBrains Mono', 'SF Mono', Consolas, monospace;
      background-color: #081422;
      border: 1px solid #1E3A5F;
      padding: 16px;
      border-radius: 2px;
      color: #4CB8C4;
      font-size: 13px;
      margin: 20px 0;
    }}
    .btn {{
      display: inline-block;
      padding: 12px 24px;
      background-color: #A67C3D;
      color: #0E2238 !important;
      text-decoration: none;
      font-size: 13px;
      font-weight: 700;
      letter-spacing: 0.05em;
      text-transform: uppercase;
      border-radius: 2px;
      margin-top: 16px;
    }}
    .footer {{
      padding: 20px 32px;
      background-color: #081422;
      border-top: 1px solid #1E3A5F;
      font-size: 12px;
      color: #6C8299;
      font-family: 'JetBrains Mono', monospace;
      text-align: center;
    }}
  </style>
</head>
<body>
  <div style="display:none;font-size:1px;color:#0A1726;line-height:1px;max-height:0px;max-width:0px;opacity:0;overflow:hidden;">
    {preheader}
  </div>
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#0A1726;padding:20px 0;">
    <tr>
      <td align="center">
        <div class="container">
          <div class="header">
            <div class="brand-mark">SCHEMATIC // CAD EXPLAINER ENGINE</div>
            <h1 class="header-title">{title}</h1>
          </div>
          <div class="body-content">
            {content_html}
          </div>
          <div class="footer">
            Schematic Architectural CAD &amp; Explainer Engine &bull; Automated Dispatch
          </div>
        </div>
      </td>
    </tr>
  </table>
</body>
</html>
"""


def send_invite_email(
    to_email: str,
    inviter_name: str,
    workspace_name: str,
    invite_url: str,
    role: str = "editor",
) -> bool:
    """Sends a workspace invitation email via Resend with brand-token styling."""
    if not settings.RESEND_API_KEY:
        logger.warning("RESEND_API_KEY not configured; skipping workspace invite email to %s", to_email)
        return False

    title = f"Invitation to join {workspace_name}"
    preheader = f"{inviter_name} invited you to collaborate on {workspace_name} on Schematic."
    content = f"""
      <p style="margin-top:0;">Hello,</p>
      <p><strong style="color:#F4F2EC;">{inviter_name}</strong> has invited you to collaborate in the workspace <strong style="color:#4CB8C4;">{workspace_name}</strong> as an <strong style="color:#A67C3D;">{role.upper()}</strong>.</p>
      <p>Schematic allows teams to author, simulate, and present interactive 3D software architecture diagrams with high-cadence state transitions.</p>
      <div style="text-align:center;margin:28px 0;">
        <a href="{invite_url}" class="btn">Accept Invitation &rarr;</a>
      </div>
      <p style="font-size:13px;color:#8FA6BC;">If the button above doesn't work, copy and paste this link into your browser:<br>
      <a href="{invite_url}" style="color:#4CB8C4;word-break:break-all;">{invite_url}</a></p>
    """
    html = _render_layout(title, preheader, content)
    text = (
        f"Hello,\n\n{inviter_name} invited you to join the workspace '{workspace_name}' as a {role}.\n\n"
        f"Accept your invitation here:\n{invite_url}\n\nSchematic Team"
    )

    try:
        resend.api_key = settings.RESEND_API_KEY
        params: resend.Emails.SendParams = {
            "from": settings.EMAIL_FROM,
            "to": [to_email],
            "subject": f"[Schematic] {inviter_name} invited you to {workspace_name}",
            "html": html,
            "text": text,
        }
        resp = resend.Emails.send(params)
        logger.info("Sent workspace invite email to %s via Resend: %s", to_email, resp)
        return True
    except Exception as exc:
        logger.warning("Failed to send workspace invite email to %s: %s", to_email, exc)
        return False


def send_receipt_email(
    to_email: str,
    customer_name: str,
    invoice_id: str,
    amount_inr: float,
    plan_name: str,
    receipt_url: Optional[str] = None,
) -> bool:
    """Sends a payment receipt email via Resend with billing summary."""
    if not settings.RESEND_API_KEY:
        logger.warning("RESEND_API_KEY not configured; skipping receipt email to %s", to_email)
        return False

    title = f"Payment Receipt — {invoice_id}"
    preheader = f"Your payment of Rs {amount_inr:,.2f} for Schematic {plan_name} has been processed."
    receipt_button = ""
    if receipt_url:
        receipt_button = f"""
          <div style="text-align:center;margin:28px 0;">
            <a href="{receipt_url}" class="btn">View Tax Invoice &rarr;</a>
          </div>
        """

    content = f"""
      <p style="margin-top:0;">Hello {customer_name},</p>
      <p>Thank you for subscribing to Schematic. Your payment has been successfully confirmed.</p>
      <div class="code-box">
        <strong>INVOICE REF:</strong> {invoice_id}<br>
        <strong>SUBSCRIPTION:</strong> {plan_name}<br>
        <strong>AMOUNT PAID:</strong> &#8377;{amount_inr:,.2f} INR<br>
        <strong>STATUS:</strong> PAID / CONFIRMED
      </div>
      {receipt_button}
      <p style="font-size:13px;color:#8FA6BC;">This email serves as an official proof of payment for your accounting records. GST details are included on the digital invoice.</p>
    """
    html = _render_layout(title, preheader, content)
    text = (
        f"Hello {customer_name},\n\nYour payment for Schematic {plan_name} has been processed.\n"
        f"Invoice: {invoice_id}\nAmount: Rs {amount_inr:,.2f} INR\nStatus: Paid\n"
        + (f"View invoice: {receipt_url}\n" if receipt_url else "")
        + "\nThank you for choosing Schematic."
    )

    try:
        resend.api_key = settings.RESEND_API_KEY
        params: resend.Emails.SendParams = {
            "from": settings.EMAIL_FROM,
            "to": [to_email],
            "subject": f"[Schematic] Payment Receipt {invoice_id} — {plan_name}",
            "html": html,
            "text": text,
        }
        resp = resend.Emails.send(params)
        logger.info("Sent receipt email to %s via Resend: %s", to_email, resp)
        return True
    except Exception as exc:
        logger.warning("Failed to send receipt email to %s: %s", to_email, exc)
        return False


def send_publish_notification(
    to_email: str,
    user_name: str,
    scene_title: str,
    public_url: str,
    og_image_url: Optional[str] = None,
) -> bool:
    """Sends a scene publish confirmation email with live shareable links."""
    if not settings.RESEND_API_KEY:
        logger.warning("RESEND_API_KEY not configured; skipping publish notification to %s", to_email)
        return False

    title = f"Scene Published: {scene_title}"
    preheader = f"Your interactive architecture scene '{scene_title}' is now live."
    image_markup = ""
    if og_image_url:
        image_markup = f"""
          <div style="margin:20px 0;text-align:center;">
            <img src="{og_image_url}" alt="Blueprint Preview" style="max-width:100%;height:auto;border:1px solid #1E3A5F;border-radius:2px;" />
          </div>
        """

    content = f"""
      <p style="margin-top:0;">Hello {user_name},</p>
      <p>Your interactive 3D architecture scene <strong style="color:#F4F2EC;">{scene_title}</strong> has been published successfully and is now accessible via public share link.</p>
      {image_markup}
      <div style="text-align:center;margin:28px 0;">
        <a href="{public_url}" class="btn">Open Interactive Viewer &rarr;</a>
      </div>
      <p style="font-size:13px;color:#8FA6BC;">Shareable URL:<br>
      <a href="{public_url}" style="color:#4CB8C4;word-break:break-all;">{public_url}</a></p>
    """
    html = _render_layout(title, preheader, content)
    text = (
        f"Hello {user_name},\n\nYour scene '{scene_title}' is live at:\n{public_url}\n\n"
        "Schematic CAD Engine"
    )

    try:
        resend.api_key = settings.RESEND_API_KEY
        params: resend.Emails.SendParams = {
            "from": settings.EMAIL_FROM,
            "to": [to_email],
            "subject": f"[Schematic] Scene Published: {scene_title}",
            "html": html,
            "text": text,
        }
        resp = resend.Emails.send(params)
        logger.info("Sent publish notification email to %s via Resend: %s", to_email, resp)
        return True
    except Exception as exc:
        logger.warning("Failed to send publish notification email to %s: %s", to_email, exc)
        return False
