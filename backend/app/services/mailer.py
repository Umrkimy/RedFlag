import logging
import smtplib
from email.message import EmailMessage

from app.core.config import settings

log = logging.getLogger("redflag.mail")


def send(to: str, subject: str, body: str) -> None:
    if not settings.smtp_host:
        log.warning("Email not configured. Would send to %s: %s\n%s", to, subject, body)
        return
    message = EmailMessage()
    message["From"] = settings.mail_from
    message["To"] = to
    message["Subject"] = subject
    message.set_content(body)
    with smtplib.SMTP(settings.smtp_host, settings.smtp_port, timeout=15) as smtp:
        smtp.starttls()
        if settings.smtp_user:
            smtp.login(settings.smtp_user, settings.smtp_password)
        smtp.send_message(message)
