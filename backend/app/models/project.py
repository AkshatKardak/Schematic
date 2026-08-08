import uuid
from datetime import datetime
from sqlalchemy import Column, Integer, String, DateTime, Text, ForeignKey
from sqlalchemy.orm import relationship
from app.db.base import Base

class Project(Base):
    __tablename__ = 'projects'
    
    id = Column(Integer, primary_key=True)
    owner_id = Column(Integer, ForeignKey('users.id'), nullable=False)
    name = Column(String(255), nullable=False)
    description = Column(Text)
    visibility = Column(String(20), default='private', nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    share_slug = Column(String(36), unique=True, nullable=True)
    
    # Relationships
    owner = relationship("User", back_populates="projects")
    scenes = relationship("Scene", back_populates="project", cascade="all, delete-orphan")
    assets = relationship("Asset", back_populates="project", cascade="all, delete-orphan")


def generate_slug() -> str:
    """Generate a unique slug for public sharing."""
    return uuid.uuid4().hex[:12]

# Pre-generate a default slug if none exists
def _ensure_slug(mapper, connection, target):
    if not target.share_slug:
        target.share_slug = generate_slug()

from sqlalchemy import event as sqla_event
# Auto-generate slug on insert if missing
sqla_event.listen(Project, 'before_insert', _ensure_slug)