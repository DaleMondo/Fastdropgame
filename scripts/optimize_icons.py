from pathlib import Path
from PIL import Image

root = Path(__file__).resolve().parents[1] / "assets" / "images"
source = root / "ledge-drop-icon.png"
image = Image.open(source).convert("RGBA")
image.thumbnail((512, 512), Image.Resampling.LANCZOS)
for name in [
    "ledge-drop-icon.png",
    "icon.png",
    "splash-icon.png",
    "favicon.png",
    "android-icon-foreground.png",
]:
    image.save(root / name, format="PNG", optimize=True, compress_level=9)
