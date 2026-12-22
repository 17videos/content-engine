import sys,json,time,torch,soundfile as sf,os
from qwen_tts import Qwen3TTSModel
torch.set_num_threads(int(os.environ.get('TH','4')))
m=Qwen3TTSModel.from_pretrained('/opt/tts/vd',device_map='cpu',dtype=torch.float32 if os.environ.get('F32') else torch.bfloat16)
for j in json.load(open(sys.argv[1])):
    t=time.time();torch.manual_seed(j.get('seed',1));w,sr=m.generate_voice_design(text=j['text'],instruct=j['how'],language='English',max_new_tokens=j.get('max',260))
    sf.write(j['out'],w[0],sr);print(j['out'],round(len(w[0])/sr,2),'s audio in',round(time.time()-t),'s',flush=True)
