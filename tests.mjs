import assert from 'node:assert/strict'
import {parse,group,localGroups,rank,schedule} from './src/engine.js'
import {demo} from './src/sample.js'
const questions=parse(['Time: 2 Hours','Q1. Define the sampling theorem. [5 Marks]','2) Explain the working of a','JK flip flop. (10M)','3. What is a K-map? [2]'])
assert.deepEqual(questions.map(x=>x.marks),[5,10,2])
const batch=[...questions.map(q=>({...q,paper:0})),{...questions[0],paper:1}]
const results=rank({groups:group(batch,localGroups(batch))})
assert.equal(results[0].count,2)
assert.equal(results[0].marks,10)
assert.equal(results[0].items[0].repeat,true)
assert.equal(rank(demo)[0].count,5)
assert.equal(demo.groups.flatMap(g=>g.items).length,20)
for(let day of schedule(rank(demo),3,45))assert.equal(day.reduce((a,b)=>a+b.mins,0),45)
console.log('Parser, grouping, source counts, marks, sample and scheduling passed.')
