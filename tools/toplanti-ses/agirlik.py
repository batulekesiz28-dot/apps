#!/usr/bin/env python3
"""NVIDIA Real-time RE-USE ağırlıkları → uygulamanın okuduğu küçük dosya (f16). ses.c `load` ile AYNI sıra.
   python3 agirlik.py model.safetensors [katman=4] [çıktı]   (model: huggingface.co/nvidia/Real-time_RE-USE)
   Dosya: u32 başlık boyu, JSON {L,u:{birim:[f16 başlangıcı, sayı]}}, sonra f16'lar."""
import json,struct,sys,os
import numpy as np
src=sys.argv[1];L=int(sys.argv[2]) if len(sys.argv)>2 else 4
out=sys.argv[3] if len(sys.argv)>3 else os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../apps/toplanti/vendor/ses/model.bin')
raw=open(src,'rb').read();n=struct.unpack('<Q',raw[:8])[0];hd=json.loads(raw[8:8+n]);base=8+n
def T(k):
    a,b=hd[k]['data_offsets'];assert hd[k]['dtype']=='F32';return np.frombuffer(raw[base+a:base+b],'<f4')
nrm=lambda p,q:[p+'.norm.weight',p+'.norm.bias',q+'.weight']
def dense(p):
    r=[]
    for i in range(4):b=f'{p}.dense_block.{i}';r+=[b+'.1.weight',b+'.1.bias']+nrm(b+'.2',b+'.3')
    return r
def mamba(p):return [p+x for x in ('.A_log','.D','.conv1d.bias','.conv1d.weight','.dt_proj.bias','.dt_proj.weight','.in_proj.weight','.out_proj.weight','.x_proj.weight')]
def proj(p):return [p+'.output_proj.weight',p+'.output_proj.bias',p+'.norm.weight',p+'.norm.bias']
e='dense_encoder';U={0:[e+'.dense_conv_1_1.0.weight',e+'.dense_conv_1_1.0.bias']+nrm(e+'.dense_conv_1_1.1',e+'.dense_conv_1_1.2')+dense(e+'.dense_block')+[e+'.dense_conv_2.0.weight',e+'.dense_conv_2.0.bias']+nrm(e+'.dense_conv_2.1',e+'.dense_conv_2.2')}
for i in range(L):
    t=f'TSMamba.{i}.time_mamba';f=f'TSMamba.{i}.freq_mamba'
    U[i+1]=mamba(t+'.forward_blocks')+proj(t)+mamba(f+'.forward_blocks')+mamba(f+'.backward_blocks')+proj(f)
for j,(nm,hs) in enumerate((('mask_decoder_list',['final_conv']),('phase_decoder_list',['phase_conv_r','phase_conv_i']))):
    d=f'{nm}.{L-1}';U[100+j]=dense(d+'.dense_block')
    for c in ('up_conv1','up_conv2'):U[100+j]+=[f'{d}.{c}.0.conv.weight',f'{d}.{c}.0.conv.bias']+nrm(f'{d}.{c}.1',f'{d}.{c}.2')
    for h in hs:U[100+j]+=[f'{d}.{h}.weight',f'{d}.{h}.bias']
idx={};parts=[];at=0
for u,ks in U.items():
    a=np.concatenate([T(k) for k in ks]).astype('<f2');assert np.isfinite(a).all();idx[u]=[at,len(a)];at+=len(a);parts.append(a)
h=json.dumps({'L':L,'u':idx}).encode();h+=b' '*((-len(h)-4)%16)
os.makedirs(os.path.dirname(os.path.abspath(out)),exist_ok=True)
open(out,'wb').write(struct.pack('<I',len(h))+h+np.concatenate(parts).tobytes());print(out,os.path.getsize(out),'bayt',L,'katman')
