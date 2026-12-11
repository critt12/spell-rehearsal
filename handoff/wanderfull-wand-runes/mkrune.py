import sys, random, math
out, mode = sys.argv[1], sys.argv[2]
W,H,N=320,240,150
col = (255,255,255) if mode=='white' else (40,255,60)
Yc=lambda r,g,b: int(.299*r+.587*g+.114*b); Uc=lambda r,g,b: int(128-.169*r-.331*g+.5*b); Vc=lambda r,g,b: int(128+.5*r-.419*g-.081*b)
f=open(out,'wb'); f.write(b'YUV4MPEG2 W320 H240 F30:1 Ip A1:1 C420jpeg\n')
random.seed(3)
def screen_pos(k):
    # positions as the player sees them on screen (0..1); the front camera view is mirrored
    if k<30: return .5,.3
    if mode in ('circle','white'):
        if k<80: a=(k-30)/50*2*math.pi; return .5+.15*math.sin(a), .5-.2*math.cos(a)   # round in pixels (4:3 frame)
        return .5,.3
    if k<80: return .3+(k-30)*.008+.08*math.sin(k*1.3), .5+.18*math.sin(k*.9)+.05*math.cos(k*2.1)
    return .7,.6
for k in range(N):
    sx,sy=screen_pos(k); cx,cy=(1-sx)*W, sy*H
    rgb={}
    for y in range(int(cy)-4,int(cy)+5):
        for x in range(int(cx)-4,int(cx)+5):
            if 0<=x<W and 0<=y<H and (x-cx)**2+(y-cy)**2<=16: rgb[(x,y)]=col
    Y=bytearray(); U=bytearray(); V=bytearray()
    for y in range(H):
        for x in range(W):
            r,g,b=rgb.get((x,y),(50,48,45)); Y.append(min(255,max(0,Yc(r,g,b)+random.randint(-8,8))))
    for y in range(0,H,2):
        for x in range(0,W,2):
            px=[rgb.get((x+i,y+j),(50,48,45)) for i in (0,1) for j in (0,1)]
            r,g,b=[sum(p[c] for p in px)/4 for c in range(3)]; U.append(Uc(r,g,b)); V.append(Vc(r,g,b))
    f.write(b'FRAME\n'+bytes(Y)+bytes(U)+bytes(V))
