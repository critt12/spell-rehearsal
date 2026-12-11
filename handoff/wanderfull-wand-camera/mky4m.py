import sys, random, math
out, mode = sys.argv[1], sys.argv[2]
W,H,N=320,240,120
f=open(out,'wb'); f.write(b'YUV4MPEG2 W320 H240 F30:1 Ip A1:1 C420jpeg\n')
random.seed(1)
for k in range(N):
    Y=bytearray(random.randint(30,70) for _ in range(W*H))
    # dim room objects
    for y in range(150,200):
        for x in range(20,120): Y[y*W+x]=110
    if mode=='lamp':
        for y in range(20,90):
            for x in range(200,300): Y[y*W+x]=250
    else:
        if k<80: cx=160+60*math.sin(k/12); cy=120+20*math.cos(k/10)
        elif k<88: cx=80+(k-80)*25; cy=120   # fast flick ~200px in 8 frames
        else: cx=280; cy=120
        for y in range(int(cy)-3,int(cy)+4):
            for x in range(int(cx)-3,int(cx)+4):
                if 0<=x<W and 0<=y<H and (x-cx)**2+(y-cy)**2<=10: Y[y*W+x]=252
    f.write(b'FRAME\n'); f.write(bytes(Y)); f.write(bytes([128])*(W*H//2))
f.close()
