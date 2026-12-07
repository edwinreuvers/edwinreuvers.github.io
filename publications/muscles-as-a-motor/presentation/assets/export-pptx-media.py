"""Capture the existing presentation.html for the offline PPTX; no HTML render.
Requires playwright, Chromium and ffmpeg. Run from the project directory.
"""
from pathlib import Path
import subprocess, os
from playwright.sync_api import sync_playwright
ROOT = Path(__file__).resolve().parents[1]
os.chdir(ROOT)
OUT = ROOT / 'ani/pptx'
OUT.mkdir(parents=True, exist_ok=True)
os.environ.setdefault('PLAYWRIGHT_BROWSERS_PATH', '/tmp/pptx-browsers')
with sync_playwright() as p:
    browser = p.chromium.launch(args=['--no-sandbox'])
    page = browser.new_page(viewport={'width':1920,'height':1080}, device_scale_factor=1)
    page.add_init_script('''window._frames=new Map();window._fid=0;window._now=0;
      window.requestAnimationFrame=cb=>{_frames.set(++_fid,cb);return _fid};
      window.cancelAnimationFrame=id=>_frames.delete(id);
      window.tick=ms=>{_now+=ms;const q=[..._frames.values()];_frames.clear();q.forEach(cb=>cb(_now));};''')
    page.goto((ROOT/'presentation.html').as_uri())
    page.wait_for_function('window.Reveal && Reveal.isReady()')
    page.evaluate("Reveal.configure({transition:'none',controls:false,history:false});")
    page.add_style_tag(content='.slide-menu-button,.chalkboard-button{display:none!important} *{transition:none!important}')
    page.evaluate('document.fonts.ready')
    for i in range(11):
        page.evaluate('(i)=>{Reveal.slide(i,0,99);tick(0);tick(7000)}',i)
        page.wait_for_timeout(150)
        page.screenshot(path=str(OUT/f'slide-{i+1:02}.png'))
    # Full-slide movies retain all labels and staged explanations.
    configs = {2: (26,[(0,-1),(2,0),(8,1),(12,2),(16,3),(23,4)]),
               4: (26,[(0,-1),(2,0),(9,1),(16,2),(18,3)]),
               8: (20,[(0,0),(8,1),(14,2)])}
    for slide,(duration,stages) in configs.items():
        target=ROOT/f'ani/slide-{slide:02}.mp4'
        encoder=subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','image2pipe','-vcodec','png','-r','25','-i','-', '-an','-c:v','libx264','-preset','fast','-crf','20','-pix_fmt','yuv420p','-movflags','+faststart',str(target)],stdin=subprocess.PIPE)
        for frame in range(duration*25):
            for sec,fragment in stages:
                if frame==sec*25:
                    page.evaluate('([i,f])=>{Reveal.slide(i,0,f);tick(0)}',[slide-1,fragment])
            page.evaluate('tick(40)')
            encoder.stdin.write(page.screenshot())
        encoder.stdin.close()
        assert encoder.wait()==0
        print(target,flush=True)
    browser.close()
