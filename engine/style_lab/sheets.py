import subprocess
A=['real','edu','styl','toon','mini','none','toy']
def f(c): subprocess.run('cd img; ffmpeg -v error -y '+c,shell=True,check=True)
for i,g in enumerate((A[:4],A[4:])):
    rows=''; ins=''; n=0; fl=''
    for s in g:
        ns=['front','three','side','key','explain','walk']
        ins+=' '.join(f'-i {s}_{x}.jpg' for x in ns)+' '; fl+=''.join(f'[{n+k}]' for k in range(6))+f'hstack=6[r{n}];'; rows+=f'[r{n}]'; n+=6
    f(ins+f'-filter_complex "{fl}{rows}vstack={len(g)},scale=1500:-1" B{i}.jpg')
g=A; ins='';fl='';rows='';n=0
for s in ['real','edu','styl','toon','mini','toy']:
    ins+=' '.join(f'-i {s}_{x}.jpg' for x in ('happy','wow','think'))+' '; fl+=f'[{n}][{n+1}][{n+2}]hstack=3[r{n}];'; rows+=f'[r{n}]'; n+=3
f(ins+f'-filter_complex "{fl}{rows}xstack=inputs=6:layout=0_0|w0_0|0_h0|w0_h0|0_h0+h1|w0_h0+h1,scale=1700:-1" E.jpg')
f(' '.join(f'-i {s}_scene.jpg' for s in A)+' -filter_complex "hstack=7,scale=2520:-1" S.jpg')
f(' '.join(f'-i {s}_hand.jpg' for s in A)+' -filter_complex "hstack=7,scale=2520:-1" HN.jpg')
f(' '.join(f'-i {s}_face.jpg' for s in A)+' -filter_complex "hstack=7,scale=2520:-1" FC.jpg')
