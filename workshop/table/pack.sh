#!/bin/bash
# the sounds and their list go into the game
set -e
cd /home/claude/amb; cp /home/claude/amb/sound/*.mp3 /home/claude/mahj/sound/
python3 - <<'P'
import json,sys; sys.path.insert(0,'/home/claude/amb')
from seam import seam
j=json.load(open('/home/claude/amb/sounds.json')); A='/home/claude/amb/sound/'
loops={'m-lively':[seam(A+'m-lively.mp3',72)[0],72],'m-calm':[seam(A+'m-calm.mp3',72)[0],72]}
for n,s in j['beds'].items(): loops['b-'+n]=[seam(A+'b-'+n+'.mp3',s)[0],s if s%1 else int(s)]
out={'loops':loops,'kinds':j['kinds'],'rooms':j['scenes'],'tunes':j['tunes']}
s=json.dumps(out,separators=(',',':'),ensure_ascii=False).replace('"m-lively"','\n"m-lively"').replace('],"b-','],\n"b-').replace('"kinds":{','\n"kinds":{\n').replace(']],"',']],\n"').replace('"rooms":{','\n"rooms":{\n').replace('"tunes"','\n"tunes"')
open('/home/claude/mahj/src/sounds.json','w').write(s+'\n')
import os; have={f[:-4] for f in os.listdir('/home/claude/mahj/sound')}; want=set(loops)|set(j['kinds']); print('missing',want-have,'not used',have-want); [os.remove('/home/claude/mahj/sound/'+f+'.mp3') for f in have-want]
P
cd /home/claude/mahj && sed -i "s/room: [0-9.]* }; \/\/ TOP/room: 3.2 }; \/\/ TOP/" src/sound.js && python3 build.py && du -sh sound
