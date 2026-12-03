from __future__ import annotations

import uuid
from datetime import datetime, timezone
from typing import TYPE_CHECKING
from sqlalchemy import String, Integer, DateTime, ForeignKey
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.db.base import Base, JsonType

if TYPE_CHECKING:
    from app.models.project import Project
    from app.models.stage import Stage
    from app.models.node import Node
    from app.models.edge import Edge
    from app.models.analytics_event import AnalyticsEvent

class Scene(Base):
    __tablename__ = "scenes"

    id: Mapped[str] = mapped_column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    project_id: Mapped[int] = mapped_column(Integer, ForeignKey("projects.id", ondelete="CASCADE"), nullable=False, index=True)
    title: Mapped[str | None] = mapped_column(String, nullable=True)
    template_type: Mapped[str] = mapped_column(String, nullable=False, default="linear_pipeline")
    # template_type values: linear_pipeline | hub_spoke | warehouse_grid | branching | event_driven_mesh | cqrs_event_sourcing | microservices_dag | serverless_edge
    config_json: Mapped[dict] = mapped_column(JsonType, nullable=False, default=dict)
    status: Mapped[str] = mapped_column(String, nullable=False, default="draft")
    # status values: draft | published | archived
    share_slug: Mapped[str | None] = mapped_column(String, unique=True, nullable=True, index=True)
    og_image_url: Mapped[str | None] = mapped_column(String, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))

    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), onupdate=lambda: datetime.now(timezone.utc))

    project: Mapped["Project"] = relationship("Project", back_populates="scenes")
    stages: Mapped[list["Stage"]] = relationship("Stage", back_populates="scene", cascade="all, delete-orphan", order_by="Stage.order_index", lazy="selectin")
    nodes: Mapped[list["Node"]] = relationship("Node", back_populates="scene", cascade="all, delete-orphan", lazy="selectin")
    edges: Mapped[list["Edge"]] = relationship("Edge", back_populates="scene", cascade="all, delete-orphan", lazy="selectin")
    analytics_events: Mapped[list["AnalyticsEvent"]] = relationship("AnalyticsEvent", back_populates="scene", cascade="all, delete-orphan")
