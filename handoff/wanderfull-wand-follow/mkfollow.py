import sys, random, math
W,H,N=320,240,150
f=open(sys.argv[1],'wb'); f.write(b'YUV4MPEG2 W320 H240 F30:1 Ip A1:1 C420jpeg\n')
random.seed(2)
tx,ty=(1-0.72)*W,0.38*H   # lantern position in camera coords (front camera is mirrored on screen)
for k in range(N):
    Y=bytearray(random.randint(30,70) for _ in range(W*H))
    if k<40: cx,cy=230+30*math.sin(k/8),180
    elif k<50: cx,cy=300-(k-40)*28,ty          # fast sweep straight across the lantern
    else: cx,cy=tx+2*math.sin(k/5),ty          # hold on the lantern
    for y in range(int(cy)-3,int(cy)+4):
        for x in range(int(cx)-3,int(cx)+4):
            if 0<=x<W and 0<=y<H and (x-cx)**2+(y-cy)**2<=10: Y[y*W+x]=252
    f.write(b'FRAME\n'); f.write(bytes(Y)); f.write(bytes([128])*(W*H//2))
