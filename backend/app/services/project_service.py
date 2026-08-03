"""Project CRUD service."""
from typing import List, Optional
from uuid import UUID

from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.project import Project
from app.schemas.project import ProjectCreate, ProjectUpdate


async def list_projects(
    db: AsyncSession, owner_id: UUID, limit: int = 20, offset: int = 0
) -> tuple[List[Project], int]:
    q = select(Project).where(Project.owner_id == owner_id)
    total_result = await db.execute(select(func.count()).select_from(q.subquery()))
    total = total_result.scalar_one()
    result = await db.execute(q.order_by(Project.updated_at.desc()).limit(limit).offset(offset))
    return result.scalars().all(), total


async def get_project(
    db: AsyncSession, project_id: UUID, owner_id: UUID
) -> Optional[Project]:
    result = await db.execute(
        select(Project).where(Project.id == project_id, Project.owner_id == owner_id)
    )
    return result.scalar_one_or_none()


async def create_project(
    db: AsyncSession, owner_id: UUID, payload: ProjectCreate
) -> Project:
    project = Project(
        owner_id=owner_id,
        name=payload.name,
        description=payload.description,
        visibility=payload.visibility,
    )
    db.add(project)
    await db.commit()
    await db.refresh(project)
    return project


async def update_project(
    db: AsyncSession, project: Project, payload: ProjectUpdate
) -> Project:
    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(project, field, value)
    await db.commit()
    await db.refresh(project)
    return project


async def delete_project(db: AsyncSession, project: Project) -> None:
    await db.delete(project)
    await db.commit()
