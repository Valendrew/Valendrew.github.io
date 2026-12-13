from csv import DictReader
from statistics import median
from pathlib import Path
rows=list(DictReader(Path(__file__).with_name('results.csv').open()))
assert len({(r['stacks'],r['seed'],r['tilt_deg']) for r in rows})==len(rows)==780
for angle in ['0','25','-25',None]:
 a=[r for r in rows if angle==None or r['tilt_deg']==angle]
 b=[r for r in a if r['decision']=='accept']
 print(angle,len(a),'accepted',len(b),'above 5mm (before,after)',*[sum(float(r['lower_error_mm'])>5 for r in items) for items in (a,b)],'max accepted mm',max(float(r['lower_error_mm']) for r in b))
 for n in [0,7,10,11,12]:
  rr=[r for r in a if int(r['stacks'])==n]
  print(n,*(round(median(float(r[c]) for r in rr),3) for c in ('error_mm','lower_error_mm')),sum(r['decision']=='accept' for r in rr))
