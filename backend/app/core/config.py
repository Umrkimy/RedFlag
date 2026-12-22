from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    database_url: str
    openai_api_key: str
    openai_model: str = "gpt-6-luna"
    chat_model: str = ""
    embedding_model: str = "text-embedding-3-small"
    chat_max_tokens: int = 600
    debrief_max_tokens: int = 4000
    chat_history: int = 12
    session_messages: int = 80
    daily_messages: int = 200
    public_daily_messages: int = 60
    cookie_secure: bool = False
    allow_registration: bool = True
    app_url: str = "http://localhost:3000"
    smtp_host: str = ""
    smtp_port: int = 587
    smtp_user: str = ""
    smtp_password: str = ""
    mail_from: str = "RedFlag <no-reply@localhost>"

    model_config = SettingsConfigDict(
        env_file="../.env",
        env_file_encoding="utf-8",
        extra="ignore",
    )


settings = Settings()
