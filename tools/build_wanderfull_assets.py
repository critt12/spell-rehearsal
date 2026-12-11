"""Produce original, deterministic Lantern Trail meshes and material textures.

Coordinate system is glTF Y-up. The main route and bridge are modeled against
the existing collision layout. Asset generation requires Python and Pillow.
"""
import json
import math
from pathlib import Path
import random
import struct
from array import array
from PIL import Image, ImageFilter

ROOT = Path(__file__).resolve().parents[1]
OUTPUT = ROOT / "overhaul" / "assets"
RNG = random.Random(1102)


class Model:
    def __init__(self):
        self.parts = {}

    def face(self, name, material, vertices, color):
        part = self.parts.setdefault((name, material), [])
        offset = len(part)
        for i in range(1, len(vertices)-1):
            a,b,c = vertices[0],vertices[i],vertices[i+1]
            n = cross(tuple(b[j]-a[j] for j in range(3)), tuple(c[j]-a[j] for j in range(3)))
            length = math.sqrt(sum(v*v for v in n)) or 1
            for p in (a,b,c):
                part.append((*p, *[v/length for v in n], *color))
        return offset

    def timber(self,name,material,center,size,color,bevel=.07):
        x,y,z=center
        w,h,d=(v/2 for v in size)
        b=min(bevel,w*.4,h*.4,d*.4)
        outline=[(-w+b,-d),(w-b,-d),(w,-d+b),(w,d-b),(w-b,d),(-w+b,d),(-w,d-b),(-w,-d+b)]
        rings=[[(x+px, y+sy*h,z+pz) for px,pz in outline] for sy in (-1,1)]
        lo,hi=rings
        self.face(name,material,hi[::-1],color)
        self.face(name,material,lo,color)
        for i in range(8):
            j=(i+1)%8
            self.face(name,material,[lo[i],hi[i],hi[j],lo[j]],color)

    def stone(self,name,p,size,color,*,rings=3,sides=7,material=1):
        x,y,z=p
        w,h,d=size
        levels=[]
        for k in range(rings):
            t=k/(rings-1)
            scale=(.67 if k in (0,rings-1) else 1)*RNG.uniform(.91,1.06)
            levels.append([(x+math.cos(i/sides*math.tau+k*.12)*w*scale*RNG.uniform(.76,1.18),
                            y+t*h+(RNG.uniform(-.15,.15)*h if k else 0),
                            z+math.sin(i/sides*math.tau+k*.12)*d*scale*RNG.uniform(.77,1.18)) for i in range(sides)])
        for low,high in zip(levels,levels[1:]):
            for i in range(sides):
                j=(i+1)%sides
                self.face(name,material,[low[i],high[i],high[j]],color)
                self.face(name,material,[low[i],high[j],low[j]],color)
        self.face(name,material,levels[-1][::-1],color)


def cross(a,b):
    return a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]


def height(x,z):
    # The playable route is level. Banks and distant hills supply relief.
    edge=min(1,max(0,(abs(x)-7)/6))
    slopes=max(0,-z-20)*.39+max(0,abs(x)-18)*.32
    river_cut=max(0,2.9-abs(z))*.12
    return edge*(math.sin(x*.59+z*.32)*.44+math.cos(z*.92)*.23+slopes)-river_cut


def terrain():
    model=Model()
    step=1.4
    for iz in range(-34,14):
        for ix in range(-23,24):
            x,z=ix*step,iz*step
            if -1.401<=z<1.4: continue
            points=[(a,height(a,b),b) for a,b in [(x,z),(x,z+step),(x+step,z+step),(x+step,z)]]
            center=x+step/2
            path=abs(center-.34*math.sin(z/3))<1.6 or (4<z<7 and -4<x<6)
            shade=RNG.uniform(.84,1.10)
            tone=(.67,.60,.49) if path else (.53,.65,.45)
            model.face("Terrain",0,points,tuple(c*shade for c in tone))
    for side in (-1,1):
        for i in range(37):
            x=-23+i*1.27+RNG.uniform(-.31,.31)
            if abs(x)<1.65: continue
            z=side*RNG.uniform(1.62,2.5)
            model.stone("River rock banks",(x,height(x,z)-.14,z),
                        (RNG.uniform(.32,.75),RNG.uniform(.20,.52),RNG.uniform(.38,.65)),
                        (RNG.uniform(.55,.75),.64,.56),sides=6)
    return model


