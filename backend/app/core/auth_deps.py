from fastapi import HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from app.models.project import Project
from app.models.scene import Scene
from app.models.stage import Stage
from app.models.scene_version import SceneVersion
from app.models.asset import Asset
from app.models.ai_generation import AiGenerationJob
from app.models.simulation import SimulationDefinition, SimulationRun


def parse_int_id(val: int | str, item_name: str = "Resource") -> int:
    try:
        return int(val)
    except (ValueError, TypeError):
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"{item_name} not found"
        )


async def get_project_for_user(db: AsyncSession, project_id: int | str, user_id: int) -> Project:
    pid = parse_int_id(project_id, "Project")
    result = await db.execute(
        select(Project).where(Project.id == pid, Project.owner_id == user_id)
    )
    project = result.scalar_one_or_none()
    if not project:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Project not found")
    return project


async def get_scene_for_user(db: AsyncSession, scene_id: str, user_id: int) -> tuple[Scene, Project]:
    result = await db.execute(
        select(Scene, Project)
        .join(Project, Scene.project_id == Project.id)
        .where(Scene.id == scene_id, Project.owner_id == user_id)
    )
    row = result.first()
    if not row:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Scene not found")
    return row[0], row[1]


async def get_stage_for_user(db: AsyncSession, stage_id: str, user_id: int) -> tuple[Stage, Scene, Project]:
    result = await db.execute(
        select(Stage, Scene, Project)
        .join(Scene, Stage.scene_id == Scene.id)
        .join(Project, Scene.project_id == Project.id)
        .where(Stage.id == stage_id, Project.owner_id == user_id)
    )
    row = result.first()
    if not row:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Stage not found")
    return row[0], row[1], row[2]


async def get_version_for_user(db: AsyncSession, version_id: str, user_id: int) -> tuple[SceneVersion, Scene, Project]:
    result = await db.execute(
        select(SceneVersion, Scene, Project)
        .join(Scene, SceneVersion.scene_id == Scene.id)
        .join(Project, Scene.project_id == Project.id)
        .where(SceneVersion.id == version_id, Project.owner_id == user_id)
    )
    row = result.first()
    if not row:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Version not found")
    return row[0], row[1], row[2]


async def get_asset_for_user(db: AsyncSession, asset_id: str, user_id: int) -> tuple[Asset, Project]:
    result = await db.execute(
        select(Asset, Project)
        .join(Project, Asset.project_id == Project.id)
        .where(Asset.id == asset_id, Project.owner_id == user_id)
    )
    row = result.first()
    if not row:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Asset not found")
    return row[0], row[1]


async def get_simulation_for_user(db: AsyncSession, simulation_id: str, user_id: int) -> tuple[SimulationDefinition, Scene, Project]:
    result = await db.execute(
        select(SimulationDefinition, Scene, Project)
        .join(Scene, SimulationDefinition.scene_id == Scene.id)
        .join(Project, Scene.project_id == Project.id)
        .where(SimulationDefinition.id == simulation_id, Project.owner_id == user_id)
    )
    row = result.first()
    if not row:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Simulation not found")
    return row[0], row[1], row[2]


async def get_generation_for_user(db: AsyncSession, generation_id: str, user_id: int) -> tuple[AiGenerationJob, Project]:
    result = await db.execute(
        select(AiGenerationJob, Project)
        .join(Project, AiGenerationJob.project_id == Project.id)
        .where(AiGenerationJob.id == generation_id, Project.owner_id == user_id)
    )
    row = result.first()
    if not row:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Generation job not found")
    return row[0], row[1]
