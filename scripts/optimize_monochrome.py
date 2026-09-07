from pathlib import Path
from PIL import Image

path = Path("assets/images/android-icon-monochrome.png")
image = Image.open(path).convert("RGBA")
image.thumbnail((512, 512), Image.Resampling.LANCZOS)
image.save(path, format="PNG", optimize=True, compress_level=9)
