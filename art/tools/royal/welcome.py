"""Local bone rotations for the two dawn poses, in Blender space."""
from mathutils import Vector, Euler, Quaternion, Matrix
from math import sin,cos,sqrt

def greeting(angles,bones,girl,p):
    # Solve rotations in the space of the already-posed parent. Retaining
    # the forearm twist lets the palm turn up under the floating seal.
    def quat(v):return Euler(v).to_quaternion()
    def axis(name):return (Vector(bones[name][1])-Vector(bones[name][0])).normalized()
    def aim(key,direction,parent):
        q=axis(key).rotation_difference(parent.inverted()@Vector(direction))
        angles[key]=q
        return parent@q
    def palm(key,direction,normal,parent):
        a=axis(key)
        forward=Vector(direction).normalized()
        def basis(z,n):
            x=Vector(n).cross(z).normalized()
            return Matrix((x,z.cross(x),z)).transposed()
        to=basis(forward,normal)
        rest=basis(a,(-1 if key.endswith('.L') else 1,-.25,0))
        angles[key]=parent.inverted()@(to@rest.transposed()).to_quaternion()
    wave=sin(p)
    angles['Hips']=(.0,-.028*wave if girl else .015*wave,0)
    angles['Spine']=(.019*wave,-.053 if girl else .057,-.067 if girl else .064)
    angles['Head']=((-.026 if girl else -.063)+.022*sin(p+.45),(-.154 if girl else .10)+.023*sin(2*p),(-.237 if girl else .207)+.058*sin(p-.71))
    if girl:angles['Ponytail']=(.085*sin(2*p),.16+.074*sin(p+.35),.079*cos(p))
    spine=quat(angles['Hips'])@quat(angles['Spine'])
    for s,end in [(-1,'.R'),(1,'.L')]:
        if girl and s<0:
            arm=(-.63,-.17,-.93)
            elbow=(.091,-.98,-.228+.06*wave)
            fingers=(.46,-.28,.87)
            inner=(1,.11,.03)
        elif girl:
            arm=(.55,.23,-.87)
            elbow=(.87,-.058,-.49+.08*wave)
            fingers=(.85,-.36,-.37)
            inner=(-.075,-.25,-1)
        elif s>0:
            arm=(.54,.0,-.87)
            elbow=(.52,-.69,.54+.07*wave)
            fingers=(.95,-.26,.33+.09*wave)
            inner=(.0,-.1,1)
        else:
            arm=(-.87,.06,-.74)
            elbow=(.57,-.64,-.70)
            fingers=(.82,-.48,-.15)
            inner=(.48,.78,.21)
        a=aim('Arm'+end,arm,spine)
        d=aim('Elbow'+end,elbow,a)
        palm('Hand'+end,fingers,inner,d)
        for j,key in enumerate(('Index','Middle','Ring','Little','Thumb')):
            grip=girl and s<0 or not girl and s<0
            curl=(.67 if grip else .11)+j*.034+.024*cos(p+j)
            if key=='Thumb':curl*=.34
            angles[key+end]=(.03*sin(2*p+s),s*curl,.008*j)
            angles[key+'Tip'+end]=(0,s*curl*.88,0)
        # Splayed planted stance, with boots turned slightly out.
        spread=(.054 if girl else .198) + .012*wave
        angles['Thigh'+end]=(.072*s if girl else .097*s,-s*spread,.16*s)
        angles['Shin'+end]=(.035,0,0)
        angles['Foot'+end]=(-.035-(.072 if girl else .097)*s,s*spread,.25*s)
        for kind in ('Front','Train'):
            key=kind+end
            x,y,z=angles[key]
            angles[key]=(x-.056 if kind=='Front' else x+.09,-s*(.098 if girl else .141),z+.074*wave)
    return Vector((0,0,-.001 if girl else -.014))
