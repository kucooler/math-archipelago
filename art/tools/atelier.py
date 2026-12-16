"""Shared mesh construction and color library for the Sky Academy projects."""
import bpy, math, os
from pathlib import Path
from math import pi, sin, cos, radians, sqrt
from mathutils import Vector as V, Matrix, Euler
from contextlib import contextmanager
from collections import defaultdict

ROOT=Path(__file__).resolve().parents[2]
TAU=2*pi
palette={
 'gold':'FFB52F','lightgold':'FFE69D','brass':'B06623','white':'FFFBED','ivory':'FFE0AB',
 'stone':'F5BD8D','masonry':'D08A62','clay':'A04939','wood':'713634','bark':'502331',
 'sky':'6BEAFF','aqua':'17D7E5','teal':'009999','glass':'1177AC','blue':'2659C6',
 'navy':'14265D','royal':'303A97','midnight':'181432','violet':'7044BE','lilac':'C690FF',
 'plum':'442975','lavender':'9684FB','hot':'F53461','orange':'FF800B','sun':'FFCE25',
 'pink':'FF91B6','rose':'FA4675','shell':'FFCED3','red':'CB2939','iris':'C270FA',
 'moss':'528B3D','lime':'B2E05B','leaf':'71C441','pine':'0D8262','darkgreen':'106347',
 'rock':'856983','slate':'57486B','rust':'AE7975','sand':'FFBD55','sandlight':'FFDC94',
 'skin':'FFBA8B','blush':'F28B70','lips':'8C3840','eyes':'201124','chestnut':'774334',
 'hair':'42202B','lock':'572A2B','glaze':'7D4131','leather':'944421','honey':'C77238',
 'cocoa':'4D2833','pants':'34324F','silk':'DFB5FF','water':'29BCCF','foam':'DFFFFF'
}
materials={}
def linear(code):
    value=palette.get(code,code)
    return [((int(value[i:i+2],16)/255+.055)/1.055)**2.4 for i in (0,2,4)]+[1]
def mat(c):
    if c not in materials:
        m=bpy.data.materials.new(c.title())
        m.use_nodes=True
        bs=m.node_tree.nodes.get("Principled BSDF")
        bs.inputs['Base Color'].default_value=linear(c)
        m.diffuse_color=linear(c)
        if c in ('gold','brass','lightgold'):
            bs.inputs['Metallic'].default_value=.62
            bs.inputs['Roughness'].default_value=.26
        elif c in ('aqua','sky','water','glass','eyes','foam'):
            bs.inputs['Roughness'].default_value=.18
            if c!='eyes':
                bs.inputs['Emission Color'].default_value=linear(c)
                bs.inputs['Emission Strength'].default_value=.28
        elif c in ('glaze','lock','hair'):
            bs.inputs['Roughness'].default_value=.33
        else:
            bs.inputs['Roughness'].default_value=.58
        materials[c]=m
    return materials[c]

def collection(name):
    col=bpy.data.collections.new(name)
    bpy.context.scene.collection.children.link(col)
    return col

