import uuid
from datetime import datetime, timezone
from sqlalchemy import String, Integer, Boolean, DateTime, ForeignKey, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.db.base import Base, JsonType


class SimulationDefinition(Base):
    __tablename__ = "simulation_definitions"

    id: Mapped[str] = mapped_column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    scene_id: Mapped[str] = mapped_column(String, ForeignKey("scenes.id", ondelete="CASCADE"), nullable=False, index=True)
    name: Mapped[str] = mapped_column(String, nullable=False, default="Default Simulation Flow")
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    flow_type: Mapped[str] = mapped_column(String, nullable=False, default="http")  # http | webhook | event_driven | database | iot | auth | error_retry | microservice | queue_worker
    steps_config: Mapped[list] = mapped_column(JsonType, nullable=False, default=list)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), onupdate=lambda: datetime.now(timezone.utc))

    runs: Mapped[list["SimulationRun"]] = relationship("SimulationRun", back_populates="definition", cascade="all, delete-orphan")


class SimulationRun(Base):
    __tablename__ = "simulation_runs"

    id: Mapped[str] = mapped_column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    simulation_definition_id: Mapped[str] = mapped_column(String, ForeignKey("simulation_definitions.id", ondelete="CASCADE"), nullable=False, index=True)
    scene_id: Mapped[str] = mapped_column(String, ForeignKey("scenes.id", ondelete="CASCADE"), nullable=False, index=True)
    user_id: Mapped[int] = mapped_column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    mode: Mapped[str] = mapped_column(String, nullable=False, default="declared", server_default="declared")
    status: Mapped[str] = mapped_column(String, nullable=False, default="pending")  # pending | running | completed | failed | cancelled
    started_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))
    completed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    total_duration_ms: Mapped[int] = mapped_column(Integer, default=0)
    success: Mapped[bool] = mapped_column(Boolean, default=True)
    summary: Mapped[dict] = mapped_column(JsonType, default=dict)

    definition: Mapped["SimulationDefinition"] = relationship("SimulationDefinition", back_populates="runs")
    events: Mapped[list["SimulationEvent"]] = relationship("SimulationEvent", back_populates="run", cascade="all, delete-orphan", order_by="SimulationEvent.step_index", lazy="selectin")


class SimulationEvent(Base):
    __tablename__ = "simulation_events"

    id: Mapped[str] = mapped_column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    run_id: Mapped[str] = mapped_column(String, ForeignKey("simulation_runs.id", ondelete="CASCADE"), nullable=False, index=True)
    stage_id: Mapped[str | None] = mapped_column(String, ForeignKey("stages.id", ondelete="SET NULL"), nullable=True, index=True)
    step_index: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    action: Mapped[str] = mapped_column(String, nullable=False, default="http_request")
    status: Mapped[str] = mapped_column(String, nullable=False, default="success")  # success | failed | retried
    duration_ms: Mapped[int] = mapped_column(Integer, default=0)
    request_payload: Mapped[dict] = mapped_column(JsonType, default=dict)
    response_payload: Mapped[dict] = mapped_column(JsonType, default=dict)
    error_message: Mapped[str | None] = mapped_column(Text, nullable=True)
    timestamp: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))

    run: Mapped["SimulationRun"] = relationship("SimulationRun", back_populates="events")
