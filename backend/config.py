from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    DB_URL: str
    ANTHROPIC_API_KEY: str
    FRONTEND_ORIGIN: str = "http://localhost:5173"
    VOYAGE_API_KEY: str
    DATA_GO_KR_KEY: str = ""

    model_config = SettingsConfigDict(env_file=".env")


settings = Settings()
