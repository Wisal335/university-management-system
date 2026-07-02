import smtplib
from email.message import EmailMessage

from app.config import settings


def send_credentials_email(
    receiver_email: str,
    full_name: str,
    username: str,
    password: str,
    role: str
):

    # Disable emails during bulk imports/testing
    if hasattr(settings, "SEND_EMAILS") and not settings.SEND_EMAILS:
        print(
            f"[EMAIL DISABLED] Would send credentials to "
            f"{receiver_email} | Username={username}"
        )
        return

    msg = EmailMessage()

    msg["Subject"] = "University Management System Login Credentials"
    msg["From"] = settings.SMTP_EMAIL
    msg["To"] = receiver_email

    msg.set_content(
        f"""
Hello {full_name},

Your {role} account has been created successfully.

Login Credentials:

Username: {username}
Temporary Password: {password}

Please login and change your password as soon as possible.

Regards,
University Management System
"""
    )

    with smtplib.SMTP(settings.SMTP_HOST, settings.SMTP_PORT) as server:
        server.starttls()
        server.login(settings.SMTP_EMAIL, settings.SMTP_PASSWORD)
        server.send_message(msg)