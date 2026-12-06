import json,re,sys
# kullanım: python3 tools/emoji-tr.py <cldr-annotations-modern/annotations> <emojibase-data paketi> apps/toplanti/chat.js apps/toplanti/emoji-tr.js
# (npm pack cldr-annotations-modern emojibase-data → aç)
eb=sys.argv[1]; ebd=sys.argv[2]; chat=sys.argv[3]; out=sys.argv[4]
ALL=[x for x in json.load(open(ebd+'/en/data.json')) if x.get('group')!=2 and x.get('version',99)<=15.1]
ENB={x['emoji']:x for x in ALL}
tr=json.load(open(eb+'/tr/annotations.json'))['annotations']['annotations']
en=json.load(open(eb+'/en/annotations.json'))['annotations']['annotations']
src=open(chat,encoding='utf-8').read()
m=re.search(r"const EMO=\[(.*?)\];\n",src,re.S)
emos=[]
for g in re.findall(r"\['[^']*','[^']*','([^']*)'\]",m.group(1)):
    for e in g.split(' '):
        if e and e not in emos: emos.append(e)
FOLD=str.maketrans({'ı':'i','ş':'s','ğ':'g','ü':'u','ö':'o','ç':'c','â':'a','î':'i','û':'u'})
def fold(s): return s.replace('I','ı').replace('İ','i').lower().translate(FOLD)
X={'😂':'lol xd kahkaha gulme komik','🤣':'lol xd kahkaha yerlere yatmak komik','💀':'oldum oldum gulmekten skull dead','😭':'aglama aglamak','❤️':'ask sevgi','🔥':'efsane yanıyor','👍':'tamam ok evet begen','👎':'hayir begenmedim','🙏':'lutfen tesekkurler rica','👏':'alkis bravo','🎉':'tebrikler kutlu olsun dogum gunu','🤔':'dusunuyorum hmm','😡':'sinirli kizgin','😍':'asik bayildim','🥺':'lutfen yalvarma','😎':'havali','🤡':'palyaco clown','🗿':'moai','🫡':'selam asker','👀':'bakiyorum goz','💯':'yuz tam','✅':'tamam tik onay','❌':'hayir iptal yanlis','😴':'uyku uyumak','🤮':'igrenc kusma','🥳':'parti kutlama dogum gunu'}
D={}
miss=0
for e in emos+[x['emoji'] for x in ALL if x['emoji'] not in emos]:
    k=e.replace('️','')
    a=tr.get(k) or tr.get(e); b=en.get(k) or en.get(e)
    words=[]
    for x in (a,b):
        if x: words+= x.get('tts',[])+x.get('default',[])
    z=ENB.get(e)
    if z: words+=[z.get('label','')]+z.get('tags',[])
    if X.get(e): words.append(X[e])
    if not words: miss+=1; continue
    s=' '.join(dict.fromkeys(fold(w) for w in words))
    D[e]=s
js='/* Emoji arama sözlüğü (Türkçe + İngilizce, Unicode CLDR açıklamaları; aksansız küçük harf). Üretildi: tools/emoji-tr.py */\nwindow.EMOTR='+json.dumps(D,ensure_ascii=False,separators=(',',':'))+';\n'
open(out,'w',encoding='utf-8').write(js)
print(len(emos),len(D),miss,len(js.encode()))
