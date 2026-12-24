"""Voice-pass kit. Run from the repo root.
  python3 voice-kit/kit.py extract <ids...>   write voice-kit/work/in/<id>.json from the live bundle
  python3 voice-kit/kit.py check <ids...>     check voice-kit/work/out/<id>.json edits (changes nothing)
  python3 voice-kit/kit.py apply <ids...>     check, then write passing edits into public/samples/deep-readings.json
  python3 voice-kit/kit.py next               print the next batch in batches.txt not listed in done.txt
"""
import json, re, os, sys
BANNED = [r"\bHold on to\b", r"\bhold on to that\b", r"\bNotice\b", r"\bnotice (that|what|how|the)\b", r"\bHere is (the|where|what|how)\b",
  r"\bIt is worth\b", r"\bit is worth\b", r"\bturns out\b", r"\bIn other words\b", r"\bin other words\b", r"\bThis is where\b",
  r"\bWhat matters\b(?![^‘'\"]*['’\"])", r"\bThe answer is\b", r"\bThe point is\b", r"\bNote that\b", r"\bKeep in mind\b", r"\bPut simply\b",
  r"\bLet us\b(?![^\"]*\")", r"\bRemember (that|this)\b", r"\bwhen we reach\b", r"\bcarry forward\b", r"\bthis reading's debate\b",
  r"\bthe first side of\b", r"\bthe second side of\b", r"\bnot just\b", r"\bnot merely\b", r"\bnot simply\b"]
BANNED_RE = re.compile('|'.join(BANNED))
def paras(text):
    """Split into paragraphs, marking heading and ::: block paragraphs as fixed."""
    out, block = [], False
    for p in text.split('\n\n'):
        s = p.strip()
        fixed = block or s.startswith('## ') or s.startswith(':::')
        if s.startswith(':::') and not s.rstrip().endswith(':::') or (s.startswith(':::') and s.count('\n') == 0 and s != ':::'):
            block = True
        if block and (s.endswith('\n:::') or s == ':::' or s.endswith(':::') and not s.startswith(':::')):
            block = False
        if s.startswith(':::') and '\n:::' in s: block = False
        out.append({'text': p, 'fixed': fixed})
    return out
QUOTE_RE = re.compile(r'"[^"\n]{1,}"|“[^”]{1,}”|‘[^’]{3,}’|[\u0600-\u06FF][\u0600-\u06FF\s،؛:.!؟()\-«»]{2,}[\u0600-\u06FF]|[\u4e00-\u9fff][\u4e00-\u9fff，；。！？、]{1,}|[\u0370-\u03FF\u1F00-\u1FFF][\u0370-\u03FF\u1F00-\u1FFF\s,.;·]{2,}')
NUM_RE = re.compile(r'\b\d[\d,.]*\b')

AI_TELLS = re.compile(r"\b(delve|delves|tapestry|testament to|underscores|nuanced|landscape of|in essence|ultimately|it's important to|crucially|a rich|vibrant|navigat(e|es|ing) the|realm)\b", re.I)
BUNDLE = 'public/samples/deep-readings.json'
W = 'voice-kit/work'

def load():
    b = json.load(open(BUNDLE)); return b, {s['id']: s for s in b['tests'][0]['sections']}

def extract(ids):
    os.makedirs(W + '/in', exist_ok=True); os.makedirs(W + '/out', exist_ok=True)
    _, secs = load()
    for rid in ids:
        s = secs[rid]; p = s['passages'][0]; ps = paras(p['text'])
        prose = [i for i, x in enumerate(ps) if not x['fixed']]
        role = {i: 'body' for i in prose}
        for i in prose[:3]: role[i] = 'opening'
        for i in prose[-2:]: role[i] = 'ending'
        out = {'id': rid, 'title': p['title'], 'paras': [{'i': i, 'role': role.get(i, 'fixed'), 'text': x['text']} for i, x in enumerate(ps)],
               'questions': [{'n': n, 'stem': q.get('stem'), 'stimulus': q.get('stimulus'), 'choices': q.get('choices'), 'answer': q.get('answer')} for n, q in enumerate(s['questions'])]}
        json.dump(out, open(f'{W}/in/{rid}.json', 'w'), ensure_ascii=False, indent=1)
    print(len(ids), 'extracted')

