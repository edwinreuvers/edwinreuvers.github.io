"""Build native PowerPoint click effects, including explicit media play commands.
Media-node structure: python-pptx dev/analysis/shp-movie.html.
Each outer parallel group waits for the next main-sequence click.
"""
from pptx.oxml import parse_xml
from pptx.oxml.ns import nsdecls

class ClickSequence:
    def __init__(self):
        self.counter=2
        self.groups=[]
        self.media=[]
    def uid(self):
        self.counter+=1
        return self.counter
    def target(self,shape):
        return f'<p:tgtEl><p:spTgt spid="{shape.shape_id}"/></p:tgtEl>'
    def behavior(self,shape,attributes=''):
        return f'<p:cBhvr><p:cTn id="{self.uid()}" dur="1" fill="hold"/>{self.target(shape)}{attributes}</p:cBhvr>'
    def visibility(self,shape,visible):
        attrs='<p:attrNameLst><p:attrName>style.visibility</p:attrName></p:attrNameLst>'
        value='visible' if visible else 'hidden'
        return ('entr' if visible else 'exit',1,f'<p:set>{self.behavior(shape,attrs)}<p:to><p:strVal val="{value}"/></p:to></p:set>')
    def command(self,shape,command):
        return ('mediacall',1 if command.startswith('play') else 3,f'<p:cmd type="call" cmd="{command}">{self.behavior(shape)}</p:cmd>')
    def register_movie(self,shape):
        # Generic mouse clicks must advance the sequence, not toggle this movie.
        for link in shape._element.xpath('.//a:hlinkClick'):
            link.getparent().remove(link)
        self.media.append(f'<p:video><p:cMediaNode vol="80000"><p:cTn id="{self.uid()}" fill="hold" display="0"><p:stCondLst><p:cond delay="indefinite"/></p:stCondLst></p:cTn>{self.target(shape)}</p:cMediaNode></p:video>')
    def click(self,*actions):
        effects=[]
        for i,(kind,preset,body) in enumerate(actions):
            node='clickEffect' if i==0 else 'withEffect'
            effects.append(f'<p:par><p:cTn id="{self.uid()}" presetID="{preset}" presetClass="{kind}" presetSubtype="0" fill="hold" nodeType="{node}"><p:stCondLst><p:cond delay="0"/></p:stCondLst><p:childTnLst>{body}</p:childTnLst></p:cTn></p:par>')
        inner=f'<p:par><p:cTn id="{self.uid()}" fill="hold"><p:stCondLst><p:cond delay="0"/></p:stCondLst><p:childTnLst>{"".join(effects)}</p:childTnLst></p:cTn></p:par>'
        self.groups.append(f'<p:par><p:cTn id="{self.uid()}" fill="hold"><p:stCondLst><p:cond delay="indefinite"/></p:stCondLst><p:childTnLst>{inner}</p:childTnLst></p:cTn></p:par>')
    def apply(self,slide):
        for el in slide._element.xpath('./p:timing'):
            slide._element.remove(el)
        conditions=''.join(f'<p:{name}CondLst><p:cond evt="{event}" delay="0"><p:tgtEl><p:sldTgt/></p:tgtEl></p:cond></p:{name}CondLst>' for name,event in [('prev','onPrev'),('next','onNext')])
        sequence=f'<p:seq concurrent="1" nextAc="seek"><p:cTn id="2" dur="indefinite" nodeType="mainSeq"><p:childTnLst>{"".join(self.groups)}</p:childTnLst></p:cTn>{conditions}</p:seq>'
        xml=f'<p:timing {nsdecls("p")}><p:tnLst><p:par><p:cTn id="1" dur="indefinite" restart="never" nodeType="tmRoot"><p:childTnLst>{sequence}{"".join(self.media)}</p:childTnLst></p:cTn></p:par></p:tnLst></p:timing>'
        slide._element.append(parse_xml(xml))
