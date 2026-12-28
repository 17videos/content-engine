# How much does a take sound like the character? Two separate voice-recognition models score it against lines the owner already likes.
# usage: PYTHONPATH=/opt/tts/cb/lib /opt/tts/v/bin/python voice_match.py 'liked1.wav,liked2.wav' 'new*.wav'
# FILM rows show what the character's own lines score against each other. A take well below them does not sound like the character.
# Needs lines of a second or more. Agreed with the owner's ear on 28 Dec 2026, where same_voice.py's score did not.
import sys,glob,torch,librosa,numpy as np,soundfile as sf
torch.set_num_threads(2)
from safetensors.torch import load_file
from chatterbox.models.voice_encoder import VoiceEncoder
from chatterbox.models.s3gen import S3Gen
P='/opt/tts/cb/full/';ve=VoiceEncoder();ve.load_state_dict(load_file(P+'ve.safetensors'));ve.eval();s=S3Gen();s.load_state_dict(load_file(P+'s3gen.safetensors'),strict=False);s.eval()
n=lambda x:x/np.linalg.norm(x)
def E(f):
    a,_=librosa.load(f,sr=16000);a,_=librosa.effects.trim(a,top_db=35)
    with torch.inference_mode(): c=s.speaker_encoder.inference(torch.from_numpy(a).float()[None]).squeeze().numpy()
    return n(ve.embeds_from_wavs([a],sample_rate=16000).mean(0)),n(c)
R={f:E(f) for f in sum([glob.glob(x) for x in sys.argv[1].split(',')],[])}
def sc(e,skip=None): return [round(float(np.mean([e[i]@v[i] for k,v in R.items() if k!=skip])),3) for i in(0,1)]
for f in R: print('FILM',f.split('/')[-1],sc(R[f],f),flush=True)
for f in sorted(sum([glob.glob(x) for x in sys.argv[2:]],[])): print(f.split('/')[-2]+'/'+f.split('/')[-1],sc(E(f)),flush=True)
