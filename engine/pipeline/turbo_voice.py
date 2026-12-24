# Speak lines in one of our own invented voices with Chatterbox Turbo (Resemble AI, MIT licence, free, runs here on CPU).
# usage: PYTHONPATH=/opt/tts/cb/lib /opt/tts/v/bin/python turbo_voice.py jobs.json   jobs: [{ref,text,out,seed,temp}]
# ref: a clean clip of 6-15 s. The new line copies how the clip ENDS its sentences, so only use clips whose statements fall.
# Never point this at a real person's voice.
import sys,json,time,os,torch,soundfile as sf
torch.set_num_threads(int(os.environ.get('TH','2')))
from chatterbox.tts_turbo import ChatterboxTurboTTS
m=ChatterboxTurboTTS.from_local('/opt/tts/cb/turbo','cpu');last=None
for j in json.load(open(sys.argv[1])):
    t=time.time()
    if j['ref']!=last: m.prepare_conditionals(j['ref'],norm_loudness=False);last=j['ref']
    torch.manual_seed(j.get('seed',1));w=m.generate(j['text'],temperature=j.get('temp',.8))
    a=w.squeeze(0).numpy();sf.write(j['out'],a,m.sr);print(j['out'],round(len(a)/m.sr,2),'s audio in',round(time.time()-t),'s',flush=True)
