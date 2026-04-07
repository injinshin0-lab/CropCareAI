from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    app_name: str = "CropCare AI Service"
    rag_mode: str = "mock"
    classifier_mode: str = "mock"
    classifier_model_path: str = ""
    classifier_labels_path: str = ""
    classifier_device: str = "cpu"
    classifier_scripted: bool = False
    classifier_hf_model_id: str = ""
    llm_mode: str = "mock"
    openai_api_key: str = ""
    openai_model: str = "gpt-4.1-mini"
    openai_base_url: str = ""
    api_prefix: str = "/api/v1"

    model_config = SettingsConfigDict(
        env_file=".env",
        env_prefix="",
        extra="ignore",
    )


settings = Settings()
