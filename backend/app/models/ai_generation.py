import uuid
from datetime import datetime, timezone
from sqlalchemy import String, Integer, Float, DateTime, ForeignKey, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.db.base import Base, JsonType


class AiGenerationJob(Base):
    __tablename__ = "ai_generation_jobs"

    id: Mapped[str] = mapped_column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    project_id: Mapped[int] = mapped_column(Integer, ForeignKey("projects.id", ondelete="CASCADE"), nullable=False, index=True)
    user_id: Mapped[int] = mapped_column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    status: Mapped[str] = mapped_column(String, nullable=False, default="pending")  # pending | running | completed | failed | cancelled
    input_type: Mapped[str] = mapped_column(String, nullable=False)  # natural_language | markdown | swagger | mermaid | docker_compose | sql_ddl | github_repo | project_content
    input_payload: Mapped[dict] = mapped_column(JsonType, nullable=False, default=dict)
    options_json: Mapped[dict] = mapped_column(JsonType, nullable=False, default=dict)
    result_json: Mapped[dict | None] = mapped_column(JsonType, nullable=True)
    confidence_score: Mapped[float] = mapped_column(Float, default=0.9)
    assumptions_json: Mapped[list] = mapped_column(JsonType, default=list)
    warnings_json: Mapped[list] = mapped_column(JsonType, default=list)
    error_message: Mapped[str | None] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), onupdate=lambda: datetime.now(timezone.utc))

    source_references: Mapped[list["AiSourceReference"]] = relationship("AiSourceReference", back_populates="generation_job", cascade="all, delete-orphan")


class AiSourceReference(Base):
    __tablename__ = "ai_source_references"

    id: Mapped[str] = mapped_column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    generation_job_id: Mapped[str] = mapped_column(String, ForeignKey("ai_generation_jobs.id", ondelete="CASCADE"), nullable=False, index=True)
    scene_id: Mapped[str | None] = mapped_column(String, ForeignKey("scenes.id", ondelete="SET NULL"), nullable=True, index=True)
    stage_id: Mapped[str | None] = mapped_column(String, ForeignKey("stages.id", ondelete="SET NULL"), nullable=True, index=True)
    source_type: Mapped[str] = mapped_column(String, nullable=False, default="file")  # repo | file | doc_section | url
    uri: Mapped[str] = mapped_column(String, nullable=False)
    commit_sha: Mapped[str | None] = mapped_column(String, nullable=True)
    line_start: Mapped[int | None] = mapped_column(Integer, nullable=True)
    line_end: Mapped[int | None] = mapped_column(Integer, nullable=True)
    snippet: Mapped[str | None] = mapped_column(Text, nullable=True)
    confidence: Mapped[float] = mapped_column(Float, default=1.0)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))

    generation_job: Mapped["AiGenerationJob"] = relationship("AiGenerationJob", back_populates="source_references")
