"""Bake ground-relative heel/toe paths into an unconstrained glTF armature.

Blender space: +Z up, -Y forward. Each cycle starts with the left heel.
One stride is two steps. Keep the lengths in sync with stage.js.
"""
from math import cos, sin, sqrt, pi
from mathutils import Vector, Euler

SIDES = ((1,'.L'),(-1,'.R'))


def smooth(t):
    t=max(0.,min(1.,t))
    return t*t*(3-2*t)


def hermite(t, *keys):
    # (phase, value, tangent per cycle)
    for (a,x,v),(b,y,w) in zip(keys,keys[1:]):
        if t<=b:
            u=(t-a)/(b-a)
            return x+(y-x)*smooth(u)+u*(1-u)*(b-a)*((1-u)*v-u*w)
    return keys[-1][1]


def footprint(t,run,girl):
    length=(2.19 if girl else 1.94) if run else (1.16 if girl else 1.02)
    plant=.31 if run else .56
    lead=length*(.108 if run else .237)
    roll=.99 if run else .68
    pitch=-.102 if run else -.226
    # Roll the boot around the edge of its tread instead of its ankle.
    # At toe off the ankle moves forward and up while the toe stays fixed.
    def pivot(a):
        edge=-.146 if a>=0 else .055
        return edge*(1-cos(a))-.086*sin(a), .002+.086*cos(a)-edge*sin(a)
    if t<=plant:
        angle=pitch*(1-smooth(t/.084))+roll*smooth((t-(.143 if run else .39))/(.167 if run else .17))
        dy,z=pivot(angle)
        return length*t-lead+dy,z,angle
    heel,h=pivot(pitch)
    toe,k=pivot(roll)
    leave=length*plant-lead+toe
    arrive=heel-lead
    factor=1.14 if girl else 1
    if run:
        y=hermite(t,(plant,leave,length),(.436,.381*factor,0),(.635,.136*factor,-2.93),
                  (.895,arrive-.057,0),(1,arrive,length))
        z=hermite(t,(plant,k,0),(.488,.309*factor,0),(.711,.223*factor,-.404),(.898,h+.061,-.64),(1,h,0))
        angle=hermite(t,(plant,roll,0),(.456,1.19,0),(.68,.52,-3.5),(.92,-.16,0),(1,pitch,0))
    else:
        y=hermite(t,(plant,leave,length),(.611,leave+.028,0),(.79,-.013,-2.14),
                  (.935,arrive-.03,0),(1,arrive,length))
        z=hermite(t,(plant,k,0),(.632,.194,0),(.817,.128,-.255),(.941,h+.018,-.36),(1,h,0))
        angle=hermite(t,(plant,roll,0),(.62,.724,0),(.805,.07,-3.7),(.949,-.24,0),(1,pitch,0))
    return y,z,angle


def gait(phase,run,girl,bones):
    p=phase*2*pi
    beat=cos(p-.22)
    # Counter-rotate shoulders and pelvis. The pelvis shifts toward the foot
    # bearing weight; the gaze stays much more stable than the chest.
    sway=sin(p+.14)
    lean=.281 if run else .068
    twist=(-.168 if run else -.119)*beat
    tilt=(.048 if run else .055)*sway
    pelvis=Euler((0,tilt,twist)).to_quaternion()
    out={'Hips':pelvis,
         'Spine':(lean+.026*cos(2*p-1.1),-tilt*1.46,-twist*1.94),
         'Head':(-lean*.83+.022*sin(2*p-1.38),.022*sway,twist*.74),
         'Ponytail':((.085 if run else .05)*sin(2*p-2.7)+(.239 if run else .093),.049*cos(p),.082*sin(p-.4))}
    # Double support in the walk; a short aerial phase in the run.
    if run:
        dz=-.033-.053*cos(2*p-1.36)
        lateral=.018*sin(p+.42)
    else:
        dz=-.034-.022*cos(2*p-.46)
        lateral=.032*sin(p-.075)
    center=Vector(bones['Hips'][0])
    legs=[]
    for side,end in SIDES:
        t=(phase+(0 if side==1 else .5))%1
        y,z,angle=footprint(t,run,girl)
        start=Vector(bones['Thigh'+end][0])
        knee=Vector(bones['Shin'+end][0])
        ankle=Vector(bones['Foot'+end][0])
        upper,lower=knee-start,ankle-knee
        hip=center+pelvis@(start-center)+Vector((lateral,0,0))
        foot=Vector((ankle.x,y,z))
        target=foot-hip
        reach=upper.length+lower.length-.0018
        dz=min(dz,target.z+sqrt(max(.001,reach*reach-target.x**2-target.y**2)))
        legs.append((end,side,upper,lower,hip,foot,angle))
    for end,side,upper,lower,hip,foot,angle in legs:
        # Solve the two links against a forward pole. Use the same direction
        # for both rest-to-pose transforms to avoid ankle roll on uneven poses.
        v=foot-hip-Vector((0,0,dz))
        unit=v.normalized()
        pole=Vector((.065*side,-1,0))
        pole=(pole-unit*pole.dot(unit)).normalized()
        a=(upper.length_squared-lower.length_squared+v.length_squared)/(2*v.length)
        k=unit*a+pole*sqrt(max(0,upper.length_squared-a*a))
        thigh=upper.rotation_difference(k)
        shin=lower.rotation_difference(v-k)
        boot=Euler((angle,0,0)).to_quaternion()
        out['Thigh'+end]=pelvis.inverted()@thigh
        out['Shin'+end]=thigh.inverted()@shin
        out['Foot'+end]=shin.inverted()@boot
        # Arms swing opposite the legs. A bent elbow leads the hand a little
        # during recovery, with a softer, delayed wrist at both turnarounds.
        pump=side*cos(p-.16)
        recoil=side*sin(p-.28)
        out['Arm'+end]=((.886*pump+.10 if run else .479*pump+.051),
                        -side*(.104 if run else .114),side*(.104-.085*pump))
        out['Elbow'+end]=((-1.23+.184*pump+.107*recoil if run else -.347+.141*pump+.09*recoil),
                           side*.024,-side*(.094+.069*pump))
        out['Hand'+end]=(.136*recoil-.08,side*.053,.085*side*pump)
    return out,Vector((lateral,0,dz))


def cloth_pose(out,label,p):
    """Follow only the leg pushing on each panel. The trailing hem lags behind."""
    pace={'Walk':.54,'Run':1.,'Jump':.73,'Dance':.57,'Cheer':.63}.get(label,.12)
    for s,side in SIDES:
        thigh=out.get('Thigh'+side,(0,0,0))
        x=thigh.to_euler().x if hasattr(thigh,'to_euler') else thigh[0]
        front=min(.0,x)
        back=max(.0,x)
        ripple=pace*(.031+.029*sin(2*p-1.35+s*.52))
        out['Front'+side]=(1.01*front-.036-ripple,-s*(.038*pace-.042*front),.025*s*pace)
        out['Train'+side]=(1.04*back+.034+pace*.175+ripple,-s*(.076*pace+.037*back),0)
    out['Scarf']=(.138*pace+.104*pace*sin(2*p-.9),.115*pace*cos(p+1.8),.042*sin(p))
