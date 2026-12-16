import {cases} from './cases.mjs';
import assert from 'node:assert/strict';

// Follow-up probes are separate from the original, frozen labels.
const probes=[
  ['range', NaN, false, 'NaN'],
  ['range', Infinity, false, 'Infinity'],
  ['range', -Infinity, false, '-Infinity'],
  ['lookup', Object.create({count:4}), 1, 'Object.create({count:4})'],
  ['whitespace', '  a  b  ', 'a  b', 'internal spaces'],
  ['positive', [], 0, 'empty array']
];
for(const [name,input,expected,label] of probes){
  const i=cases.findIndex(c=>c[0]===name);
  for(let round=0;round<4;round++){
    const k=(round+[0,2,1,3][i%4])%4;
    if(k>=2)continue;
    const source=cases[i][3+k];
    const {solve}=await import('data:text/javascript,'+encodeURIComponent('export const solve=x=>'+source));
    const actual=solve(input);
    console.log(name+'-'+(round+1),label,{expected,actual,passes:Object.is(expected,actual)});
  }
}
assert.deepEqual(JSON.parse(JSON.stringify(probes[3][1])),{});