def bridge():
    model=Model()
    for i in range(27):
        z=-2.53+i*.195
        model.timber("Worn deck boards",2,(RNG.uniform(-.028,.028),.012+RNG.uniform(-.015,.015),z),
                     (RNG.uniform(2.63,2.84),.105,.174),(RNG.uniform(.54,.82),.58,.46),.042)
    for side in (-1,1):
        x=1.4*side
        model.timber("Longitudinal support",2,(x,-.21,0),(.26,.31,5.65),(.48,.43,.37))
        model.timber("Handrails",2,(x,.87,0),(.13,.14,5.35),(.76,.68,.53))
        model.timber("Lower crossbars",2,(x,.49,0),(.085,.09,5.25),(.69,.60,.47))
        for i,z in enumerate([-2.4,-1.6,-.8,0,.8,1.6,2.4]):
            model.timber("Rail posts",2,(x,.45,z),(.17,.99,.19),(.65,.58,.43))
            model.timber("Iron post caps",3,(x,.97,z),(.22,.046,.24),(.46,.48,.44))
            if i%2==0:
                for tier in range(2):
                    model.stone("Stone abutments",(x,-.47+tier*.18,z),(.36,.26,.34),(.65,.66,.57),rings=2)
        for i in range(3):
            model.stone("Ward pylons",(side*(1.28+(i%2)*.04),i*.37,2.61),(.23,.43,.23),
                        (.69,.70,.63),rings=2)
        model.timber("Iron lantern frames",3,(side*1.30,1.22,2.61),(.22,.24,.23),(.37,.38,.34))
        model.timber("Amber lantern glass",4,(side*1.30,1.23,2.48),(.144,.15,.012),(1.,.68,.31),.009)
    return model


def waystation():
    model=Model()
    x0,z0=-3.8,7.6
    # Hand-laid masonry, threshold, a lighted window, roof and chimney.
    for side in (-1,1):
        for row in range(5):
            for i in range(7):
                z=z0-1.24+i*.41
                if side==1 and i in (2,3) and row<4: continue
                x=x0+side*1.51
                y=row*.36+.19
                model.timber("Stone wall courses",1,(x,y,z),(.25,.336,.393),
                             (RNG.uniform(.52,.77),.64,.53),.041)
        for row in range(5):
            for i in range(7):
                x=x0-1.31+i*.44
                if side==1 and i in (3,4) and row in (2,3): continue
                model.timber("Gable stone courses",1,(x,row*.36+.19,z0+side*1.28),
                             (.43,.336,.25),(RNG.uniform(.54,.76),.67,.56),.045)
    for side in (-1,1):
        end=z0+side*1.40
        model.face("Roof gables",2,[(x0-1.71,1.8,end),(x0,2.86,end),(x0+1.71,1.8,end)],(.49,.41,.34))
        for strip in range(8):
            f=strip/8
            y=1.86+1.03*f
            x=x0+side*(1.76-1.66*f)
            for i in range(11):
                z=z0-1.52+i*.30+(strip%2)*.06
                model.face("Overlapped slate roof",1,[(x,y,z),(x,y,z+.286),
                     (x-side*.24,y+.15,z+.286),(x-side*.24,y+.15,z)],(RNG.uniform(.41,.61),.49,.46))
    model.stone("Chimney",(-4.95,2.12,6.75),(.30,1.17,.30),(.67,.63,.54),sides=6)
    model.timber("Door posts",2,(-2.22,.88,7.23),(.13,1.76,.16),(.63,.48,.33))
    model.timber("Door posts",2,(-2.22,.88,8.08),(.13,1.76,.16),(.63,.48,.33))
    model.timber("Lintel",2,(-2.22,1.68,7.65),(.17,.19,1),(.67,.50,.35))
    for i in range(7):
        model.timber("Oak door",2,(-2.27,.80,7.27+i*.11),(.08,1.57,.10),(.52,.43,.33),.014)
    model.timber("Window glass",4,(-3.59,1.08,8.90),(.85,.68,.055),(1,.64,.26),.022)
    for i in range(4):
        model.timber("Window lead",3,(-3.96+i*.245,1.08,8.94),(.032,.71,.04),(.44,.37,.28),.009)
    for y in (.76,1.09,1.41):
        model.timber("Window lead",3,(-3.59,y,8.94),(.87,.039,.043),(.44,.37,.28),.009)
    model.stone("Threshold",(-2.04,-.04,7.65),(.47,.15,.57),(.66,.65,.56),sides=6)
    return model


