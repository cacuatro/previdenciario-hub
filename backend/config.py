from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    anthropic_api_key: str = ""
    instagram_access_token: str = ""
    instagram_account_id: str = ""
    post_schedule: str = "0 10 * * 1,3,5"
    posts_per_week: int = 3

    class Config:
        env_file = ".env"


settings = Settings()