class Sculpt:
    def __init__(self,col):
        self.col=col
        self.matrix=Matrix.Identity(4)
        self.clear()
    def clear(self):
        self.v=[];self.f=[];self.colors=[];self.shading=[]
    @contextmanager
    def at(self,loc=(0,0,0),rot=(0,0,0),scale=1):
        old=self.matrix
        self.matrix=old@Matrix.Translation(loc)@Euler(rot).to_matrix().to_4x4()@Matrix.Scale(scale,4)
        try: yield self
        finally: self.matrix=old
    def add(self,v,f,c,smooth=False):
        start=len(self.v)
        self.v.extend(tuple(self.matrix@V(p)) for p in v)
        self.f.extend(tuple(i+start for i in face) for face in f)
        self.colors.extend([c]*len(f))
        self.shading.extend([smooth]*len(f))
    def finish(self,name,origin=(0,0,0)):
        if not self.v:return None
        m=bpy.data.meshes.new(name)
        m.from_pydata(self.v,[],self.f)
        ids={c:i for i,c in enumerate(dict.fromkeys(self.colors))}
        for c in ids:m.materials.append(mat(c))
        m.polygons.foreach_set('material_index',[ids[c] for c in self.colors])
        m.polygons.foreach_set('use_smooth',self.shading)
        m.transform(Matrix.Translation(-V(origin)))
        m.update()
        o=bpy.data.objects.new(name,m)
        self.col.objects.link(o)
        o.location=origin
        self.clear()
        return o
    def grid(self,rows,c,smooth=True,closed=True,cap=True,loop=False):
        n=len(rows[0]);k=len(rows)
        faces=[]
        for i in range(k if loop else k-1):
            for j in range(n if closed else n-1):
                a=i*n;b=((i+1)%k)*n;z=(j+1)%n
                faces.append((a+j,a+z,b+z,b+j))
        self.add([p for r in rows for p in r],faces,c,smooth)
        if cap and not loop:
            for line,reverse in ((rows[0],True),(rows[-1],False)):
                self.add(line,[tuple(reversed(range(n))) if reverse else tuple(range(n))],c)
    def lathe(self,center,profile,c,n=24,smooth=True,cap=True,phase=0):
        x,y,z=center
        rows=[]
        for row in profile:
            h,rx,*args=row
            ry=args[0] if args else rx
            xo=args[1] if len(args)>1 else 0
            yo=args[2] if len(args)>2 else 0
            rows.append([(x+xo+rx*cos(a*TAU/n+phase),y+yo+ry*sin(a*TAU/n+phase),z+h) for a in range(n)])
        self.grid(rows,c,smooth,cap=cap)
    def ball(self,p,r,c,n=16,k=None):
        if isinstance(r,(int,float)):r=(r,r,r)
        m=k or max(6,n//2)
        self.lathe(p,[(r[2]*sin(a),r[0]*cos(a),r[1]*cos(a)) for a in
                      [-pi*.4995+i*pi*.999/m for i in range(m+1)]],c,n)
    def box(self,p,size,c):
        x,y,z=p; w,d,h=(v*.5 for v in size)
        self.add([(x+i*w,y+j*d,z+k*h) for k in (-1,1) for i,j in ((-1,-1),(1,-1),(1,1),(-1,1))],
                 [(0,3,2,1),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)],c)
    def bevel(self,p,size,r,c,k=3):
        x,y,z=p;w,d,h=(v*.5 for v in size)
        r=min(r,w*.98,d*.98,h*.98)
        rows=[]
        for sign in (-1,1):
            for i in range(k+1):
                a=(i/k-(1 if sign<0 else 0))*pi*.499
                ring=[]
                for j,(s,t) in enumerate(((1,1),(-1,1),(-1,-1),(1,-1))):
                    for l in range(k+1):
                        b=(j+l/k)*pi/2
                        ring.append((x+s*(w-r)+r*cos(a)*cos(b),y+t*(d-r)+r*cos(a)*sin(b),z+sign*(h-r)+r*sin(a)))
                rows.append(ring)
        self.grid(rows,c)
    def tube(self,pts,r,c,n=8,loop=False,smooth=True):
        pts=list(map(V,pts));rows=[];u=None
        radii=r if isinstance(r,(tuple,list)) else [r]*len(pts)
        for i,p in enumerate(pts):
            t=(pts[(i+1)%len(pts) if loop else min(i+1,len(pts)-1)]-pts[i-1 if loop or i else 0]).normalized()
            if u is None:u=t.orthogonal().normalized()
            u=(u-t*u.dot(t)).normalized()
            v=t.cross(u)
            rows.append([p+(u*cos(j*TAU/n)+v*sin(j*TAU/n))*radii[i] for j in range(n)])
        self.grid(rows,c,smooth,loop=loop)
    def curve(self,pts,r,c,n=8,k=4):
        p=list(map(V,pts))
        rad=r if isinstance(r,(tuple,list)) else [r]*len(p)
        path=[];rs=[]
        for i in range(len(p)-1):
            a,b,d,e=p[max(i-1,0)],p[i],p[i+1],p[min(i+2,len(p)-1)]
            for j in range(k):
                t=j/k
                path.append(.5*(2*b+(d-a)*t+(2*a-5*b+4*d-e)*t*t+(-a+3*b-3*d+e)*t**3))
                rs.append(rad[i]*(1-t)+rad[i+1]*t)
        self.tube(path+[p[-1]],rs+[rad[-1]],c,n)
    def ring(self,p,r,w,c,vertical=False,n=32,sides=7):
        x,y,z=p
        self.tube([(x+r*cos(i*TAU/n),y if vertical else y+r*sin(i*TAU/n),z+r*sin(i*TAU/n) if vertical else z) for i in range(n)],w,c,sides,loop=True)
    def star(self,p,r,c='gold',points=4,vertical=True,phase=0):
        x,y,z=p
        shape=[]
        for j in range(points*2):
            a=phase+pi*j/points
            size=r*(1 if not j%2 else .32 if points==4 else .52)
            shape.append((x+size*cos(a),y if vertical else y+size*sin(a),z+size*sin(a) if vertical else z))
        n=len(shape)
        shape.extend([(x,y-r*.26,z) if vertical else (x,y,z+r*.012),(x,y+r*.16,z) if vertical else (x,y,z-r*.012)])
        self.add(shape,[(i,(i+1)%n,n) for i in range(n)]+[((i+1)%n,i,n+1) for i in range(n)],c)

