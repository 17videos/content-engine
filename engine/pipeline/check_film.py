"""Final check of a finished film: dark, single or frozen frames, unplanned cuts, length, loudness, and what a speech recogniser hears.
Usage: /opt/tts/v/bin/python check_film.py film.mp4 [cut times in seconds, separated by commas]"""
import sys,re,subprocess,json,warnings,numpy as np;warnings.filterwarnings('ignore')
f=sys.argv[1];cuts=[float(x) for x in sys.argv[2].split(',')] if len(sys.argv)>2 else []
run=lambda c:subprocess.run(c,capture_output=True)
p=json.loads(run(['ffprobe','-v','error','-show_streams','-show_format','-of','json',f]).stdout);v=[s for s in p['streams'] if s['codec_type']=='video'][0];a,b=map(int,v['r_frame_rate'].split('/'));fps=a/b
print(v['width'],'x',v['height'],round(fps,2),'fps',p['format']['duration'],'s')
L=np.frombuffer(run(['ffmpeg','-v','error','-i',f,'-vf','scale=90:160,format=gray','-f','rawvideo','-']).stdout,np.uint8).reshape(-1,160,90).astype(np.float32);N=len(L)
d=[np.abs(L[i]-L[i-1]).mean() for i in range(1,N)];sec=lambda i:round(i/fps,2)
print('dark',[sec(i) for i in range(N) if L[i].mean()<25 and (i==0 or L[i-1].mean()>=25)],'(start times)');J=[i+1 for i,x in enumerate(d) if x>9 and not any(abs((i+1)/fps-c)<.1 for c in cuts)];print('jumps not in the plan (one-off = a cut or a glitch, a run = fast movement)',[sec(j) for j in J if j-1 not in J])
print('single odd frames',[sec(i) for i in range(1,N-1) if d[i-1]>4 and d[i]>4 and np.abs(L[i+1]-L[i-1]).mean()<2])
r=[];s=0
for i,x in enumerate(d+[9]):
    if x>=.004:
        if i-s>fps: r.append((sec(s),sec(i)))
        s=i+1
print('nothing moves for over 1 s',r)
e=run(['ffmpeg','-i',f,'-af','ebur128=peak=true','-f','null','-']).stderr.decode()[-900:];print('loudness',re.findall(r'I:\s+(\S+) LUFS',e)[-1:],'peak',re.findall(r'Peak:\s+(\S+) dBFS',e)[-1:],'(aim: about -15.5 and below -1.5)',flush=True)
import torch;from transformers import WhisperProcessor,WhisperForConditionalGeneration as G
x=np.frombuffer(run(['ffmpeg','-v','error','-i',f,'-ac','1','-ar','16000','-f','f32le','-']).stdout,np.float32);P=WhisperProcessor.from_pretrained('/opt/tts/wh');M=G.from_pretrained('/opt/tts/wh').eval()
for t in range(0,int(len(x)/16000)+1,20):
    y=x[t*16000:(t+22)*16000]
    if len(y)>8000: print('heard',t,'s:',P.batch_decode(M.generate(P(y,sampling_rate=16000,return_tensors='pt').input_features,max_new_tokens=200),skip_special_tokens=True)[0].strip(),flush=True)
