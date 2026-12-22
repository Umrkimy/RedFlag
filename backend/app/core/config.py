from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    database_url: str
    openai_api_key: str
    openai_model: str = "gpt-6-luna"
    embedding_model: str = "text-embedding-3-small"
    cookie_secure: bool = False
    allow_registration: bool = True

    model_config = SettingsConfigDict(
        env_file="../.env",
        env_file_encoding="utf-8",
        extra="ignore",
    )


settings = Settings()
