from playwright.sync_api import sync_playwright
from pathlib import Path
from PIL import Image
import io
with sync_playwright() as p:
 b=p.chromium.launch(channel='chrome')
 page=b.new_page(viewport=dict(width=1920,height=1080),device_scale_factor=.3)
 page.goto(Path('composition/index.html').resolve().as_uri())
 page.evaluate("document.fonts.ready")
 a=Image.new('RGB',(1152,1296))
 for i,t in enumerate([1.35,4.7,5.6,8.6,11,14.36,16,20]):
    page.evaluate('t=>{window.__timelines.ad.seek(t,false)}',t)
    a.paste(Image.open(io.BytesIO(page.screenshot())),(576*(i%2),324*(i//2)))
 a.save('preview.jpg',quality=93)
 b.close()
