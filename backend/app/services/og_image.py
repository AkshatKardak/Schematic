"""Open Graph Image Generator for 3D System Scenes.
Generates an industrial, high-precision 1200x630 blueprint preview image in PNG format."""
import os
import io
import logging
from typing import Any, Optional
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

from app.core.config import settings
from app.services.asset_service import UPLOAD_DIR

logger = logging.getLogger(__name__)


def generate_og_image_png(scene_data: dict[str, Any], scene_id: str) -> bytes:
    """Renders a 1200x630 Open Graph PNG preview of the schematic scene."""
    width, height = 1200, 630
    # Background: Blueprint ink #0E2238
    img = Image.new("RGBA", (width, height), (14, 34, 56, 255))
    draw = ImageDraw.Draw(img)

    # 1. Blueprint Grid Lines (40px spacing, subtle chalk-line)
    for x in range(0, width, 40):
        draw.line([(x, 0), (x, height)], fill=(201, 214, 227, 15), width=1)
    for y in range(0, height, 40):
        draw.line([(0, y), (width, y)], fill=(201, 214, 227, 15), width=1)

    # 2. Outer Technical Blueprint Border
    draw.rectangle([(24, 24), (width - 24, height - 24)], outline=(201, 214, 227, 40), width=1)
    draw.rectangle([(28, 28), (width - 28, height - 28)], outline=(201, 214, 227, 25), width=1)

    # 3. Header: Brand Eyebrow & Live Marker
    draw.rectangle([(48, 48), (56, 56)], fill=(166, 124, 61, 255))  # Brass #A67C3D accent dot
    try:
        font_eyebrow = ImageFont.truetype("arial.ttf", 14)
        font_title = ImageFont.truetype("arial.ttf", 36)
        font_sub = ImageFont.truetype("arial.ttf", 16)
        font_card = ImageFont.truetype("arial.ttf", 14)
    except Exception:
        font_eyebrow = ImageFont.load_default()
        font_title = ImageFont.load_default()
        font_sub = ImageFont.load_default()
        font_card = ImageFont.load_default()

    draw.text((68, 45), "SCHEMATIC // LIVING 3D BLUEPRINT", fill=(166, 124, 61, 255), font=font_eyebrow)

    # 4. Title & Description
    title = (scene_data.get("title") or "System Architecture Pipeline").upper()
    if len(title) > 45:
        title = title[:42] + "..."
    draw.text((48, 80), title, fill=(244, 242, 236, 255), font=font_title)

    stages = scene_data.get("stages", [])
    nodes = scene_data.get("nodes", [])
    status_text = f"{len(stages)} STAGES  |  {len(nodes)} NODES  |  STATUS: NOMINAL  |  14ms TRANSIT"
    draw.text((48, 130), status_text, fill=(76, 184, 196, 255), font=font_sub)

    # Hairline divider
    draw.line([(48, 160), (width - 48, 160)], fill=(201, 214, 227, 40), width=1)

    # 5. Central Diagram Blueprint (Multi-Stage Node Visualization)
    card_y = 210
    card_h = 240
    num_boxes = max(len(stages), 3)
    num_boxes = min(num_boxes, 4)
    box_w = 230
    gap = (width - 96 - (num_boxes * box_w)) // max(num_boxes - 1, 1)

    for i in range(num_boxes):
        box_x = 48 + i * (box_w + gap)
        # Stage Box
        draw.rectangle(
            [(box_x, card_y), (box_x + box_w, card_y + card_h)],
            fill=(26, 37, 48, 230),  # #1A2530
            outline=(201, 214, 227, 70),
            width=1,
        )
        # Header banner inside box
        draw.rectangle([(box_x, card_y), (box_x + box_w, card_y + 36)], fill=(201, 214, 227, 20))
        draw.line([(box_x, card_y + 36), (box_x + box_w, card_y + 36)], fill=(201, 214, 227, 40), width=1)

        stage_label = f"STAGE 0{i + 1}"
        draw.text((box_x + 14, card_y + 10), stage_label, fill=(166, 124, 61, 255), font=font_card)

        # Stage Title
        st_title = stages[i].get("title", f"Service Unit {i + 1}") if i < len(stages) else f"Execution Tier {i + 1}"
        if len(st_title) > 22:
            st_title = st_title[:19] + "..."
        draw.text((box_x + 14, card_y + 55), st_title, fill=(244, 242, 236, 255), font=font_card)

        # Microservice Node tags inside
        draw.rectangle([(box_x + 14, card_y + 100), (box_x + box_w - 14, card_y + 145)], fill=(14, 34, 56, 180), outline=(76, 184, 196, 60))
        draw.text((box_x + 24, card_y + 115), "CLUSTER INGRESS" if i == 0 else "EVENT MESH" if i == 1 else "STATE DB", fill=(76, 184, 196, 255), font=font_card)

        # Status telemetry pill
        draw.ellipse([(box_x + 16, card_y + 195), (box_x + 24, card_y + 203)], fill=(76, 184, 196, 255))
        draw.text((box_x + 32, card_y + 192), "100% NOMINAL", fill=(201, 214, 227, 180), font=font_card)

        # Connecting arrow to next box
        if i < num_boxes - 1:
            arrow_start_x = box_x + box_w
            arrow_end_x = box_x + box_w + gap
            arrow_y = card_y + (card_h // 2)
            draw.line([(arrow_start_x, arrow_y), (arrow_end_x, arrow_y)], fill=(76, 184, 196, 180), width=2)
            # Arrow head
            draw.polygon(
                [(arrow_end_x - 6, arrow_y - 5), (arrow_end_x, arrow_y), (arrow_end_x - 6, arrow_y + 5)],
                fill=(76, 184, 196, 255),
            )

    # 6. Footer
    draw.line([(48, height - 70), (width - 48, height - 70)], fill=(201, 214, 227, 40), width=1)
    draw.text((48, height - 52), "INTERACTIVE 3D CAD ENGINE // DETERMINISTIC TOPOLOGY", fill=(201, 214, 227, 140), font=font_card)
    draw.text((width - 170, height - 52), "schematic.app", fill=(166, 124, 61, 255), font=font_card)

    bio = io.BytesIO()
    img.save(bio, format="PNG", optimize=True)
    return bio.getvalue()


async def generate_and_save_og_image(scene_data: dict[str, Any], scene_id: str) -> Optional[str]:
    """Generates PNG OG image and stores it locally. Returns stable public URL, or None if failed."""
    try:
        png_bytes = generate_og_image_png(scene_data, scene_id)
        filename = f"og_{scene_id}.png"
        filepath = UPLOAD_DIR / filename
        filepath.write_bytes(png_bytes)
        logger.info("Generated Open Graph image for scene %s at %s", scene_id, filepath)
        return f"/api/v1/public/og-image/{filename}"
    except Exception as exc:
        logger.warning("OG image generation failed for scene %s: %s", scene_id, exc)
        return None
