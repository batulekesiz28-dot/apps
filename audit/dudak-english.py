"""İngilizce sözlük ve ikili kelime sıklıkları. Python 3.10+.
python3 audit/dudak-english.py eng_sentences_CC0.tsv.bz2 cmudict.dict > apps/dudak/en.json
Kaynaklar ve lisanslar apps/dudak/CLAUDE.md ve CMUdict-LICENSE.txt içinde.
"""
import base64
import bz2
import collections
import json
import math
import re
import struct
import sys

words = collections.Counter()
pairs = collections.Counter()
with bz2.open(sys.argv[1], 'rt', encoding='utf8') as corpus:
    for line in corpus:
        sentence = re.findall("[a-z]+(?:'[a-z]+)?", line.split('\t')[2].lower())
        words.update(sentence)
        pairs.update(zip(sentence, sentence[1:]))

# Her komşuluk için iki kelime numarası ve log(1 + sıklık).
ids = {w: i for i, (w, _) in enumerate(words.most_common(65535))}
data = b''.join(struct.pack('<HHB', ids[a], ids[b], min(255, round(math.log1p(n)*24)))
                for (a, b), n in sorted(pairs.items()) if a in ids and b in ids)
sounds = {}
spellings = collections.defaultdict(list)
with open(sys.argv[2], encoding='utf8') as f:
    for line in f:
        w, *phones = line.split('#')[0].split()
        if not re.fullmatch('[a-z]+', w):
            continue
        key = tuple(re.sub('[012]', '', p) for p in phones)
        sounds[w] = key
        spellings[key].append(w)

# Ses yazımı ARPAbet. Tek ses farkı olan adaylar. Son ünsüzde
# ötümsüzleşmeyi kelime başına veya ortasına yayma.
initial = {'TH': ['T', 'S'], 'DH': ['D'], 'W': ['V'], 'IH': ['IY'], 'AE': ['EH']}
final = {'V': ['F'], 'Z': ['S'], 'G': ['K'], 'B': ['P'], 'D': ['T']}
choices = collections.defaultdict(list)
for target in ids:
    if target not in sounds or len(target) < 2 or words[target] < 6:
        continue
    seq = sounds[target]
    for i, phone in enumerate(seq):
        for other in initial.get(phone, []) + (final.get(phone, []) if i == len(seq)-1 else []):
            for src in spellings[seq[:i]+(other,)+seq[i+1:]]:
                if src == target or len(src)<2 or words[src] > 12*words[target]:
                    continue
                if phone not in ('TH', 'W', 'DH') and (len(src)<3 or words[target]<25):
                    continue
                if words[src] or words[target] >= 40:
                    choices[src].append(target)
# Sözcük parçası çözücüsünün üretebildiği sözlük dışı yazımlar.
for src, target in {'tink':'think', 'tenk':'thank', 'tanks':'thanks', 'vat':'what',
                    'vot':'what', 'ven':'when', 'vhere':'where', 'vhat':'what',
                    'vell':'well', 'vith':'with', 'vork':'work', 'vould':'would',
                    'dis':'this', 'dat':'that', 'dey':'they', 'ting':'thing',
                    'tings':'things', 'tree':'three', 'tirty':'thirty'}.items():
    if target not in choices[src]:
        choices[src].insert(0, target)
print(json.dumps(dict(source='Tatoeba English CC0, CMUdict (CMUdict-LICENSE.txt)',
                      words=' '.join(ids), pairs=base64.b64encode(data).decode(),
                      variants=choices), separators=(',', ':')))
