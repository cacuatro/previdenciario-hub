import textwrap
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
import os

IMAGES_DIR = Path("static/images")
IMAGES_DIR.mkdir(parents=True, exist_ok=True)

# Brand colors (azul jurídico)
BG_COLOR = (15, 32, 65)       # Azul escuro
ACCENT_COLOR = (212, 175, 55)  # Dourado
TEXT_COLOR = (255, 255, 255)   # Branco
SECONDARY_COLOR = (180, 200, 230)  # Azul claro

IMG_WIDTH = 1080
IMG_HEIGHT = 1080


def create_post_image(topic: str, main_text: str, post_id: int) -> str:
    """Gera uma imagem 1080x1080 para o post do Instagram."""
    img = Image.new("RGB", (IMG_WIDTH, IMG_HEIGHT), BG_COLOR)
    draw = ImageDraw.Draw(img)

    # Gradient overlay (simulated with rectangles)
    for i in range(200):
        alpha = int(30 * (i / 200))
        draw.rectangle(
            [0, IMG_HEIGHT - 200 + i, IMG_WIDTH, IMG_HEIGHT - 200 + i + 1],
            fill=(212, 175, 55, alpha),
        )

    # Top accent bar
    draw.rectangle([0, 0, IMG_WIDTH, 8], fill=ACCENT_COLOR)

    # Load fonts (fallback to default if custom fonts not available)
    try:
        font_title = ImageFont.truetype("/System/Library/Fonts/Helvetica.ttc", 52)
        font_body = ImageFont.truetype("/System/Library/Fonts/Helvetica.ttc", 36)
        font_small = ImageFont.truetype("/System/Library/Fonts/Helvetica.ttc", 28)
        font_label = ImageFont.truetype("/System/Library/Fonts/Helvetica.ttc", 24)
    except Exception:
        font_title = ImageFont.load_default()
        font_body = font_title
        font_small = font_title
        font_label = font_title

    # Label: DIREITO PREVIDENCIÁRIO
    label = "DIREITO PREVIDENCIÁRIO"
    draw.text((60, 60), label, font=font_label, fill=ACCENT_COLOR)

    # Separator line
    draw.rectangle([60, 100, 300, 104], fill=ACCENT_COLOR)

    # Topic (title)
    topic_lines = textwrap.wrap(topic.upper(), width=22)
    y = 140
    for line in topic_lines[:3]:
        draw.text((60, y), line, font=font_title, fill=TEXT_COLOR)
        y += 70

    # Divider
    draw.rectangle([60, y + 20, IMG_WIDTH - 60, y + 23], fill=ACCENT_COLOR)

    # Main text body
    body_lines = textwrap.wrap(main_text, width=38)
    y += 50
    for line in body_lines[:10]:
        draw.text((60, y), line, font=font_body, fill=SECONDARY_COLOR)
        y += 50

    # Bottom branding
    draw.rectangle([0, IMG_HEIGHT - 80, IMG_WIDTH, IMG_HEIGHT], fill=ACCENT_COLOR)
    draw.text((60, IMG_HEIGHT - 55), "⚖ Direito Previdenciário", font=font_small, fill=BG_COLOR)
    draw.text((IMG_WIDTH - 300, IMG_HEIGHT - 55), "Siga para mais dicas", font=font_small, fill=BG_COLOR)

    # Save
    filepath = IMAGES_DIR / f"post_{post_id}.jpg"
    img.save(filepath, "JPEG", quality=95)
    return str(filepath)
