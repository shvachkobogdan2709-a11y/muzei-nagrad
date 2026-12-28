"""Measure recognisability of actual browser WAV output (not a stress or human listening test)."""
from pathlib import Path
import json, re, subprocess
from faster_whisper import WhisperModel

root=Path('voice-result')
report=json.loads((root/'browser-report.json').read_text())
model=WhisperModel('base',device='cpu',compute_type='int8')
def tokens(s):
    return re.findall(r'[а-яё]+|\d+',s.lower().replace('ё','е'))
def distance(a,b):
    row=list(range(len(b)+1))
    for i,x in enumerate(a,1):
        nextrow=[i]
        for j,y in enumerate(b,1):
            nextrow.append(min(nextrow[-1]+1,row[j]+1,row[j-1]+(x!=y)))
        row=nextrow
    return row[-1]
rows=[]
for item in report['samples']:
    p=root/item['path']
    meta=json.loads(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','json',str(p)]))
    subprocess.run(['ffmpeg','-v','error','-xerror','-i',str(p),'-f','null','-'],check=True)
    seg,_=model.transcribe(str(p),language='ru',beam_size=5,condition_on_previous_text=False)
    spoken=' '.join(s.text.strip() for s in seg)
    a,b=tokens(item['text']),tokens(spoken)
    rows.append({'path':item['path'],'expected':item['text'],'recognised':spoken,'duration_s':float(meta['format']['duration']),'word_error_rate':round(distance(a,b)/max(1,len(a)),3)})
    print(json.dumps(rows[-1],ensure_ascii=False))
(root/'asr-report.json').write_text(json.dumps({'scope':'Machine ASR comparison only; number formatting affects word error rates; cannot certify stress or naturalness', 'rows':rows},ensure_ascii=False,indent=2))
