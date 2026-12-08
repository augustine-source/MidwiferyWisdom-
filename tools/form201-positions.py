# Rebuilds forms/narm-form201-2025-06.positions.json from the blank Form 201 PDF (run from the project folder:
#   python3 tools/form201-positions.py). Needs pdfplumber. Rerun when NARM revises Form 201, and update the file names.
import pdfplumber, re, json, subprocess, sys
p = pdfplumber.open('forms/narm-form201-2025-06.pdf')
items = json.loads(subprocess.check_output(['node','-e','global.window={};const R=require("./rules.js");console.log(JSON.stringify(R.form201.items.map(i=>i[0])))']))
lines = []
for pi in range(2, len(p.pages)):
    pg = p.pages[pi]
    kx = min(r['x0'] for r in pg.rects if r['x0'] > 300)
    boxes = [r for r in pg.rects if abs(r['x0']-kx) < 2 and r['x1'] < kx + 106]
    for l in pg.extract_text_lines():
        m = re.match(r'^\(?([IVX]+|[A-Za-z]|\d+)[.)]\s', l['text'])
        if m and l['x0'] < 130 and l['top'] > 95 and l['top'] < 745:
            box = next((b for b in boxes if b['top'] - 2 <= l['top'] < b['bottom'] - 2), None)
            lines.append(dict(page=pi, mark=m.group(1), x=round(l['x0'],1), top=round(l['top'],1), text=l['text'][:50],
                              box=[round(box['top'],1), round(box['bottom'],1), box.get('non_stroking_color'), round(kx,1)] if box else None))
print(len(lines), len(items), file=sys.stderr)
out = {}; j = 0; miss = []
for iid in items:
    last = iid.split('.')[-1]
    k = j
    while k < len(lines) and lines[k]['mark'] != last: k += 1
    if k >= len(lines) or k - j > 3: miss.append((iid, lines[j]['text'] if j < len(lines) else None)); continue
    if k != j: print('skipped', [x['text'] for x in lines[j:k]], 'before', iid, file=sys.stderr)
    out[iid] = lines[k]; j = k + 1
print('missed', miss[:20], len(miss), file=sys.stderr)
print('leftover', [x['text'] for x in lines[j:]][:10], file=sys.stderr)

nob=[k for k,v in out.items() if not v['box']]; print('no box', len(nob), nob[:10], file=sys.stderr)
ids=list(out); leaves=[i for i in ids if not any(j.startswith(i+'.') for j in ids)]
print('dateable items', len(leaves), file=sys.stderr)
pos={i:[out[i]['page'],out[i]['box'][0],out[i]['box'][1],out[i]['box'][3]] for i in leaves}
json.dump(pos, open('forms/narm-form201-2025-06.positions.json','w'), separators=(',',':'))