def run(ids, dry):
    b, secs = load(); bad_total = 0
    for rid in ids:
        outp = f'{W}/out/{rid}.json'; inp = f'{W}/in/{rid}.json'
        if not os.path.exists(outp) or not os.path.exists(inp): print(rid, 'NO OUTPUT'); bad_total += 1; continue
        d = secs[rid]; e = json.load(open(outp))
        p = d['passages'][0]; ps = paras(p['text']); full = p['text']
        allowed = {x['i']: x['role'] for x in json.load(open(inp))['paras'] if x['role'] != 'fixed'}
        if [x['text'] for x in json.load(open(inp))['paras']] != [x['text'] for x in ps]:
            print(rid, 'REJECTED'); print('    the live reading changed since extract: re-extract and redo'); bad_total += 1; continue
        probs = []
        new = [x['text'] for x in ps]
        for ed in e.get('edits', []):
            i, t = ed['i'], ed['text']
            if i not in allowed: probs.append(f'para {i} not offered'); continue
            old = ps[i]['text']
            if t.strip() == '' and allowed[i] != 'opening': probs.append(f'para {i}: only opening paragraphs may be deleted')
            if QUOTE_RE.sub('', t).count(';') > 2: probs.append(f'para {i}: more than two semicolons')
            for q in QUOTE_RE.findall(t):
                if q not in full: probs.append(f'para {i}: quote not in original: {q[:70]}')
            for n in NUM_RE.findall(t):
                if n not in full: probs.append(f'para {i}: new number {n}')
            m = BANNED_RE.search(QUOTE_RE.sub('', t)) or AI_TELLS.search(QUOTE_RE.sub('', t))
            if m: probs.append(f'para {i}: banned phrase "{m.group(0)}"')
            if '::: ' in t or t.lstrip().startswith(':::') or '\n## ' in t: probs.append(f'para {i}: block/heading syntax')
            new[i] = t
        # quotes dropped from edited paragraphs must survive elsewhere unless they were in an opening paragraph
        for ed in e.get('edits', []):
            i = ed['i']
            if i not in allowed: continue
            for q in QUOTE_RE.findall(ps[i]['text']):
                if q not in '\n\n'.join(new) and allowed[i] != 'opening':
                    probs.append(f'para {i}: dropped quote {q[:60]}')
        newtext = '\n\n'.join(x for x in new if x.strip() != '')
        left = [m.group(0) for j, x in enumerate(new) if j in allowed for m in BANNED_RE.finditer(QUOTE_RE.sub('', x))]
        if left: probs.append(f'banned left: {sorted(set(left))[:6]}')
        qs = d['questions']
        for qe in e.get('questions', []):
            n = qe['n']
            if n >= len(qs): probs.append(f'question {n} missing'); continue
            if 'choices' in qe and len(qe['choices']) != len(qs[n]['choices']): probs.append(f'question {n}: choice count changed')
            if 'answer' in qe: probs.append(f'question {n}: answer letter may not change')
        words_old, words_new = len(full.split()), len(newtext.split())
        if words_new > words_old + 250: probs.append(f'longer by {words_new - words_old} words')
        if words_new < words_old - 900: probs.append(f'shorter by {words_old - words_new} words')
        if probs:
            bad_total += 1; print(rid, 'REJECTED'); [print('   ', x) for x in probs[:12]]; continue
        if not dry:
            p['text'] = newtext
            for qe in e.get('questions', []):
                for k in ('stem', 'stimulus', 'choices'):
                    if k in qe: qs[qe['n']][k] = qe[k]
        print(rid, 'ok', f'{words_old}->{words_new} words', f"{len(e.get('edits', []))} paras, {len(e.get('questions', []))} questions")
    if not dry and bad_total == 0: json.dump(b, open(BUNDLE, 'w'), ensure_ascii=False)
    print('rejected', bad_total)
    return bad_total

if __name__ == '__main__':
    cmd, ids = sys.argv[1], sys.argv[2:]
    if cmd == 'extract': extract(ids)
    elif cmd == 'check': sys.exit(1 if run(ids, True) else 0)
    elif cmd == 'apply': sys.exit(1 if run(ids, False) else 0)
    elif cmd == 'next':
        done = set(open('voice-kit/done.txt').read().split())
        for line in open('voice-kit/batches.txt'):
            name = line.split()[0]
            if name not in done: print(line.strip()); break
        else: print('ALL DONE')