def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    materials.clear()
    sc=bpy.context.scene
    sc.render.engine='CYCLES'
    sc.cycles.samples=int(os.getenv('SAMPLES','7'))
    sc.cycles.use_denoising=True
    sc.cycles.max_bounces=4
    sc.render.resolution_percentage=100
    sc.render.image_settings.file_format='PNG'
    sc.view_settings.view_transform='AgX'
    sc.view_settings.look='AgX - Medium High Contrast'
    sc.render.fps=24
    sc.world=bpy.data.worlds.new('Daylight')
    sc.world.use_nodes=True
    bg=sc.world.node_tree.nodes.get('Background')
    bg.inputs[0].default_value=(.58,.71,1,1)
    bg.inputs[1].default_value=.72
    return sc
def camera(col,name,loc,target,width):
    data=bpy.data.cameras.new(name)
    data.type='ORTHO';data.ortho_scale=width;data.clip_end=600
    cam=bpy.data.objects.new(name,data)
    col.objects.link(cam);cam.location=loc
    cam.rotation_euler=(V(target)-V(loc)).to_track_quat('-Z','Y').to_euler()
    bpy.context.scene.camera=cam
    return cam
def light(col,loc,power,size,color=(1,.84,.66),sun=False):
    data=bpy.data.lights.new('Sunlight' if sun else 'Softbox','SUN' if sun else 'AREA')
    if sun:data.angle=size
    else:data.shape='DISK';data.size=size
    data.color=color;data.energy=power
    lamp=bpy.data.objects.new(data.name,data)
    col.objects.link(lamp);lamp.location=loc
    lamp.rotation_euler=(-V(loc)).to_track_quat('-Z','Y').to_euler()
def save(name):
    sc=bpy.context.scene
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type=='VIEW_3D':
                sp=area.spaces.active
                sp.overlay.show_overlays=False
                sp.shading.color_type='MATERIAL'
                sp.shading.show_cavity=True
                sp.shading.cavity_type='BOTH'
                sp.region_3d.view_perspective='CAMERA'
                sp.region_3d.view_camera_zoom=12
                sp.region_3d.view_location=V(sc.camera.location)+(sc.camera.rotation_euler.to_matrix()@V((0,0,-sc.camera.location.length)))
                sp.region_3d.view_distance=sc.camera.data.ortho_scale
    bpy.context.preferences.filepaths.save_version=0
    bpy.ops.wm.save_as_mainfile(filepath=str(ROOT/'art/blender'/f'{name}.blend'),compress=True)
def render(name,cam,width,height):
    sc=bpy.context.scene
    sc.camera=cam
    sc.render.resolution_x=width;sc.render.resolution_y=height
    sc.render.filepath=str(ROOT/'art/previews'/f'{name}.png')
    bpy.ops.render.render(write_still=True)
