from __future__ import annotations

import uuid
from typing import TYPE_CHECKING
from sqlalchemy import String, Integer, ForeignKey
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.db.base import Base, JsonType

if TYPE_CHECKING:
    from app.models.scene import Scene

class Stage(Base):
    __tablename__ = "stages"

    id: Mapped[str] = mapped_column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    scene_id: Mapped[str] = mapped_column(String, ForeignKey("scenes.id", ondelete="CASCADE"), nullable=False, index=True)
    order_index: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    title: Mapped[str] = mapped_column(String, nullable=False)
    description: Mapped[str | None] = mapped_column(String, nullable=True, default="")
    icon_asset_id: Mapped[str | None] = mapped_column(String, ForeignKey("assets.id", ondelete="SET NULL"), nullable=True)
    media_asset_id: Mapped[str | None] = mapped_column(String, ForeignKey("assets.id", ondelete="SET NULL"), nullable=True)
    narration_asset_id: Mapped[str | None] = mapped_column(String, ForeignKey("assets.id", ondelete="SET NULL"), nullable=True)
    presenter_notes: Mapped[str | None] = mapped_column(String, default="")
    color: Mapped[str | None] = mapped_column(String, nullable=True, default="#A67C3D")
    focus_node_ids: Mapped[list] = mapped_column(JsonType, nullable=False, default=list)
    camera_keyframe: Mapped[dict | None] = mapped_column(JsonType, nullable=True)
    focus_edge_ids: Mapped[list] = mapped_column(JsonType, nullable=False, default=list)

    scene: Mapped["Scene"] = relationship("Scene", back_populates="stages")

