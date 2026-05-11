import httpx
import os
from pathlib import Path
from typing import Optional
from config import settings


GRAPH_API = "https://graph.facebook.com/v21.0"


async def upload_image_to_instagram(image_path: str, caption: str) -> dict:
    """Upload image and publish to Instagram. Returns post_id on success."""
    if not settings.instagram_access_token or not settings.instagram_account_id:
        return {"error": "Instagram não configurado. Adicione INSTAGRAM_ACCESS_TOKEN e INSTAGRAM_ACCOUNT_ID no .env"}

    async with httpx.AsyncClient(timeout=60) as client:
        # Step 1: Upload image as public URL or via container
        # For local images, we need to serve them publicly first
        # Here we use the image URL approach (must be publicly accessible)
        # During dev, you can use ngrok or similar to expose local images
        image_url = _get_public_image_url(image_path)
        if not image_url:
            return {"error": "Imagem não pode ser servida publicamente. Configure um servidor de imagens."}

        # Create media container
        container_resp = await client.post(
            f"{GRAPH_API}/{settings.instagram_account_id}/media",
            params={
                "image_url": image_url,
                "caption": caption,
                "access_token": settings.instagram_access_token,
            },
        )
        container_data = container_resp.json()
        if "error" in container_data:
            return {"error": container_data["error"].get("message", "Erro ao criar container")}

        container_id = container_data.get("id")
        if not container_id:
            return {"error": "Falha ao criar container de mídia"}

        # Step 2: Publish container
        publish_resp = await client.post(
            f"{GRAPH_API}/{settings.instagram_account_id}/media_publish",
            params={
                "creation_id": container_id,
                "access_token": settings.instagram_access_token,
            },
        )
        publish_data = publish_resp.json()
        if "error" in publish_data:
            return {"error": publish_data["error"].get("message", "Erro ao publicar")}

        return {"post_id": publish_data.get("id"), "success": True}


async def get_instagram_account_info() -> dict:
    if not settings.instagram_access_token or not settings.instagram_account_id:
        return {"connected": False, "message": "Token não configurado"}

    async with httpx.AsyncClient() as client:
        resp = await client.get(
            f"{GRAPH_API}/{settings.instagram_account_id}",
            params={
                "fields": "username,followers_count,media_count",
                "access_token": settings.instagram_access_token,
            },
        )
        data = resp.json()
        if "error" in data:
            return {"connected": False, "message": data["error"].get("message")}
        return {"connected": True, **data}


def _get_public_image_url(image_path: str) -> Optional[str]:
    """
    Returns a publicly accessible URL for the image.
    Configure BASE_IMAGE_URL in .env when running on a server.
    """
    base_url = os.getenv("BASE_IMAGE_URL", "")
    if not base_url:
        return None
    filename = Path(image_path).name
    return f"{base_url.rstrip('/')}/static/images/{filename}"
