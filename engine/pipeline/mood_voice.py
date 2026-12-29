"""Say a line in the character's own approved voice, copying the mood of another take.
The owner picked a take made this way for a hurt, quiet line (28 Dec 2026): converted takes had the right mood but did not sound like the character.
usage: mood_voice.py jobs.json     (python: /opt/tts/v/bin/python, about 20 s a take)
job: {"text", "real": wav of a liked line by this character, "realtext", "mood": wav of the take with the right mood saying the same text, "voice": [wavs of liked lines], "out", "seeds": [1,2,3]}
Record six or more seeds, then compare them with voice_match.py. Takes differ a lot."""
import sys,json,os,torch,numpy as np,soundfile as sf
from qwen_tts import Qwen3TTSModel
torch.set_num_threads(int(os.environ.get('TH','2')));m=Qwen3TTSModel.from_pretrained('/opt/tts/base',device_map='cpu',dtype=torch.bfloat16)
z=np.zeros(int(.3*24000))
def lv(f,g): a,r=sf.read(f);assert r==24000,f;return a/np.sqrt(np.mean(a[np.abs(a)>.02]**2))*g
for j in json.load(open(sys.argv[1])):
    ref=np.concatenate([lv(j['real'],.1),z,lv(j['mood'],.07),z]);x=np.concatenate([p for f in j['voice'] for p in(lv(f,.1),z)][:-1])
    p=m.create_voice_clone_prompt(ref_audio=(ref,24000),ref_text=j['realtext']+' ... '+j['text']);q=m.create_voice_clone_prompt(ref_audio=(x,24000),ref_text='x');p[0].ref_spk_embedding=q[0].ref_spk_embedding
    for s in j['seeds']:
        torch.manual_seed(s);o,sr=m.generate_voice_clone(text=j['text'],language='English',voice_clone_prompt=p,max_new_tokens=int(j.get('max',50)))
        f=j['out'].replace('.wav',f'-{s}.wav');sf.write(f,o[0],sr);print(f,round(len(o[0])/sr,2),'s',flush=True)
