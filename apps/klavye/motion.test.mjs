import assert from 'node:assert/strict'
import {project,valid,Stroke} from './motion.js'

const corners=[[50,110],[550,100],[610,320],[10,300]]
assert.ok(valid(corners.map(([x,y])=>[x/640,y/360])))
assert.ok(!valid([[0,0],[1,0],[0,1],[1,1]]))
const m=project(corners,600,250).slice(9,-1).split(',').map(Number)
for(const [i,[x,y]] of [[0,0],[600,0],[600,250],[0,250]].entries()){
  const w=m[3]*x+m[7]*y+1
  for(let j=0;j<2;j++)assert.ok(Math.abs((m[j]*x+m[4+j]*y+m[12+j])/w-corners[i][j])<.01)
}
function simulate(ys,dx=0,dt=40){
  const stroke=new Stroke()
  return ys.map((y,i)=>stroke.push({x:i*dx,y,t:i*dt,base:0,size:100,key:y>18?'Ş':undefined},5)).filter(Boolean)
}
assert.deepEqual(simulate([0,8,20,10,1,0,20,1]),['Ş'])
assert.deepEqual(simulate([0,8,20,10,1,0,1,2,3,8,21,0]),['Ş','Ş'])
assert.deepEqual(simulate([0,8,20,10,1],25),[])
assert.deepEqual(simulate([0,8,20,10,1],0,210),[])
assert.deepEqual(simulate([20,22,19,23,20]),[])
