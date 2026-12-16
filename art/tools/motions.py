"""Additional in-place performances. Euler angles use Blender's world axes."""
from math import sin, cos, pi

extra_clips = [('Wave', 46), ('Cheer', 48), ('Dance', 88), ('Think', 56), ('Bow', 52)]


def envelope(p):
    # Ease in and out, hold the centre for the expressive part of each action.
    t = min(1., min(p, 2*pi-p)/1.14)
    return t*t*(3-2*t)


def extra_y(label,p,girl):
    if label == 'Cheer':
        return .19*max(0., -cos(2*p))**2 - .023*sin(p)**2
    if label == 'Dance':
        return .055*envelope(p)*sin(4*p)**2
    return 0.


def extra_pose(label,p,girl):
    k = envelope(p)
    sway = sin(2*p)
    lift = -cos(2*p)
    fast = sin(4*p)
    pose = {}
    def at(bone,x=0,y=0,z=0):
        pose[bone] = (x*k,y*k,z*k)
    at('Ponytail',.165+.13*fast,.118*sway,.119*cos(3*p))
    if label=='Wave':
        at('Spine',.06,.09,-.18)
        at('Head',.03,-.21,.17)
        at('Arm.R',-.52,1.16,.11)
        at('Elbow.R',-.48,1.21+.387*fast,.12)
        at('Hand.R',.11,.403*fast,.28)
        at('Arm.L',.14,-.22)
        at('Elbow.L',-.51,.18)
    elif label=='Cheer':
        at('Head',-.13-.08*lift,.09*sway)
        at('Spine',.09*lift,0,.2*sway)
        for side,sign in [('.L',1),('.R',-1)]:
            at('Arm'+side,-.41,-sign*(1.73+.44*lift),.19*sign)
            at('Elbow'+side,-.86+.61*lift,-sign*.19)
            at('Hand'+side,.3*lift,0,.5*sign)
            at('Thigh'+side,-.26*max(0,lift),-sign*.2*max(0,lift))
            at('Shin'+side,(.78+sign*.25)*max(0,lift))
    elif label=='Dance':
        at('Spine',.035,.27*sway,-.38*sin(3*p))
        at('Head',.11*fast,-.31*sway,.26*sin(3*p))
        at('Hips',.02,.066*sway,.34*cos(2*p))
        for side,sign in [('.L',1),('.R',-1)]:
            step=max(0.,sign*sway)
            at('Thigh'+side,-.77*step,-.17*sign*step)
            at('Shin'+side,.94*step)
            at('Foot'+side,-.18*step)
            at('Arm'+side,-.52-.27*fast,-sign*(1.16+sign*.86*sway),.26*fast)
            at('Elbow'+side,-.54+.39*cos(4*p),-sign*.52*sway)
            at('Hand'+side,.35*fast,.48*sway)
    elif label=='Think':
        at('Head',-.062+.052*sway,-.074,.117*cos(p))
        at('Spine',.07,.029,.05)
        at('Arm.R',-.896,-.15,.297)
        at('Elbow.R',-1.30,.225,.705)
        # Lead with an outward arc to clear the satchel at the start and end.
        at('Arm.L',-.754,-.19-(.38*(1-k)**2 if girl else 0),-.31)
        at('Elbow.L',-.79,.18,-.94)
    elif label=='Bow':
        depth=sin(p*.5)**2
        at('Spine',.58*depth)
        at('Head',.22*depth)
        at('Arm.R',-1.31,.08,.32)
        at('Elbow.R',-.85,.38,1.12)
        at('Arm.L',.36*depth,-.45)
        at('Elbow.L',-.32)
    return pose
