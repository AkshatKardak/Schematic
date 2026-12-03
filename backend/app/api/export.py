import logging
from typing import Optional, Literal
from fastapi import APIRouter, HTTPException, Response, Depends, Request, status
from pydantic import BaseModel
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.deps import get_db, get_current_user
from app.core.auth_deps import get_scene_for_user
from app.core.limiter import limiter
from app.models.user import User
from app.services.pdf_export import generate_scene_pdf
from app.services.pptx_export import generate_scene_pptx

logger = logging.getLogger(__name__)
router = APIRouter()


class ExportRequest(BaseModel):
    format: Literal["pdf", "pptx"] = "pdf"
    include_live_url: bool = True
    live_url: Optional[str] = None


@router.post("/scenes/{scene_id}/export")
@limiter.limit("10/minute")
async def export_scene(
    request: Request,
    scene_id: str,
    body: ExportRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Export 3D schematic scene diagram and stages as interactive PDF or PowerPoint deck.
    Requires authentication and verifies project ownership to prevent IDOR."""
    scene, project = await get_scene_for_user(db, scene_id, current_user.id)

    if not scene.config_json and not getattr(scene, "nodes", None):
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Scene configuration is empty or not found",
        )

    scene_data = dict(scene.config_json or {})
    if scene.title and "title" not in scene_data:
        scene_data["title"] = scene.title
    if getattr(scene, "nodes", None):
        scene_data["nodes"] = [
            {
                "id": n.id,
                "label": n.label,
                "type": n.node_type,
                "position": n.position_hint or "[0, 0, 0]",
                "redundancy": n.redundancy,
            }
            for n in scene.nodes
        ]
    if getattr(scene, "edges", None):
        scene_data["edges"] = [
            {
                "from_node": e.from_node_id,
                "to_node": e.to_node_id,
                "protocol": e.protocol,
                "latency_ms": e.latency_ms,
                "label": e.label,
            }
            for e in scene.edges
        ]
    live_target_url = body.live_url or f"https://schematic.app/view/{scene_id}"

    try:
        if body.format == "pdf":
            pdf_bytes = generate_scene_pdf(scene_data, include_live_url=body.include_live_url, live_url=live_target_url)
            return Response(
                content=pdf_bytes,
                media_type="application/pdf",
                headers={"Content-Disposition": f'attachment; filename="schematic_{scene_id}.pdf"'},
            )
        elif body.format == "pptx":
            pptx_bytes = generate_scene_pptx(scene_data, include_live_url=body.include_live_url, live_url=live_target_url)
            return Response(
                content=pptx_bytes,
                media_type="application/vnd.openxmlformats-officedocument.presentationml.presentation",
                headers={"Content-Disposition": f'attachment; filename="schematic_{scene_id}.pptx"'},
            )
        else:
            raise HTTPException(status_code=400, detail="Unsupported export format.")
    except RuntimeError as exc:
        raise HTTPException(status_code=501, detail=f"Export engine unavailable: {exc}")
    except HTTPException:
        raise
    except Exception:
        logger.exception("Unexpected error during scene export")
        raise HTTPException(status_code=500, detail="Export generation failed.")
