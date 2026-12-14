import json
def load(n):
    t=json.load(open(n+'.json'));sc=t['transform']['scale'];tr=t['transform']['translate']
    arcs=[]
    for a in t['arcs']:
        x=y=0;p=[]
        for dx,dy in a:
            x+=dx;y+=dy;p.append((x*sc[0]+tr[0],y*sc[1]+tr[1]))
        arcs.append(p)
    return t,arcs
def enc(pts):
    q=[(round(x*10),round(y*10)) for x,y in pts]
    d=[q[0]]
    for p in q[1:]:
        if p!=d[-1]:d.append(p)
    if len(d)<3:return None
    out=[];px=py=0
    for x,y in d:
        out+=[x-px,y-py];px,py=x,y
    return out
def geoms(t,name):
    o=t['objects'][name];return o.get('geometries',[o])
def rings(g):
    polys=[g['arcs']] if g['type']=='Polygon' else g['arcs']
    return [r for poly in polys for r in poly]
def ringpts(r,arcs):
    out=[]
    for i in r:
        a=arcs[i] if i>=0 else arcs[~i][::-1]
        out+=a if not out else a[1:]
    return out
t,arcs=load('land-50m')
land=[e for g in geoms(t,'land') for r in rings(g) for e in [enc(ringpts(r,arcs))] if e]
t2,arcs2=load('countries-50m')
cnt={}
for g in geoms(t2,'countries'):
    for r in rings(g):
        for i in r:
            k=i if i>=0 else ~i
            cnt[k]=cnt.get(k,0)+1
bord=[e for k,c in cnt.items() if c>=2 for e in [enc(arcs2[k])] if e]
s=json.dumps({'land':land,'bord':bord},separators=(',',':'))
open('/home/claude/geo.json','w').write(s)
print(len(land),len(bord),len(s))
