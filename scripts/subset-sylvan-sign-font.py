"""Rebuild the licensed static AIR Gurmukhi signage subset from the pinned source.

Usage: python scripts/subset-sylvan-sign-font.py /path/to/NotoSansGurmukhi.ttf
Source: Google Fonts tree 8b0a1d0f5983c89bc2b93f1b5fb55f9e252744b5
Full OFL notice: public/licenses/noto-gurmukhi-ofl.txt
"""
import hashlib
from pathlib import Path
import sys
from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont

source=Path(sys.argv[1])
assert hashlib.sha256(source.read_bytes()).hexdigest()=='1e6f728fa620e566f842d81e220265813faa12771214765d289c98e035adc5f2', 'unexpected input font'
font=instantiateVariableFont(TTFont(source),{'wdth':100,'wght':600},inplace=False)
opts=subset.Options()
opts.layout_features=['*'];opts.name_IDs=['*'];opts.name_legacy=True;opts.name_languages=['*']
sub=subset.Subsetter(options=opts)
sub.populate(unicodes=set(range(0x0A00,0x0A80))|{0x20,0x25CC,0x200C,0x200D});sub.subset(font)
mapping={1:'AIR Gurmukhi Signage',2:'Semibold',4:'AIR Gurmukhi Signage Semibold',6:'AIRGurmukhiSignage-Semibold',16:'AIR Gurmukhi Signage',17:'Semibold'}
for rec in font['name'].names:
    if rec.nameID in mapping:
        rec.string=mapping[rec.nameID].encode(rec.getEncoding(),errors='replace')
out=Path(__file__).resolve().parents[1]/'assets/drone/regional-signs/air-gurmukhi.ttf'
font.save(out)
print(out.name,out.stat().st_size,'bytes')
