# Chatterbox (Resemble AI, MIT licence, free, runs here on CPU): more acted lines in our own invented voices.
# usage: PYTHONPATH=/opt/tts/cb/lib /opt/tts/v/bin/python express_voice.py jobs.json
#   speak: {ref,text,out,seed,ex,cfg,temp}   ex = emotion (0.5 normal, 0.8 strong), cfg = lower is slower and looser
#   convert: {src,ref,out}                   keeps the performance in src, changes the voice to ref
# Never point ref at a real person's voice.
import sys,json,time,os,torch,soundfile as sf
torch.set_num_threads(int(os.environ.get('TH','2')))
from chatterbox.tts import ChatterboxTTS
from chatterbox.vc import ChatterboxVC
J=json.load(open(sys.argv[1]));P='/opt/tts/cb/full'
m=ChatterboxTTS.from_local(P,'cpu') if any('text' in j for j in J) else None;v=ChatterboxVC(m.s3gen,'cpu') if m else ChatterboxVC.from_local(P,'cpu')
for j in J:
    t=time.time();torch.manual_seed(j.get('seed',1))
    w=v.generate(j['src'],target_voice_path=j['ref']) if 'src' in j else m.generate(j['text'],audio_prompt_path=j['ref'],exaggeration=j.get('ex',.6),cfg_weight=j.get('cfg',.35),temperature=j.get('temp',.8))
    a=w.squeeze(0).numpy();sf.write(j['out'],a,24000);print(j['out'],round(len(a)/24000,2),'s audio in',round(time.time()-t),'s',flush=True)
