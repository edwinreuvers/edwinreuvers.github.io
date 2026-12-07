"""Split captures at the Reveal fragment boundaries, with first-frame posters."""
from pathlib import Path
import subprocess
root=Path(__file__).resolve().parents[1]
out=root/'ani/pptx'
segments={2:[(2,8),(8,12),(12,16),(16,23)],4:[(2,9),(9,16),(16,18),(18,26)],8:[(0,8),(8,14),(14,20)]}
def run(*args):
    subprocess.run(['ffmpeg','-y','-loglevel','error',*map(str,args)],check=True)
for slide, intervals in segments.items():
    src=root/f'ani/slide-{slide:02}.mp4'
    run('-i',src,'-frames:v',1,out/f'slide-{slide:02}-initial.png')
    for i,(start,end) in enumerate(intervals,1):
        dest=root/f'ani/slide-{slide:02}-step-{i:02}.mp4'
        run('-ss',start,'-i',src,'-t',end-start,'-an','-c:v','libx264','-preset','fast','-crf',18,'-pix_fmt','yuv420p','-movflags','+faststart',dest)
        run('-i',dest,'-frames:v',1,out/f'slide-{slide:02}-step-{i:02}.png')
    print(f'Slide {slide}: {len(intervals)} separate clips',flush=True)
# The final formula is a static fifth fragment.
run('-ss',24,'-i',root/'ani/slide-02.mp4','-frames:v',1,out/'slide-02-step-05.png')
