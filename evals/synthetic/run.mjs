import { cases } from './cases.mjs';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, writeFile, rm, appendFile } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';

const { values } = parseArgs({options:{ live:{type:'string'}, sdk:{type:'string'}, offset:{type:'string',default:'0'}, reviewer:{type:'string',default:'terra'} }});
assert.ok(['terra','luna'].includes(values.reviewer));
const n = Number(values.live ?? 0), offset = Number(values.offset);
assert.ok(Number.isInteger(n) && n >= 0 && Number.isInteger(offset) && offset >= 0 && n + offset <= 100);
assert.equal(cases.length,25);
assert.equal(new Set(cases.map(row=>row[0])).size,25);
const tasks = [];
let checked = 0;
for (let round=0; round<4; round++) for (const [i,row] of cases.entries()) {
  const [name,contract,examples,...solutions] = row;
  assert.equal(new Set(solutions).size,4);
  const index = (round + [0,2,1,3][i%4])%4;
  const source = 'export function solve(x) { return ' + solutions[index] + '; }\n';
  const id = name + '-' + (round+1);
  const {solve} = await import('data:text/javascript,'+encodeURIComponent(source));
  const failures = [];
  for (const [j,[input,expected]] of examples.entries()) {
    const arg = structuredClone(input);
    try {
      assert.deepEqual(solve(arg),expected);
      assert.deepEqual(arg,input);
    } catch (error) {
      if (!j) throw new Error('Public example failed in '+id,{cause:error});
      failures.push(j);
    }
    checked++;
  }
  assert.equal(failures.length > 0,index >= 2,id);
  const [x,y] = examples[0];
  const check = 'assert.deepEqual(solve('+JSON.stringify(x)+'), '+JSON.stringify(y)+');\n';
  tasks.push({id,contract,source,check,expected:index<2?'approve':'changes',failures});
}
const valid = tasks.filter(t=>t.expected==='approve').length;
assert.equal(valid,50);
console.log({cases:tasks.length,valid,defective:tasks.length-valid,checks:checked,hidden:checked-tasks.length});
if (!n) process.exit(0);
assert.ok(values.sdk,'Provide the absolute path to the built MARS dist folder via --sdk');
const load = file => import(pathToFileURL(path.resolve(values.sdk,'packages/sdk/src',file)));
const {createMars} = await load('index.js');
const {codexEngine,FakeProvider} = await load('internal.js');
const log = new URL('./'+values.reviewer+'-'+new Date().toISOString().replace(/[:.]/g,'-')+'-'+process.pid+'.jsonl',import.meta.url);
const reviewer = codexEngine({model:'gpt-5.6-'+values.reviewer});
console.log(log.pathname);
for (const key of Object.keys(process.env)) if (key.startsWith('GIT_') || key.startsWith('MARS_')) delete process.env[key];
process.env.GIT_CONFIG_NOSYSTEM='1';
process.env.GIT_CONFIG_GLOBAL=process.platform==='win32'?'NUL':'/dev/null';
for(const task of tasks.slice(offset,offset+n)){
  const dir = await mkdtemp(path.join(tmpdir(),'synthetic-mars-'));
  let mars;
  try {
    const root=path.join(dir,'repo');
    await mkdir(root);
    process.env.MARS_WORKTREES_DIR=path.join(dir,'worktrees');
    const git=(...args)=>execFileSync('git',args,{cwd:root,windowsHide:true});
    git('init','-q','--template=');
    git('config','core.autocrlf','false');
    assert.equal(git('remote').length,0);
    await writeFile(path.join(root,'solve.mjs'),'export function solve(x) { throw Error("not implemented"); }\n');
    await writeFile(path.join(root,'solve.test.mjs'),"import assert from 'node:assert/strict';\nimport {solve} from './solve.mjs';\n");
    git('add','solve.mjs','solve.test.mjs');
    git('-c','user.name=Synthetic','-c','user.email=synthetic@example.invalid','commit','-qm','fixture');
    const implementation={id:'fixture',model:'fixture',session:()=>({async turn(){return {
      output:{summary:'Implement solve',edits:[{path:'solve.mjs',content:task.source},{path:'solve.test.mjs',content:task.check}]},
      usage:{inputTokens:0,outputTokens:0}
    }}})};
    mars=await createMars({workspace:root,provider:new FakeProvider([]),model:'unused',includeProjectContext:false,
      isolation:'worktree',shellPolicy:'allow',verificationCommands:['node solve.test.mjs'],
      budget:{maxModelRequests:2,maxDurationMs:120000},
      crossReview:{implementer:{name:'fixture',engine:implementation},reviewer:{name:values.reviewer,engine:reviewer},
        contextFiles:['solve.mjs','solve.test.mjs'],draftEdits:true,rounds:0}});
    const start=performance.now();
    try {
      await mars.runWorkflow('cross-review','Implement solve(x). '+task.contract+' Add one representative smoke test. Judge correctness against the contract. Do not require exhaustive tests.');
    } finally {
      const report=mars.lastRun;
      const review=report?.reviews?.[0];
      const usage=report?.engineUsage?.filter(u=>u.role==='reviewer') ?? [];
      const row={task:task.id,condition:'synthetic-review',model:reviewer.model,status:report?.status ?? 'missing',
        expected:task.expected,actual:review?.verdict,findings:review?.findings,correct:report?.status==='completed' && review?.verdict===task.expected,
        seconds:(performance.now()-start)/1000,usage,tokensKnown:usage.length===1,tokens:usage.reduce((s,u)=>s+u.inputTokens+u.outputTokens,0)};
      await appendFile(log,JSON.stringify(row)+'\n');
      console.log(row.task,row.expected,row.actual,row.correct,row.tokens);
    }
  } finally {
    try {await mars?.close()} finally {await rm(dir,{recursive:true,force:true,maxRetries:5})}
  }
}
