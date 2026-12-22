from pathlib import Path
icons = Path(__file__).resolve().parents[1] / 'icons'
from PIL import Image,ImageDraw
for n in [16,32,48,128]:
    im=Image.new("RGBA",(512,512))
    d=ImageDraw.Draw(im)
    d.rounded_rectangle((0,0,511,511),112,'#2855eb')
    d.rounded_rectangle((75,107,437,405),39,'white')
    d.rectangle((119,153,393,190),'#142953')
    d.rectangle((119,226,198,360),'#71efcd')
    d.rectangle((230,226,393,360),'#2855eb')
    im.resize((n,n),Image.Resampling.LANCZOS).save(icons / f'{n}.png')
