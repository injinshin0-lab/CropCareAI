from pydantic import AliasChoices, BaseModel, ConfigDict, Field


class DocumentNormalizationRequest(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    title: str | None = Field(default="")
    raw_content: str = Field(
        ...,
        validation_alias=AliasChoices("raw_content", "rawContent"),
        serialization_alias="raw_content",
    )
    source_type: str | None = Field(
        default="MANUAL",
        validation_alias=AliasChoices("source_type", "sourceType"),
        serialization_alias="source_type",
    )
    source_path: str | None = Field(
        default="",
        validation_alias=AliasChoices("source_path", "sourcePath"),
        serialization_alias="source_path",
    )
    crop_name: str | None = Field(
        default="",
        validation_alias=AliasChoices("crop_name", "cropName"),
        serialization_alias="crop_name",
    )
    disease_name: str | None = Field(
        default="",
        validation_alias=AliasChoices("disease_name", "diseaseName"),
        serialization_alias="disease_name",
    )


class DocumentNormalizationResponse(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    title: str
    cleaned_content: str = Field(serialization_alias="cleaned_content")
    content_summary: str = Field(serialization_alias="content_summary")
    crop_name: str = Field(serialization_alias="crop_name")
    disease_name: str = Field(serialization_alias="disease_name")
    warnings: list[str] = Field(default_factory=list)
    normalization_mode: str = Field(serialization_alias="normalization_mode")
