"""Settings, read from environment variables prefixed ARADHYA_ (or a local .env file)."""

from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_prefix="ARADHYA_", env_file=".env", extra="ignore")

    env: str = "development"

    # Browser origins allowed to call the API. The phone app itself doesn't need CORS;
    # this is for the Expo web preview during development. Set as a JSON list in the env.
    cors_origins: list[str] = [
        "http://localhost:8081",
        "http://127.0.0.1:8081",
    ]


@lru_cache
def get_settings() -> Settings:
    return Settings()
