# Speak new lines in a character's approved voice, so they sound the same in every episode.
# usage: /opt/tts/v/bin/python same_voice.py jobs.json   jobs: [{who,text,out,seed,max}]
# Prints a voice match score against the approved recording (1 = identical). It is a weak check: different
# voices still score about 0.95, so always listen before using a line.
# Record a whole scene in ONE take with ' ... ' between lines, then cut it. Short single lines end going up, like a question.
# Check every take with endings.py.
# Only for our own invented voices in assets/voices/cast. Never point this at a real person's voice.
import sys,json,time,os,torch,numpy as np,soundfile as sf
from pathlib import Path
from qwen_tts import Qwen3TTSModel
C=Path(__file__).resolve().parents[1]/'assets/voices/cast'
CAST={'pam':('pam-test1.wav','Good evening, Dunnowhere. The horse has been promoted. And the knee in the lake... has bent. Officials say this is fine.'),
      'brian':('brian-test1.wav',"Oh, I'm fine. Just a bit warm. ... Hi, Mum."),
      'kevin-relaxed':('kevin-relaxed.wav',None),  # in use from episode 1; words in kevin-relaxed.txt, kept out of git
      'brian-gravel':('brian-gravel.wav',None),  # Brian's approved voice; words in brian-gravel.txt, kept out of git
      'fog-hush':('fog-hush.wav',None),'baker-gran':('baker-gran.wav',None),  # Mayor Fog and the baker, chosen by the owner 24 Dec 2026
      'brian-velvet':('brian-velvet.wav',None),  # Brian since 24 Dec 2026, waiting for the owner's verdict; steady pitch, every sentence falls
      'brian-dry':('brian-dry.wav',None),  # retired: owner said it sounds like AI
      'kevin-calm':('kevin-calm.wav',"There's no house here. So, I wrote them a letter. ... We're at home. Where are you? ... Um. I'm outside. ... Okay. ... What roof? ... Oh. Sorry."),
      'kevin':('kevin-test1.wav','THE KNEE! THE KNEE MOVED!')}
torch.set_num_threads(int(os.environ.get('TH','2')))
m=Qwen3TTSModel.from_pretrained('/opt/tts/base',device_map='cpu',dtype=torch.bfloat16)
def emb(a,sr): return torch.nn.functional.normalize(m.model.extract_speaker_embedding(np.asarray(a,dtype=np.float32),sr).float().flatten(),dim=0)
P={};E={}
for j in json.load(open(sys.argv[1])):
    w=j['who'];x=bool(j.get('xvec'));t=time.time()
    if 'ref' in j: CAST[w]=(j['ref'],j['reftext'])  # a job may bring its own clip: use one whose sentences all end low, the new take copies them
    if (w,x) not in P: a,sr=sf.read(C/CAST[w][0]);E[w]=emb(a,sr);P[w,x]=m.create_voice_clone_prompt(ref_audio=str(C/CAST[w][0]),ref_text=CAST[w][1] or (C/f"{w}.txt").read_text(),x_vector_only_mode=x)
    torch.manual_seed(j.get('seed',1));o,sr=m.generate_voice_clone(text=j['text'],language='English',voice_clone_prompt=P[w,x],max_new_tokens=j.get('max',100))
    sf.write(j['out'],o[0],sr);print(Path(j['out']).name,round(len(o[0])/sr,2),'s match',round(float(emb(o[0],sr)@E[w]),3),'took',round(time.time()-t),flush=True)
