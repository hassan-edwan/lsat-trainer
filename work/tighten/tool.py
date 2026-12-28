"""Tightening tool: cut whole sentences from a reading without retyping it.

  python3 work/tighten/tool.py show <id>
      Prints the reading with every sentence numbered P.S (paragraph.sentence). Headings and the :::words block
      are shown with an X tag and cannot be cut.
  python3 work/tighten/tool.py apply <id>
      Reads work/tighten/cuts/<id>.json:
        {"cut": ["3.2", "3.3", "7"],                      # sentence P.S, or a whole paragraph P
         "edits": [{"old": "...", "new": "..."}],         # small exact replacements in the new text (joins, figures)
         "qedits": [{"old": "...", "new": "..."}]}        # exact replacements in the questions' JSON text
      Writes work/tighten/out/<id>.json ({"text","questions"}) and checks:
        - every phrase the questions quote that was in the old text is still in the new text
        - every edit's old string occurred exactly once
      Prints old and new word counts and any problems. Re-run after fixing cuts.json.
"""
import json, re, sys, os

BANK = '/tmp/tighten-orig.json'
if not os.path.exists(BANK):
    # The bank as it was before the tightening pass (commit 842aa2d). Always cut from this, never from the live
    # bank, so re-running apply on an already shipped reading cannot cut it twice.
    os.system(f'git show 842aa2d:public/samples/deep-readings.json > {BANK}')
SPLIT = re.compile(r'(?<=[.!?])(?:["\u201d\u2019\')\]]*)(\s+)(?=[A-Z"\u201c\u2018\'(\[])')


def load(rid):
    d = json.load(open(BANK))
    for s in d['tests'][0]['sections']:
        for p in s['passages']:
            if p['id'] == rid:
                return s, p
    sys.exit(f'no reading {rid}')


def units(text):
    """Paragraphs as lists of [sentence, separator] pairs; protected paragraphs are single units."""
    paras = re.split(r'\n\n', text)
    out, inwords = [], False
    for para in paras:
        if para.lstrip().startswith(':::words'):
            inwords = True
        prot = inwords or para.startswith('#')
        if inwords and para.rstrip().split('\n')[-1].strip() == ':::':
            inwords = False
        if prot:
            out.append(('X', [[para, '']]))
            continue
        parts, pos = [], 0
        for m in SPLIT.finditer(para):
            parts.append([para[pos:m.start(1)], m.group(1)])
            pos = m.end(1)
        parts.append([para[pos:], ''])
        out.append(('P', parts))
    return out


def quotes(questions):
    q = json.dumps(questions, ensure_ascii=False)
    return set(re.findall(r"['\u2018\u201c]([^'\u2019\u201d\"]{10,}?)['\u2019\u201d]", q))


def main():
    cmd, rid = sys.argv[1], sys.argv[2]
    s, p = load(rid)
    us = units(p['text'])
    if cmd == 'show':
        for i, (kind, parts) in enumerate(us, 1):
            if kind == 'X':
                print(f'[{i} X] {parts[0][0][:200]}\n')
                continue
            for j, (sent, _) in enumerate(parts, 1):
                print(f'[{i}.{j}] {sent}')
            print()
        print('WORDS', len(p['text'].split()))
        return
    c = json.load(open(f'work/tighten/cuts/{rid}.json'))
    cut = set(c.get('cut', []))
    problems = []
    paras = []
    for i, (kind, parts) in enumerate(us, 1):
        if kind == 'X':
            if str(i) in cut:
                problems.append(f'paragraph {i} is protected and was not cut')
            paras.append(parts[0][0])
            continue
        if str(i) in cut:
            continue
        kept = [(t, sep) for j, (t, sep) in enumerate(parts, 1) if f'{i}.{j}' not in cut]
        if kept:
            txt = ''.join(t + (sep if k < len(kept) - 1 else '') for k, (t, sep) in enumerate(kept))
            paras.append(txt.rstrip())
    new = '\n\n'.join(paras)
    for e in c.get('edits', []):
        n = new.count(e['old'])
        if n != 1:
            problems.append(f'edit not found exactly once ({n}): {e["old"][:60]}')
        else:
            new = new.replace(e['old'], e['new'])
    qs = json.dumps(s['questions'], ensure_ascii=False)
    # Fixed repairs to the original questions (e.g. arguments the build had dropped), applied before the writer's own.
    pf = 'work/tighten/qpatch.json'
    for e in (json.load(open(pf)).get(rid, []) if os.path.exists(pf) else []):
        if qs.count(e['old']) != 1:
            problems.append(f'qpatch not found exactly once: {e["old"][:60]}')
        qs = qs.replace(e['old'], e['new'], 1)
    for e in c.get('qedits', []):
        n = qs.count(e['old'])
        if n != 1:
            problems.append(f'qedit not found exactly once ({n}): {e["old"][:60]}')
        else:
            qs = qs.replace(e['old'], e['new'])
    questions = json.loads(qs)
    for q in quotes(questions):
        if q in p['text'] and q not in new:
            problems.append(f'question quote lost: {q[:70]}')
    os.makedirs('work/tighten/out', exist_ok=True)
    json.dump({'text': new, 'questions': questions}, open(f'work/tighten/out/{rid}.json', 'w'), ensure_ascii=False)
    print(f'{rid}: {len(p["text"].split())} -> {len(new.split())} words ({100 - 100 * len(new.split()) // len(p["text"].split())}% cut)')
    for pr in problems:
        print('PROBLEM', pr)
    if not problems:
        print('OK')


main()
