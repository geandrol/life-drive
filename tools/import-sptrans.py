"""Extract SPTrans GTFS bus shapes and stops for the existing district polygon."""
import csv,io,json,zipfile,sys,math,hashlib,datetime
from collections import defaultdict
from pathlib import Path
src=Path(sys.argv[1])
z=zipfile.ZipFile(src)
def rows(name):
    with z.open(next(n for n in z.namelist() if n.rsplit('/',1)[-1]==name)) as f:
        yield from csv.DictReader(io.TextIOWrapper(f,encoding='utf-8-sig',newline=''))
rel=json.loads(Path('public/maps/boundary-osm.json').read_text())['elements'][0]
parts=[[ (p['lon'],p['lat']) for p in m['geometry']] for m in rel['members'] if m['role']=='outer' and m.get('geometry')]
ring=parts.pop(0)
while parts:
    for i,p in enumerate(parts):
        if p[0]==ring[-1] or p[-1]==ring[-1]:
            if p[-1]==ring[-1]: p.reverse()
            ring.extend(p[1:]);parts.pop(i);break
    else: raise ValueError('Disconnected boundary')
assert ring[0]==ring[-1]
xmin=min(p[0] for p in ring);xmax=max(p[0] for p in ring);ymin=min(p[1] for p in ring);ymax=max(p[1] for p in ring)
def inside(p):
    x,y=p
    if not xmin<=x<=xmax or not ymin<=y<=ymax:return False
    result=False
    for (a,b),(c,d) in zip(ring,ring[1:]):
        if (b>y)!=(d>y) and x<(c-a)*(y-b)/(d-b)+a:result=not result
    return result
routes={r['route_id']:r for r in rows('routes.txt') if r['route_type']=='3'}
trips={}
for t in rows('trips.txt'):
    if t['route_id'] in routes and t.get('shape_id'):
        key=(t['route_id'],t['shape_id'],t.get('direction_id',''),t.get('trip_headsign',''))
        trips.setdefault(key,t)
shapeids={t['shape_id'] for t in trips.values()}
shapes=defaultdict(list)
for s in rows('shapes.txt'):
    if s['shape_id'] in shapeids:shapes[s['shape_id']].append((int(s['shape_pt_sequence']),float(s['shape_pt_lon']),float(s['shape_pt_lat'])))
stops={}
for s in rows('stops.txt'):
    if s.get('location_type','') not in ('','0'):continue
    p=(float(s['stop_lon']),float(s['stop_lat']))
    if inside(p):stops[s['stop_id']]={'id':s['stop_id'],'name':s['stop_name'],'p':p}
# Keep contiguous in-district portions; interpolate intersections at the boundary.
def clip(a,b):
    dx=b[0]-a[0];dy=b[1]-a[1];ts=[0.,1.]
    if max(a[0],b[0])<xmin or min(a[0],b[0])>xmax or max(a[1],b[1])<ymin or min(a[1],b[1])>ymax:return []
    for p,q in zip(ring,ring[1:]):
        ex=q[0]-p[0];ey=q[1]-p[1];den=dx*ey-dy*ex
        if abs(den)<1e-15:continue
        ax=p[0]-a[0];ay=p[1]-a[1];t=(ax*ey-ay*ex)/den;u=(ax*dy-ay*dx)/den
        if 0<t<1 and 0<=u<=1:ts.append(t)
    ts=sorted(set(ts))
    point=lambda t:(a[0]+dx*t,a[1]+dy*t)
    return [(point(t),point(u)) for t,u in zip(ts,ts[1:]) if inside(point((t+u)/2))]
def portions(shape):
    pts=[(x,y) for _,x,y in sorted(shape)];out=[]
    for a,b in zip(pts,pts[1:]):
        for p,q in clip(a,b):
            if out and math.dist(out[-1][-1],p)<1e-8:out[-1].append(q)
            else:out.append([p,q])
    return [p for p in out if sum(math.dist(a,b) for a,b in zip(p,p[1:]))>.00035]
cache={};selected=[]
for key,t in trips.items():
    sid=t['shape_id']
    if sid not in cache:cache[sid]=portions(shapes[sid])
    if cache[sid]:selected.append(t)
wanted={t['trip_id'] for t in selected};seq=defaultdict(list)
for s in rows('stop_times.txt'):
    if s['trip_id'] in wanted and s['stop_id'] in stops:seq[s['trip_id']].append((int(s['stop_sequence']),s['stop_id']))
out=[];used=set()
for t in selected:
    r=routes[t['route_id']];ids=[i for _,i in sorted(seq[t['trip_id']])]
    used.update(ids)
    for i,p in enumerate(cache[t['shape_id']]):
        out.append({'id':t['trip_id']+':'+str(i),'line':r.get('route_short_name') or t['route_id'],'destination':t.get('trip_headsign') or r.get('route_long_name',''),'direction':t.get('direction_id',''),'routeColor':r.get('route_color',''),'agencyId':r.get('agency_id',''),'p':[[round(x,7),round(y,7)] for x,y in p],'stops':ids})
if not out or not used:raise ValueError('No bus routes or stops within district')
data={'source':'SPTrans GTFS','producer':'https://www.sptrans.com.br/desenvolvedores','importedAt':datetime.datetime.now(datetime.timezone.utc).isoformat(),'sha256':hashlib.file_digest(src.open('rb'),'sha256').hexdigest(),'routes':out,'stops':[stops[i] for i in sorted(used)]}
Path('public/maps/sptrans.json').write_text(json.dumps(data,ensure_ascii=False,separators=(',',':')),encoding='utf-8')
print('Lines:',len({r['line'] for r in out}),'portions:',len(out),'stops:',len(used))
