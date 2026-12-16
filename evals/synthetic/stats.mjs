import {readFile} from 'node:fs/promises';
const rows=[];
for(const file of process.argv.slice(2)){
  const content=await readFile(file,'utf8');
  rows.push(...content.trim().split(/\r?\n/).map(line=>JSON.parse(line)));
}
if(!rows.length) throw Error('Provide one or more live JSONL result files');
const matrix={approve:{approve:0,changes:0},changes:{approve:0,changes:0}};
let missing=0,credits=0,tokens=0,seconds=0,known=true;
for(const r of rows){
  if(r.status!=='completed'||!['approve','changes'].includes(r.actual)) missing++;
  else matrix[r.expected][r.actual]++;
  seconds+=r.seconds;
  const u=r.usage?.[0];
  const count=v=>Number.isSafeInteger(v)&&v>=0;
  if(!r.tokensKnown || r.usage?.length!==1 || u.model!=='gpt-5.6-terra' ||
      ![u.inputTokens,u.outputTokens,u.cachedInputTokens].every(count) || u.cachedInputTokens>u.inputTokens ||
      u.inputTokens+u.outputTokens!==r.tokens) {known=false;continue;}
  tokens+=r.tokens;
  // Cached individual rates from the MARS evaluation snapshot dated 2026-12-13.
  credits+=((u.inputTokens-u.cachedInputTokens)*50+u.cachedInputTokens*5+u.outputTokens*300)/1e6;
}
console.table(matrix);
console.log({attempts:rows.length,distinct:new Set(rows.map(r=>r.task)).size,
  correct:matrix.approve.approve+matrix.changes.changes,missed:matrix.changes.approve,
  falseAlarms:matrix.approve.changes,missing,meanSeconds:+(seconds/rows.length).toFixed(2),
  tokens:known?tokens:null,estimatedCredits:known?+credits.toFixed(6):null});