def write_glb(model,path):
    binary=bytearray()
    views,accessors,meshes,nodes=[],[],[],[]
    for (name,material),vertices in model.parts.items():
        attrs={}
        for attr,offset in (("POSITION",0),("NORMAL",3),("COLOR_0",6)):
            raw=array("f",(v[offset+j] for v in vertices for j in range(3)))
            if struct.pack("=I",1)!=struct.pack("<I",1):raw.byteswap()
            start=len(binary); binary.extend(raw.tobytes())
            views.append({"buffer":0,"byteOffset":start,"byteLength":len(raw)*4,"target":34962})
            item={"bufferView":len(views)-1,"componentType":5126,"count":len(vertices),"type":"VEC3"}
            if attr=="POSITION":
                item["min"]=[min(v[j] for v in vertices) for j in range(3)]
                item["max"]=[max(v[j] for v in vertices) for j in range(3)]
            accessors.append(item);attrs[attr]=len(accessors)-1
        meshes.append({"name":name,"primitives":[{"attributes":attrs,"material":material}]})
        nodes.append({"name":name,"mesh":len(meshes)-1})
    material_names=["Earth and moss","Aged stone","Split timber","Dark iron","Amber glass"]
    doc={"asset":{"version":"2.0","generator":"Wanderfull Lantern Trail asset tool"},
         "scene":0,"scenes":[{"nodes":list(range(len(nodes)))}],"nodes":nodes,"meshes":meshes,
         "materials":[{"name":n,"pbrMetallicRoughness":{"baseColorFactor":[1,1,1,1],"metallicFactor":.3 if i==3 else 0,"roughnessFactor":.9}} for i,n in enumerate(material_names)],
         "buffers":[{"byteLength":len(binary)}],"bufferViews":views,"accessors":accessors}
    metadata=json.dumps(doc,separators=(',',':')).encode()
    metadata+=b' '*(-len(metadata)%4)
    path.write_bytes(struct.pack("<4sII",b'glTF',2,28+len(metadata)+len(binary))+
                     struct.pack("<I4s",len(metadata),b'JSON')+metadata+
                     struct.pack("<I4s",len(binary),b'BIN\0')+binary)


def textures():
    size=128
    atlas=Image.new("RGB",(size*4,size))
    shades=[((69,77,47),(137,124,75)),((71,72,64),(149,144,119)),
            ((60,42,29),(147,113,72)),((38,43,43),(103,113,106))]
    for tile,(dark,light) in enumerate(shades):
        img=Image.new("RGB",(size,size))
        noise=Image.new("L",(size,size))
        noise.putdata([RNG.randrange(256) for _ in range(size*size)])
        broad=noise.filter(ImageFilter.GaussianBlur(4))
        surface=[]
        for y in range(size):
            for x in range(size):
                grain=noise.getpixel((x,y))/255
                cloudy=(broad.getpixel((x,y))-112)/32
                grain=.33*grain+.49*cloudy+.14
                if tile==2:
                    grain+=.24*math.sin(x*.39+math.sin(y*.07)*1.4)+.12*math.sin(x*1.93+math.sin(y*.13))
                if tile==1 and abs(math.sin(x*.18+math.sin(y*.12)*1.8))<.035:
                    grain-=.26
                grain=max(0,min(1,grain))
                surface.append(tuple(round(a+(b-a)*grain) for a,b in zip(dark,light)))
        img.putdata(surface)
        atlas.paste(img,(tile*size,0))
    atlas.save(OUTPUT/"surfaces.webp",quality=85,method=6)


if __name__=="__main__":
    OUTPUT.mkdir(parents=True,exist_ok=True)
    for name,model in [("river-basin",terrain()),("ward-bridge",bridge()),("keepers-waystation",waystation())]:
        write_glb(model,OUTPUT/(name+".glb"))
    textures()
