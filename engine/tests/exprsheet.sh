#!/bin/bash
# usage: tests/exprsheet.sh OUT.jpg [yaw] [type] [extra colors json] -> close-up of every expression in a grid
set -e
OUT=$1; YAW=${2:-0}; TYPE=${3:-person}; COL=${4:-'{"body":"#f07a2a","hair":"bald"}'}
D=$(mktemp -d)
EX="neutral happy laugh excited proud smug shocked scared sad crying angry furious annoyed suspicious eyeroll embarrassed nervous disgusted sleepy determined deadpan worried confused blink"
node -e '
const ex=process.argv[1].split(" "), yaw=+process.argv[2], type=process.argv[3], col=JSON.parse(process.argv[4]);
const sc=ex.map((e,i)=>({start:i,end:i+1,set:{name:"studio"},actors:[{id:"z",type,colors:col,x:0,z:0,action:"idle",expr:e}],shots:[{cam:"close",yaw,zoom:0.85}]}));
const caps=ex.map((e,i)=>({start:i,end:i+1,words:[{w:e}]}));
require("fs").writeFileSync(process.argv[5],JSON.stringify({fps:30,width:1080,height:1920,duration:ex.length,brand:{captionTop:88},scenes:sc,captions:caps}));
' "$EX" $YAW $TYPE "$COL" $D/tl.json
N=$(echo $EX | wc -w); T=$(node -e "console.log(Array.from({length:$N},(_, i)=>(i+0.8).toFixed(2)).join(','))")
node render.mjs $D/tl.json $D --stills $T >/dev/null
ls $D/still_*.jpg | sort -V > $D/list
ffmpeg -loglevel error -y $(for f in $(cat $D/list); do echo -n "-i $f "; done) -filter_complex "$(i=0; for f in $(cat $D/list); do n=$(echo $EX | cut -d" " -f$((i+1))); echo -n "[$i]crop=1080:900:0:170,scale=300:-1,drawtext=fontfile=/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf:text=$n:x=8:y=h-30:fontsize=22:fontcolor=white:box=1:boxcolor=black@0.6[v$i];"; i=$((i+1)); done; for j in $(seq 0 $((N-1))); do echo -n "[v$j]"; done; echo -n "xstack=inputs=$N:layout=$(node -e "const n=$N,c=8;console.log(Array.from({length:n},(_,i)=>{const x=i%c,y=Math.floor(i/c);return (x?Array(x).fill('w0').join('+'):'0')+'_'+(y?Array(y).fill('h0').join('+'):'0')}).join('|'))")")" $OUT
echo wrote $OUT
