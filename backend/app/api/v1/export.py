import logging
from typing import Optional, Literal
from fastapi import APIRouter, HTTPException, Response, Depends
from pydantic import BaseModel, Field
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.core.deps import get_db
from app.models.scene import Scene
from app.services.pdf_export import generate_scene_pdf
from app.services.pptx_export import generate_scene_pptx

logger = logging.getLogger(__name__)
router = APIRouter()


class ExportRequest(BaseModel):
    format: Literal["pdf", "pptx"] = "pdf"
    include_qr: bool = True
    qr_url: Optional[str] = None


@router.post("/scenes/{scene_id}/export")
async def export_scene(
    scene_id: str,
    body: ExportRequest,
    db: AsyncSession = Depends(get_db),
):
    """Export 3D schematic scene diagram and stages as interactive PDF or PowerPoint deck."""
    # Attempt to load scene from database, or synthesize standard data
    scene_data = {
        "title": "System Architecture Pipeline",
        "description": "3D Spatial node graph and execution stages.",
        "nodes": [],
        "stages": [],
    }

    try:
        stmt = select(Scene).where(Scene.id == scene_id)
        res = await db.execute(stmt)
        scene = res.scalars().first()
        if scene and scene.config_json:
            scene_data = scene.config_json
    except Exception:
        pass

    qr_target_url = body.qr_url or f"https://schematic.app/view/{scene_id}"

    if body.format == "pdf":
        pdf_bytes = generate_scene_pdf(scene_data, include_qr=body.include_qr, qr_url=qr_target_url)
        return Response(
            content=pdf_bytes,
            media_type="application/pdf",
            headers={"Content-Disposition": f'attachment; filename="schematic_{scene_id}.pdf"'},
        )
    elif body.format == "pptx":
        pptx_bytes = generate_scene_pptx(scene_data, include_qr=body.include_qr, qr_url=qr_target_url)
        return Response(
            content=pptx_bytes,
            media_type="application/vnd.openxmlformats-officedocument.presentationml.presentation",
            headers={"Content-Disposition": f'attachment; filename="schematic_{scene_id}.pptx"'},
        )
    else:
        raise HTTPException(status_code=400, detail="Unsupported export format.")
