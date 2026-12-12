import sys, random, math
W,H,N=320,240,330
f=open(sys.argv[1],'wb'); f.write(b'YUV4MPEG2 W320 H240 F30:1 Ip A1:1 C420jpeg\n')
random.seed(3)
for k in range(N):
    Y=bytearray(random.randint(30,70) for _ in range(W*H))
    # static lamp top-left (should get ignored after a few seconds)
    for y in range(20,34):
        for x in range(20,34): Y[y*W+x]=254
    t=k/30
    if t<1: cx,cy=None,None
    elif t<3.5: a=(t-1)/2.5*2*math.pi*1.1; cx,cy=160+60*math.cos(a),120+55*math.sin(a)   # circle
    elif t<4.5: cx,cy=None,None
    elif t<7: cx,cy=160+80*math.sin((t-4.5)/2.5*2*math.pi*2.5),130                         # wave
    elif t<8: cx,cy=None,None
    elif t<8.6: e=(t-8)/0.6; cx,cy=200,200-150*e                                            # rise
    else: cx,cy=None,None
    if cx is not None:
        for y in range(int(cy)-3,int(cy)+4):
            for x in range(int(cx)-3,int(cx)+4):
                if 0<=x<W and 0<=y<H and (x-cx)**2+(y-cy)**2<=10: Y[y*W+x]=253
    f.write(b'FRAME\n'); f.write(bytes(Y)); f.write(bytes([128])*(W*H//2))
