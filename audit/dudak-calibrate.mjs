/* node audit/dudak-calibrate.mjs egitim.json
   Python 3, NumPy ve scikit-learn gerekir. Her satır için JSON dizisinde
   {label: kelime, n: kare sayısı, vector: phrases.vector çıktısı}.
   Test bölümü bu dosyaya dahil edilmez. */
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {match} from '../apps/dudak/phrases.mjs';
const samples=JSON.parse(readFileSync(process.argv[2],'utf8'));
const labels='blue green red white now please soon again lay bin by at in with'.split(' ');
const data=[];
for(const count of [3,6,10,14]){
  for(let start=0;start<9;start+=3){
    const enrolled=new Set();
    const words=labels.slice(0,count).map(text=>{
      const rows=samples.filter(x=>x.label===text).slice(start,start+3);
      if(rows.length<3)throw Error('Eksik örnekler — '+text);
      rows.forEach(r=>enrolled.add(r));
      return {text,vectors:rows.map(r=>r.vector),mean:rows.reduce((n,r)=>n+r.n,0)/3};
    });
    for(const x of samples){
      if(enrolled.has(x))continue;
      const h=match(x.vector,words);
      if(!h)throw Error('Bozuk hareket örneği');
      data.push([Math.log(count),h.score,h.gap,Math.abs(Math.log(h.word.mean/x.n)),Number(h.word.text===x.label)]);
    }
  }
}
execFileSync('python3',['-c',`
import json, sys
import numpy as np
from sklearn.linear_model import LogisticRegression
a = np.array(json.load(sys.stdin))
model = LogisticRegression(C=5).fit(a[:, :4], a[:, 4])
print("Katsayılar", model.coef_[0], "sabit", model.intercept_[0])
`],{input:JSON.stringify(data),stdio:['pipe','inherit','inherit']});
