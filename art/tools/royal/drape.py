"""Secondary hair motion. Skeleton in metres, with +Y behind the character."""
from math import sin
from stride import smooth

def dress_skeleton(bones,girl,z0):
    for s,end in ((1,'.L'),(-1,'.R')):
        bones['Sweep'+end]=((s*.074,-.063,z0+.107),(s*.131,-.122,z0+.01),'Head')
    bones['Nape']=((0,.061,z0+.092),(0,.124,z0-.065),'Head')
    if girl:
        guide=[(.036,.093,.138),(.172,.152,.115),(.309,.213,-.017),(.435,.244,-.085),(.515,.312,-.21)]
        chain=['Ponytail','Plume1','Plume2','Plume3']
        for i,key in enumerate(chain):
            def world(p):return (p[0],p[1],p[2]+z0)
            bones[key]=(world(guide[i]),world(guide[i+1]),'Head' if i==0 else chain[i-1])

def comb(obj,label,z0):
    mesh=obj.data
    if label not in ('Head','Ponytail') or mesh.color_attributes.get('Filaments') is None:return
    root=obj.vertex_groups[label]
    if label=='Ponytail':
        chain=[root]+[obj.vertex_groups.new(name='Plume'+str(i)) for i in range(1,4)]
        for v in mesh.vertices:
            x,y,z=v.co
            q=min(3,max(0,(x*.84+y*.35+.28*max(0,z0-z)-.117)/.135))
            i=min(2,int(q));f=smooth(q-i)
            if i:root.remove([v.index])
            chain[i].add([v.index],1-f,'REPLACE')
            if f>.0001:chain[i+1].add([v.index],f,'REPLACE')
    else:
        ends=[obj.vertex_groups.new(name=k) for k in ('Sweep.R','Sweep.L','Nape')]
        speed=[0.]*len(mesh.vertices)
        for loop,uv in zip(mesh.loops,mesh.uv_layers.active.data):
            speed[loop.vertex_index]=uv.uv.y
        for v in mesh.vertices:
            x,y,z=v.co
            # Keep the scalp and the base of the crown fixed.
            reach=smooth((speed[v.index]-.31)/.64)
            weight=reach*smooth(((x*x+y*y)**.5-.081)/.058)
            if weight<.0001:continue
            back=smooth((y+.016)/.085)
            left=smooth(.5+x/.08)
            root.add([v.index],1-weight,'REPLACE')
            for group,f in zip(ends,((1-left)*(1-back),left*(1-back),back)):
                if f>.0001:group.add([v.index],weight*f,'REPLACE')

def flutter(label,p,girl):
    # Loops baked for the Blender action editor. The game also reacts
    # to changes of speed and heading between authored actions.
    stride=label in ('Walk','Run')
    power={'Walk':.48,'Run':1}.get(label,.09)
    phase=2*p if stride else p
    out={}
    for s,end in ((1,'.L'),(-1,'.R')):
        out['Sweep'+end]=(.075*power*sin(phase+.4*s),.012*s*sin(p),.025*power*sin(p+s))
    out['Nape']=(.107*power*sin(phase-.2),0,.02*sin(p))
    if girl:
        for i in range(1,4):
            wave=phase-.89*i
            out['Plume'+str(i)]=(.033*power*sin(wave),.106*power*sin(wave-.77),.052*power*sin(p-.78*i))
    return out
