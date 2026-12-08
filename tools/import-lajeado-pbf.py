"""Import OSM offline from a geographically clipped PBF, preserving node IDs and tags."""
import json,sys
from pathlib import Path
import osmium
from shapely.geometry import Polygon,LineString,Point
root=Path('public/maps')
old=json.loads((root/'boundary-osm.json').read_text())
gua=next(e for e in old.get('districts',old['elements']) if e['id']==3049443)
class Boundary(osmium.SimpleHandler):
    def __init__(self): super().__init__(); self.members=None; self.tags=None; self.ways={}
    def relation(self,r):
        if r.id==3049504:
            self.tags=dict(r.tags)
            self.members=[m.ref for m in r.members if m.type=='w' and m.role=='outer']
    def way(self,w):
        if all(n.location.valid() for n in w.nodes):
            self.ways[w.id]=[{'lat':n.lat,'lon':n.lon} for n in w.nodes]
b=Boundary();b.apply_file(sys.argv[1],locations=True,idx='flex_mem')
assert b.members and b.tags['name']=='Lajeado', 'Lajeado relation missing'
laj={'type':'relation','id':3049504,'tags':b.tags,'members':[{'type':'way','role':'outer','ref':i,'geometry':b.ways[i]} for i in b.members]}
def ring(members):
    parts=[[(p['lon'],p['lat']) for p in m['geometry']] for m in members if m['role']=='outer']
    out=parts.pop(0)
    while parts:
        for i,p in enumerate(parts):
            if out[-1]==p[0] or out[-1]==p[-1]:
                if out[-1]==p[-1]:p.reverse()
                out.extend(p[1:]);parts.pop(i);break
        else:raise ValueError('Disconnected boundary')
    assert out[0]==out[-1]
    return out
poly=Polygon(ring(laj['members'])).union(Polygon(ring(gua['members'])))
assert poly.is_valid and poly.area>0
outer=[m for m in gua['members'] if m['role']=='outer']
shared={m['ref'] for m in outer}&set(b.members)
assert 228284873 in shared,'Shared boundary changed'
merged={**gua,'tags':{**gua['tags'],'name':'Guaianases e Lajeado'},'members':[m for m in outer+laj['members'] if m['ref'] not in shared]}
assert Polygon(ring(merged['members'])).is_valid
class Map(osmium.SimpleHandler):
    def __init__(self):super().__init__();self.items={}
    def node(self,n):
        t=dict(n.tags)
        if not n.location.valid() or not (t.get('highway') in ('crossing','traffic_signals') or any(k in t for k in ('amenity','shop','railway','public_transport','healthcare','craft','office','tourism','leisure'))):return
        if poly.covers(Point(n.lon,n.lat)):self.items[('node',n.id)]={'type':'node','id':n.id,'lat':n.lat,'lon':n.lon,'tags':t}
    def area(self,a):
        if a.from_way():return
        t=dict(a.tags)
        if not any(k in t for k in ('amenity','shop','healthcare','craft','office','tourism','leisure','public_transport')):return
        try:
            from shapely import wkb
            geom=wkb.loads(osmium.geom.WKBFactory().create_multipolygon(a),hex=True)
            p=geom.representative_point()
            if poly.covers(p):self.items[('relation',a.orig_id())]={'type':'relation','id':a.orig_id(),'center':{'lon':p.x,'lat':p.y},'tags':t}
        except (RuntimeError,ValueError):pass
    def way(self,w):
        t=dict(w.tags)
        if not any(k in t for k in ('highway','building','railway','leisure','landuse','natural','waterway','amenity','shop','public_transport','healthcare','craft','office','tourism')):return
        if len(w.nodes)<2 or not all(n.location.valid() for n in w.nodes):return
        coords=[(n.lon,n.lat) for n in w.nodes]
        if not poly.intersects(LineString(coords)):return
        self.items[('way',w.id)]={'type':'way','id':w.id,'nodes':[n.ref for n in w.nodes],'geometry':[{'lon':x,'lat':y} for x,y in coords],'tags':t}
m=Map();m.apply_file(sys.argv[1],locations=True,idx='flex_mem')
roads=sum(e['type']=='way' and 'highway' in e['tags'] for e in m.items.values())
buildings=sum(e['type']=='way' and 'building' in e['tags'] for e in m.items.values())
assert roads>100 and buildings>1000,(roads,buildings)
existing=json.loads((root/'guaianases.json').read_text())
items={(e['type'],e['id']):e for e in existing['elements']}
items.update(m.items)
coverage=['Guaianases','Lajeado']
data={**existing,'elements':list(items.values()),'coverage':coverage}
boundary={**old,'elements':[merged],'districts':[gua,laj],'coverage':coverage}
for name,obj in [('guaianases.json',data),('boundary-osm.json',boundary)]:
    (root/name).write_text(json.dumps(obj,ensure_ascii=False,separators=(',',':')))
print('Cobertura combinada:',roads,'ways,',buildings,'buildings;',len(items),'total elements')
