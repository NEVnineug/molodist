# Composite a transparent 3D render onto the plan "paper" colour with a soft contact shadow, export WebP sizes.
import sys
from PIL import Image, ImageFilter
src, out = sys.argv[1], sys.argv[2]
im = Image.open(src).convert('RGBA')
W, H = im.size
paper = (236, 234, 229, 255)
a = im.split()[3]
sh = Image.new('L', (W, H), 0); sh.paste(a.point(lambda v: 255 if v > 8 else 0), (int(W * .012), int(H * .02)))
sh = sh.filter(ImageFilter.GaussianBlur(W * .018)).point(lambda v: int(v * .32))
bg = Image.new('RGBA', (W, H), paper)
bg = Image.composite(Image.new('RGBA', (W, H), (150, 140, 128, 255)), bg, sh)
bg.alpha_composite(im)
bg = bg.convert('RGB')
for s in (1600, 1000, 600):
    bg.resize((s, s), Image.LANCZOS).save(f'{out}-{s}.webp', 'WEBP', quality=86, method=6)
print('  saved', out)
