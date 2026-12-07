"""Generate a local elevation grid from a georeferenced raster. Default: Copernicus GLO-30."""
import argparse,json,math,datetime
from pathlib import Path
import numpy as np
import rasterio
from rasterio.warp import reproject,Resampling
from rasterio.transform import from_origin
from pyproj import CRS
p=argparse.ArgumentParser()
p.add_argument('--raster',required=True)
p.add_argument('--source',required=True)
p.add_argument('--step',type=float,default=30)
a=p.parse_args()
if not 5<=a.step<=100:raise ValueError('Invalid spacing')
lat,lon=-23.5423,-46.4156
sx=111320*math.cos(math.radians(lat));sy=111132
rel=next(e for e in json.loads(Path('public/maps/boundary-osm.json').read_text())['elements'] if e['id']==3049443)
pts=[((q['lon']-lon)*sx,(lat-q['lat'])*sy) for m in rel['members'] if m['role']=='outer' for q in m.get('geometry',[])]
step=a.step
x0=math.floor((min(x for x,y in pts)-120)/step)*step
y0=math.floor((min(y for x,y in pts)-120)/step)*step
w=math.ceil((max(x for x,y in pts)+120-x0)/step)+1
h=math.ceil((max(y for x,y in pts)+120-y0)/step)+1
dest=np.full((h,w),np.nan,dtype=np.float32)
transform=from_origin(lon+(x0-step/2)/sx,lat-(y0-step/2)/sy,step/sx,step/sy)
with rasterio.open(a.raster) as r:
    if r.crs is None:raise ValueError('Missing raster CRS')
    reproject(source=rasterio.band(r,1),destination=dest,src_transform=r.transform,src_crs=r.crs,src_nodata=r.nodata,dst_transform=transform,dst_crs='EPSG:4326',dst_nodata=np.nan,resampling=Resampling.bilinear)
valid=np.isfinite(dest)&(dest>0)&(dest<3000)
if valid.mean()<.99:raise ValueError('Incomplete coverage: '+str(valid.mean()))
if np.ptp(dest[valid])<5:raise ValueError('Unexpected flat raster')
data={'schema':1,'source':a.source,'kind':'DSM' if 'Copernicus' in a.source else 'MDT','importedAt':datetime.datetime.now(datetime.timezone.utc).isoformat(),'x0':x0,'y0':y0,'step':step,'width':w,'height':h,'min':float(dest[valid].min()),'max':float(dest[valid].max()),'values':[round(float(v),1) if ok else None for v,ok in zip(dest.flat,valid.flat)]}
Path('public/maps/elevation.json').write_text(json.dumps(data,separators=(',',':')),encoding='utf8')
print(a.source,w,h,data['min'],data['max'])
