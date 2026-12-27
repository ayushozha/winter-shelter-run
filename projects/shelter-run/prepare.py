"""Re-create the map from public domain city records. Newer snapshots can change the plan."""
import json, argparse
from pathlib import Path
from urllib.request import urlopen
from urllib.parse import urlencode
from collections import Counter
parser=argparse.ArgumentParser()
parser.add_argument('--cache',type=Path)
params=parser.parse_args()
out=Path(__file__).resolve().parent/'data'
out.mkdir(exist_ok=True)
def read(id,filename,**params_):
    if params.cache:
        return json.loads((params.cache/filename).read_text(encoding='utf8'))
    url='https://data.sf.gov/resource/'+id+'.json?'+urlencode({'$'+k:v for k,v in params_.items()})
    return json.load(urlopen(url,timeout=90))
def save(file,data):
    (out/file).write_text(json.dumps(data,ensure_ascii=False,separators=(',',':'))+'\n',encoding='utf8')
m=read('i28k-bkz6','muni.json',limit=10000,order='objectid')
r=read('3psu-pn9h','sfstreets.json',limit=50000,select='cnn,streetname,active,line,classcode,layer,data_as_of',order='cnn')
assert len(m)<10000 and len(r)<50000 and len(set(x['stopid'] for x in m))==len(m)
counts=Counter(s.get('shelter','unknown') for s in m)
assert set(counts).issubset({'unknown','1','0'})
stops=[]
for s in m:
    lat,lon=float(s['latitude']),float(s['longitude'])
    assert 36<lat<39 and -124<lon<-121
    if s.get('shelter') is not None:continue
    label=' & '.join(t for t in [s.get('onstreet'),s.get('atstreet')] if t) or s['stopname'].upper()
    stops.append([s['stopid'],label,int(s.get('supervisor_district',0)),lon,lat,s.get('orientation','')])
streets=[]
for s in r:
    if not s.get('active') or not s.get('line'):continue
    pts=s['line']['coordinates']
    streets.append([s.get('streetname',''),s.get('classcode',''),*[round((n-base)*100000) for p in pts for n,base in zip(p,[-122.44,37.76])]])
save('streets.json',streets)
save('stops.json',dict(date=m[0]['data_as_of'][:10],roads=r[0]['data_as_of'][:10],counts=counts,stops=stops))
print(len(stops),counts,len(streets))
