#!/bin/bash
# usage: tests/actions.sh OUT.jpg [time-into-action] [action list]  -> labelled grid, one still per action
set -e
OUT=$1; AT=${2:-1.0}; D=$(mktemp -d)
EX="${3:-idle talk walk run sit sit_talk fall fold_arms shake_head nod phone eat throw dance sneak jump point wave shrug facepalm cheer think pickup kneel}"
node -e '
const ex=process.argv[1].split(" ");
const sc=ex.map((e,i)=>({start:i*3,end:i*3+3,set:{name:"studio"},props:(e.startsWith("sit")?[{type:"chair",x:0,z:-0.25}]:[]),actors:[{id:"z"+i,type:"person",colors:{body:"#f07a2a",hair:"short"},x:0,z:0,facing:(["walk","run","sneak"].includes(e)?"right":"camera"),action:e}],shots:[{cam:"medium",yaw:25}]}));
require("fs").writeFileSync(process.argv[2],JSON.stringify({fps:30,width:1080,height:1920,duration:ex.length*3,brand:{},scenes:sc}));
' "$EX" $D/tl.json
N=$(echo $EX | wc -w); T=$(node -e "console.log(Array.from({length:$N},(_, i)=>(i*3+$AT).toFixed(2)).join(','))")
node render.mjs $D/tl.json $D --stills $T >/dev/null
ls $D/still_*.jpg | sort -V > $D/list
ffmpeg -loglevel error -y $(for f in $(cat $D/list); do echo -n "-i $f "; done) -filter_complex "$(i=0; for f in $(cat $D/list); do n=$(echo $EX | cut -d" " -f$((i+1))); echo -n "[$i]scale=240:-1,drawtext=fontfile=/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf:text=$n:x=6:y=h-26:fontsize=20:fontcolor=white:box=1:boxcolor=black@0.6[v$i];"; i=$((i+1)); done; for j in $(seq 0 $((N-1))); do echo -n "[v$j]"; done; echo -n "xstack=inputs=$N:layout=$(node -e "const n=$N,c=8;console.log(Array.from({length:n},(_,i)=>{const x=i%c,y=Math.floor(i/c);return (x?Array(x).fill('w0').join('+'):'0')+'_'+(y?Array(y).fill('h0').join('+'):'0')}).join('|'))")")" $OUT
echo wrote $OUT
