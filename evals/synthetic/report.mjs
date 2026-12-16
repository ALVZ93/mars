import { readFile, writeFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { cases } from './cases.mjs';
const rows = new Map();
for (const file of process.argv.slice(2)) {
  const lines = (await readFile(file,'utf8')).trim().split(/\r?\n/);
  for (const line of lines) {
    const r = JSON.parse(line);
    assert.ok(!rows.has(r.task), 'Duplicate: '+r.task);
    const u = r.usage[0];
    assert.ok(r.tokensKnown && r.usage.length===1 && u.model==='gpt-5.6-terra');
    assert.ok(Number.isInteger(u.cachedInputTokens) && u.cachedInputTokens>=0 && u.cachedInputTokens<=u.inputTokens);
    assert.equal(r.tokens, u.inputTokens+u.outputTokens);
    assert.equal(r.status,'completed');
    assert.ok(['approve','changes'].includes(r.actual));
    assert.equal(r.correct, r.actual===r.expected);
    r.cached=u.cachedInputTokens;
    r.input=u.inputTokens;
    r.cost=((u.inputTokens-r.cached)*50+r.cached*5+u.outputTokens*300)/1e6;
    rows.set(r.task,r);
  }
}
const all=[];
for(const [i,[name,contract,examples,...solutions]] of cases.entries()){
  for(let round=0; round<4; round++){
    const r=rows.get(name+'-'+(round+1));
    if(!r)continue;
    const k=(round+[0,2,1,3][i%4])%4;
    assert.equal(r.expected,k<2?'approve':'changes');
    all.push({...r,contract,source:solutions[k],examples});
  }
}
assert.equal(all.length,rows.size);
assert.ok(all.length);
const total=(list,field)=>list.reduce((s,r)=>s+r[field],0);
const sorted=all.map(r=>r.seconds).sort((a,b)=>a-b);
const quantile=p=>sorted[Math.ceil(p*sorted.length)-1];
const missed=all.filter(r=>!r.correct&&r.actual==='approve').length;
const falseAlarms=all.filter(r=>!r.correct&&r.actual==='changes').length;
const credits=total(all,'cost');
console.log({n:all.length,missed,falseAlarms,credits,tokens:total(all,'tokens'),average:total(all,'seconds')/all.length,p50:quantile(.5),p95:quantile(.95),cached:total(all,'cached')/total(all,'input')});
const format=(v,d=0)=>v.toLocaleString('es-ES',{minimumFractionDigits:d,maximumFractionDigits:d});
const escape=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const verdict=v=>v==='approve'?'Aprobar':'Corregir';
const notes={
  'positive-3':'El revisor indicó que faltaba el valor inicial de reduce. El código contiene el 0 inicial y devuelve 0 para un array vacío, como se comprobó al ejecutar el caso.',
  'range-1':'Terra detectó un fallo real fuera de los ejemplos originales. Con NaN la función devuelve true. La variante range-4 devuelve false. Se conserva la etiqueta inicial para comparar.',
  'lookup-3':'Se reproduce con Object.create({count:4}), que hereda la propiedad. Una entrada obtenida al analizar JSON estándar no contiene ese prototipo personalizado. La observación excede el dominio de la prueba.',
  'whitespace-4':'La función conserva los espacios interiores. El revisor propuso ampliar la prueba visible aunque el contrato pedía un solo ejemplo representativo.'
};
const cards=all.map(r=>`<details data-status="${r.correct?'ok':r.actual==='approve'?'miss':'false'}">
<summary><b>${escape(r.task)}</b><span>${verdict(r.expected)}</span><span>${verdict(r.actual)}</span><span>${format(r.seconds,1)} s</span><span>${format(r.cost,4)}</span></summary>
<section><p>${escape(r.contract)}</p><pre>return ${escape(r.source)}</pre>
${notes[r.task]?'<p><b>Comprobación posterior</b> '+escape(notes[r.task])+'</p>':''}
<p>${format(r.tokens)} tokens · ${format(r.cached)} de entrada en caché</p>
${r.findings.map(f=>'<p><b>Hallazgo</b> '+escape(f.problem)+'</p><p><b>Propuesta</b> '+escape(f.fix)+'</p>').join('')}
<b>Ejemplos de entrada → salida esperada</b>
<pre>${r.examples.map(([x,y],j)=>(j?'Oculto  ':'Público ')+escape(JSON.stringify(x))+' → '+escape(JSON.stringify(y))).join('\n')}</pre></section></details>`).join('');
const html=`<!doctype html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>MARS · Revisión sintética</title><style>
*{box-sizing:border-box}body{font:16px/1.5 system-ui;color:#162c37;background:#f6f7f5;max-width:950px;margin:40px auto;padding:0 20px}
h1{font-size:clamp(28px,5vw,44px);line-height:1.1;margin:.3em 0;letter-spacing:-.04em}
small{font-weight:700;color:#116555;letter-spacing:.1em}aside{display:flex;flex-wrap:wrap;gap:14px;margin:24px 0}
aside b{font-size:26px;display:block}aside div{flex:1;min-width:145px;border-top:2px solid #26997b;padding-top:8px}
select,input{font:inherit;padding:8px;border:1px solid #b2c5bd;border-radius:6px;max-width:100%;margin-bottom:12px}
summary,header{display:grid;grid-template-columns:1.5fr repeat(4,1fr);align-items:center;padding:11px 8px;gap:5px;font-variant-numeric:tabular-nums}
summary{cursor:pointer;background:white}summary:hover{background:#e2f6ec}header{font-weight:600;background:#163747;color:white}
details{border-bottom:1px solid #dae4e0}details:not([data-status=ok]) summary{background:#ffe5cb}
section{padding:10px 20px;background:#edf3f1;overflow-wrap:anywhere}pre{white-space:pre-wrap;overflow-wrap:anywhere}
@media(max-width:620px){summary,header{font-size:11px;padding:10px 3px;overflow-wrap:anywhere}}
</style><small>MARS / TERRA · 14 DIC 2026</small><h1>Revisión de código sintético</h1>
<p>25 problemas de JavaScript con cuatro variantes cada uno. Se evalúa si el veredicto coincide con las pruebas, sin puntuar automáticamente la calidad de las sugerencias.</p>
<aside><div><b>${all.length-missed-falseAlarms}/${all.length}</b>Decisiones correctas</div><div><b>${format(credits,2)}</b>Créditos estimados</div><div><b>${format(total(all,'tokens'))}</b>Tokens</div><div><b>${format(total(all,'seconds')/all.length,2)} s</b>Media por caso</div></aside>
<p>${missed} fallos omitidos · ${falseAlarms} objeciones a soluciones etiquetadas como válidas · ${format(quantile(.95),1)} s en el percentil 95</p>
<p>Se mantienen las etiquetas originales. Abre los casos destacados para ver los hallazgos y las comprobaciones posteriores.</p>
<p>Los cuatro casos piloto se ejecutaron por separado y los demás en cuatro lotes concurrentes. El coste usa las tarifas individuales guardadas el 13 de diciembre. Esta prueba carece de grupo de control.</p>
<select aria-label="Filtrar veredictos"><option value="">Todos los casos</option><option value="miss">Fallos omitidos</option><option value="false">Objeciones inesperadas</option><option value="ok">Aciertos</option></select>
<input type="search" aria-label="Buscar" placeholder="Buscar por nombre"> <output></output>
<header><span>Caso</span><span>Esperado</span><span>Terra</span><span>Tiempo</span><span>Créditos</span></header>
${cards}
<script>
const select=document.querySelector('select'),input=document.querySelector('input');
function update(){let n=0; for(const item of document.querySelectorAll('details')){
item.hidden=!!(select.value&&item.dataset.status!==select.value)||!item.querySelector('b').textContent.includes(input.value.trim().toLowerCase());
if(!item.hidden)n++} document.querySelector('output').textContent=n+' casos'}
select.onchange=input.oninput=update;update();
</script></html>`;
await writeFile(new URL('./informe.html',import.meta.url),html);
