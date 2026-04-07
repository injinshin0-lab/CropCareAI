from pydantic import AliasChoices, BaseModel, ConfigDict, Field


class KnowledgeDocument(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    document_id: str = Field(
        ...,
        validation_alias=AliasChoices("document_id", "documentId"),
        serialization_alias="document_id",
    )
    crop_name: str = Field(
        ...,
        validation_alias=AliasChoices("crop_name", "cropName"),
        serialization_alias="crop_name",
    )
    disease_name: str = Field(
        ...,
        validation_alias=AliasChoices("disease_name", "diseaseName"),
        serialization_alias="disease_name",
    )
    title: str
    content: str
    content_summary: str = Field(
        default="",
        validation_alias=AliasChoices("content_summary", "contentSummary"),
        serialization_alias="content_summary",
    )
    source_type: str = Field(
        default="MANUAL",
        validation_alias=AliasChoices("source_type", "sourceType"),
        serialization_alias="source_type",
    )
    source_path: str = Field(
        default="",
        validation_alias=AliasChoices("source_path", "sourcePath"),
        serialization_alias="source_path",
    )


class ChatRequest(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    session_id: str = Field(
        ...,
        description="Chat session identifier",
        validation_alias=AliasChoices("session_id", "sessionId"),
        serialization_alias="session_id",
    )
    diagnosis_id: str = Field(
        ...,
        description="Diagnosis identifier",
        validation_alias=AliasChoices("diagnosis_id", "diagnosisId"),
        serialization_alias="diagnosis_id",
    )
    crop_name: str = Field(
        ...,
        description="Crop name from diagnosis",
        validation_alias=AliasChoices("crop_name", "cropName"),
        serialization_alias="crop_name",
    )
    predicted_disease: str = Field(
        ...,
        description="Predicted disease from diagnosis",
        validation_alias=AliasChoices("predicted_disease", "predictedDisease"),
        serialization_alias="predicted_disease",
    )
    message: str = Field(..., description="User message")
    knowledge_documents: list[KnowledgeDocument] = Field(
        default_factory=list,
        description="Candidate knowledge documents used for retrieval",
        validation_alias=AliasChoices("knowledge_documents", "knowledgeDocuments"),
        serialization_alias="knowledge_documents",
    )


class ReferenceDocument(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    document_id: str = Field(
        ...,
        validation_alias=AliasChoices("document_id", "documentId"),
        serialization_alias="document_id",
    )
    title: str
    snippet: str
    source: str
    source_url: str = Field(
        default="",
        validation_alias=AliasChoices("source_url", "sourceUrl"),
        serialization_alias="source_url",
    )
    matched_by: str = Field(
        default="",
        validation_alias=AliasChoices("matched_by", "matchedBy"),
        serialization_alias="matched_by",
    )
    relevance_score: float = Field(
        default=0.0,
        validation_alias=AliasChoices("relevance_score", "relevanceScore"),
        serialization_alias="relevance_score",
    )


class ChatResponse(BaseModel):
    answer: str
    reference_docs: list[ReferenceDocument] = Field(serialization_alias="reference_docs")
    retrieval_mode: str = Field(serialization_alias="retrieval_mode")
    generator_mode: str = Field(serialization_alias="generator_mode")
