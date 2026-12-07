"""Quarto post-render: offline PPTX with one build step per physical slide.
LibreOffice does not reliably hide/sequence multiple movies on one slide.
Use at most one movie per slide; advancing a slide is the only step trigger.
The artwork retains the logical slide numbers 1/11 through 11/11.
Requires python-pptx. Input is the fresh 11-slide Quarto render.
"""
from pathlib import Path
import sys, os, json
if 'QUARTO_PROJECT_OUTPUT_FILES' in os.environ and 'presentation_pptx.pptx' not in os.environ['QUARTO_PROJECT_OUTPUT_FILES'].splitlines():
    sys.exit(0)
try:
    from pptx import Presentation
except ImportError:
    fallback=Path('/tmp/pptx-env/bin/python')
    if fallback.exists() and Path(sys.executable)!=fallback:
        os.execv(str(fallback),[str(fallback),__file__])
    raise SystemExit('Install python-pptx: python -m pip install python-pptx')
from pptx.util import Inches
from pptx.enum.shapes import MSO_SHAPE
from pptx.dml.color import RGBColor
from pptx.oxml import parse_xml
from pptx.oxml.ns import nsdecls
root=Path(__file__).resolve().parents[1]
target=root/'presentation_pptx.pptx'
source=Presentation(target)
assert len(source.slides)==11,'Run quarto render presentation_pptx.qmd --to pptx first.'
prs=Presentation()
prs.slide_width=Inches(13.333333)
prs.slide_height=Inches(7.5)
prs.core_properties.title='Muscles as a Motor — offline backup'
prs.core_properties.author='Edwin Reuvers'
manifest=[]

def picture(slide,path,box=None):
    box=box or (0,0,prs.slide_width,prs.slide_height)
    return slide.shapes.add_picture(str(path),*box)

def movie(slide,clip,poster,box=None):
    box=box or (0,0,prs.slide_width,prs.slide_height)
    shape=slide.shapes.add_movie(str(clip),*box,poster_frame_image=str(poster),mime_type='video/mp4')
    # This physical slide is itself the click-triggered step. Play its sole
    # movie on entry, with no main animation sequence to consume later clicks.
    cond=slide._element.xpath('.//p:video/p:cMediaNode/p:cTn/p:stCondLst/p:cond')
    assert len(cond)==1
    cond[0].set('delay','0')
    # Clicking the video advances, just like the keyboard/presenter.
    link=shape._element.xpath('.//a:hlinkClick')[0]
    link.set('action','ppaction://hlinkshowjump?jump=nextslide')
    return shape

def add(logical,stage,image,clip=None,handbike=False):
    slide=prs.slides.add_slide(prs.slide_layouts[6])
    slide.name=f'{logical}/11 - {stage}'
    original=source.slides[logical-1]
    if original.has_notes_slide:
        slide.notes_slide.notes_text_frame.text=original.notes_slide.notes_text_frame.text
    # Explicit manual advance, without auto-advance or transition effects.
    slide._element.append(parse_xml(f'<p:transition {nsdecls("p")} advClick="1"/>'))
    if handbike:
        picture(slide,root/'ani/pptx/slide-09.png')
        panel=slide.shapes.add_shape(MSO_SHAPE.RECTANGLE,0,Inches(1.05),prs.slide_width,Inches(6.15))
        panel.fill.solid();panel.fill.fore_color.rgb=RGBColor(255,255,255)
        panel.line.fill.background()
        # Do not inherit the theme shadow on the white masking rectangle.
        panel._element.spPr.append(parse_xml(f'<a:effectLst {nsdecls("a")}/>'))
        for ref in panel._element.xpath("./p:style/a:effectRef"):
            ref.set("idx", "0")
        box=(Inches(1.245),Inches(1.05),Inches(10.844),Inches(6.1))
    else:
        box=None
    if clip:
        movie(slide,root/clip,root/image,box)
    else:
        picture(slide,root/image,box)
    manifest.append({'physical_slide':len(prs.slides),'logical_slide':logical,'stage':stage,'image':image,'movie':clip})

for number in range(1,12):
    if number in (2,4,8):
        add(number,'begin',f'ani/pptx/slide-{number:02}-initial.png')
        for step in range(1,(3 if number==8 else 4)+1):
            add(number,f'step-{step:02}',f'ani/pptx/slide-{number:02}-step-{step:02}.png',f'ani/slide-{number:02}-step-{step:02}.mp4')
        if number==2:
            add(number,'formule','ani/pptx/slide-02-step-05.png')
    elif number==9:
        for version in ('links','samen'):
            image=f'ani/handbike-{version}-start.png'
            add(number,f'{version}-tonen',image,handbike=True)
            add(number,f'{version}-afspelen',image,f'ani/handbike-{version}.mp4',handbike=True)
    else:
        add(number,'vast',f'ani/pptx/slide-{number:02}.png')
prs.save(target)
(root/'ani/pptx/steps.json').write_text(json.dumps(manifest,indent=2)+'\n')
print(f'PowerPoint ready: {len(prs.slides)} physical slides / 11 logical slides; at most one movie per slide.')
