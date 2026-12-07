"""Regression: Impress must never see several stacked movies on one slide."""
from pathlib import Path
from zipfile import ZipFile
from lxml import etree as ET
import json, posixpath
root=Path(__file__).resolve().parents[1]
steps=json.loads((root/'ani/pptx/steps.json').read_text())
ns={'p':'http://schemas.openxmlformats.org/presentationml/2006/main','a':'http://schemas.openxmlformats.org/drawingml/2006/main','r':'http://schemas.openxmlformats.org/officeDocument/2006/relationships'}
assert len(steps)==26
assert [s['logical_slide'] for s in steps]==sorted(s['logical_slide'] for s in steps)
for logical,last in [(2,4),(4,4),(8,3)]:
    sequence=[s for s in steps if s['logical_slide']==logical]
    assert sequence[0]['movie'] is None
    assert [Path(s['movie']).name for s in sequence if s['movie']]==[f'slide-{logical:02}-step-{i:02}.mp4' for i in range(1,last+1)]
assert [s['movie'] for s in steps if s['logical_slide']==9]==[None,'ani/handbike-links.mp4',None,'ani/handbike-samen.mp4']
with ZipFile(root/'presentation_pptx.pptx') as z:
    assert z.testzip() is None
    presentation=ET.fromstring(z.read('ppt/presentation.xml'))
    assert len(presentation.xpath('//p:sldId',namespaces=ns))==len(steps)
    for step in steps:
        i=step['physical_slide']
        doc=ET.fromstring(z.read(f'ppt/slides/slide{i}.xml'))
        videos=doc.xpath('//a:videoFile',namespaces=ns)
        assert len(videos)==int(step['movie'] is not None),(i,step)
        transition=doc.find('p:transition',ns)
        assert transition.get('advClick')=='1' and transition.get('advTm') is None
        assert not doc.xpath('//p:seq',namespaces=ns),i
        if videos:
            assert doc.xpath('//p:video//p:cond/@delay',namespaces=ns)==['0']
            relationships=ET.fromstring(z.read(f'ppt/slides/_rels/slide{i}.xml.rels'))
            rel=next(r for r in relationships if r.get('Id')==videos[0].get('{'+ns['r']+'}link'))
            assert rel.get('TargetMode')!='External'
            media=posixpath.normpath(posixpath.join('ppt/slides',rel.get('Target')))
            assert z.read(media)==(root/step['movie']).read_bytes(),i
            assert doc.xpath('//a:hlinkClick/@action',namespaces=ns)==['ppaction://hlinkshowjump?jump=nextslide']
print('PASS: 26 physical slides, 11 logical slides; exact clip order, single movies, manual advancement.')
