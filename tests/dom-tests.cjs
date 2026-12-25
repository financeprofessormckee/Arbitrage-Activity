'use strict';
// Integration tests without a browser. Install jsdom 30.1.2 as a development tool.
const assert = require('node:assert/strict');
const path = require('node:path');
const {JSDOM, VirtualConsole} = require('jsdom');
(async () => {
  const errors = [], virtualConsole = new VirtualConsole();
  virtualConsole.on('jsdomError', error => errors.push(error.message));
  const dom = await JSDOM.fromFile(path.resolve(__dirname, '../index.html'), {runScripts:'dangerously', resources:'usable', virtualConsole});
  const w = dom.window, d = w.document;
  try {
    if (d.readyState !== 'complete') await new Promise(resolve=>w.addEventListener('load',resolve,{once:true}));
    let checks = 0;
    const ok = (value,message) => {checks++;assert.ok(value,message);};
    const el = id=>d.getElementById(id), click=id=>el(id).click(), text=id=>el(id).textContent;
    const input = (id,value,type='input')=>{el(id).value=value;el(id).dispatchEvent(new w.Event(type,{bubbles:true}));};
    const rows = id=>el(id).tBodies[0].rows.length;
    const stateSnapshot = ()=>[text('balance'),text('profit'),text('ratio'),el('history-table').textContent].join('|');
    const ids = [...d.querySelectorAll('[id]')].map(n=>n.id);
    ok(ids.length === new Set(ids).size,'All element IDs are unique');
    for(const n of d.querySelectorAll('[aria-labelledby],[aria-describedby]')) {
      for(const id of (n.getAttribute('aria-labelledby')||n.getAttribute('aria-describedby')).split(/\s+/)) ok(!!el(id),'ARIA target exists: '+id);
    }
    ok(rows('quotes-table')===10,'All ten reciprocal pairs render');
    click('preview');ok(text('preview-summary').includes('120 grain'),'Default preview returns 120');
    click('execute');ok(text('balance').startsWith('120'),'Execute changes holdings once');
    ok(el('execute').disabled,'Execute invalidates preview');
    ok(d.activeElement===el('preview'),'Focus returns to usable preview control');
    click('reverse-route');click('preview');ok(text('preview-summary').includes('Losing'),'Reversing the route loses');
    input('amount','121');ok(el('execute').disabled,'Amount edits invalidate preview');
    const before=stateSnapshot();click('preview');
    ok(el('amount').getAttribute('aria-invalid')==='true','Budget error is associated with amount');
    ok(d.activeElement===el('amount'),'Invalid amount receives focus');
    ok(before===stateSnapshot(),'Invalid actions preserve results and history');
    click('restart');click('add-stop');click('add-stop');
    ok(el('add-stop').disabled,'Four-stop maximum enforced');
    ok(d.activeElement===el('stop-4'),'New stop receives focus');
    click('reverse-route');
    ok([...d.querySelectorAll('#route-selectors select')].map(n=>n.value).join(',')==='4,1,2,3','Four-stop route reverses without duplicate goods');
    click('remove-stop');ok(d.activeElement===el('stop-3'),'Remaining stop receives focus');
    click('prompt-gain');input('amount','50');click('preview-prompt');
    d.querySelector('input[value="inconsistent"]').click();click('check-prompt');
    ok(text('prompt-result').includes('exactly 100'),'Wrong-amount self-check is rejected');
    const answers={consistent:'reciprocal',gain:'inconsistent',reverse:'inverse',corrected:'correction',responsive:'shrinks'};
    for(const [id,answer] of Object.entries(answers)) {
      click('prompt-'+id);ok(el('prompt-'+id).getAttribute('aria-pressed')==='true','Selected exercise is exposed');
      click('preview-prompt');ok(text('prompt-preview-summary')===text('preview-summary'),'Local evidence agrees with trading preview');
      click('check-prompt');ok(text('prompt-result').includes('Choose an answer'),'Missing answer gives specific feedback');
      d.querySelector('input[value="'+answer+'"]').click();click('check-prompt');
      ok(text('prompt-result').startsWith('Self-check complete.'),'Self-check '+id+' completes');
      input('amount','50');ok(text('prompt-result')==='','Edits clear success');
      ok(!text('prompt-preview-summary').includes('multiplier'),'Edits clear local evidence');
    }
    input('scenario','opportunity','change');
    ok(el('prompt-panel').hidden,'Scenario change clears active prompt');
    const initial=stateSnapshot();click('reveal');
    ok(text('reveal-summary').includes('64 routes'),'Best-loop search explains its scope');
    ok(initial===stateSnapshot(),'Reveal never executes a trade');
    click('preview');
    if(el('explore-routes')) {
      ok(el('quote-matrix').querySelectorAll('td.in-route').length===3,'Matrix highlights all three directed legs');
      ok(text('rate-equation').includes('0.24 × 1.25 × 4'),'Rate expression matches the selected route');
      ok(text('result-return')==='120' && text('result-percent')==='+20%','Result card shows correct return and percentage');
      click('compare-scenarios');
      ok(rows('comparison-table')===4,'Compare includes three scenarios and reverse');
      const comparisonRows=[...el('comparison-table').tBodies[0].rows].map(tr=>[...tr.cells].map(n=>n.textContent));
      ok(comparisonRows.map(r=>r[2]).join(',')==='100,120,100,83.333333','Independent expected scenario returns');
      ok(initial===stateSnapshot(),'Comparison does not mutate trading state');
      ok(!el('fee-panel').hidden && text('fee-summary').includes('returns 102.885 grain') && text('fee-summary').includes('5.8964%'),'Fee comparison follows the preview');
      input('fee','0');ok(text('fee-summary').includes('returns 120 grain'),'Zero fee matches the fee-free loop');
      input('fee','100');ok(!el('fee-error').hidden && el('fee-scroll').hidden,'An impossible fee is explained');
      input('fee','5');ok(el('fee-error').hidden && initial===stateSnapshot(),'Fees never change trading state');
      click('explore-routes');ok(rows('explorer-table')===64,'Explorer includes every route');
      ok([...el('explorer-table').querySelectorAll('button')].every(b=>b.getAttribute('aria-label').startsWith(b.textContent+' ')),'Each explorer button name starts with its visible label (WCAG 2.5.3)');
      ok(text('explorer-summary').includes('15 profitable, 34 neutral, 15 losing'),'Explorer outcome counts are correct');
      input('route-filter','Profitable','change');ok(rows('explorer-table')===15,'Profitable filter shows all 15 gains');
      el('explorer-table').querySelector('button').click();
      ok(initial===stateSnapshot(),'Loading a route does not trade or reset balance');
      ok(el('execute').disabled && el('comparison-panel').hidden && el('fee-panel').hidden,'Loaded route invalidates preview and comparison');
      ok(d.activeElement===el('preview'),'Loaded route focuses preview');
      const current=()=>[...el('explorer-table').querySelectorAll('tr[aria-current="true"]')].map(tr=>tr.cells[0].textContent);
      ok(!el('explorer-panel').hidden && el('route-filter').value==='Profitable','Explorer stays open with its filter after loading a route');
      const firstRow=el('explorer-table').tBodies[0].rows[0].cells[0].textContent;
      ok(current().length===1 && current()[0]===firstRow,'Loaded route is marked in the explorer');
      const loaded=current()[0];
      click('preview');ok(!el('explorer-panel').hidden && current()[0]===loaded,'Previewing keeps the explorer and its marker');
      click('reverse-route');ok(current().length===0,'Editing the route moves the marker off the loaded row');
      click('reverse-route');click('preview');click('execute');ok(!el('download-history').disabled,'Executed history is exportable');
      ok(!el('explorer-panel').hidden,'Executing a loop keeps the explorer open');
      input('scenario','consistent','change');ok(el('explorer-panel').hidden,'Scenario change hides the outdated explorer');
      click('explore-routes');input('route-filter','Profitable','change');
      ok(rows('explorer-table')===0 && !el('explorer-empty').hidden,'Neutral market has an explicit empty profitable set');
      ok(el('download-history').disabled,'Reset disables history export');
      const losses=d.querySelectorAll('#quote-matrix td.in-route');ok(losses.length===3,'Matrix route emphasis survives scenario change');
      ok(el('gap-panel').hidden && !d.querySelector('#quote-matrix .moved'),'Fixed quotes show no price gap and no moved quotes');
      input('scenario','responsive','change');
      ok(!el('gap-panel').hidden && rows('gap-table')===1 && text('gap-note').includes('buys tea with grain, then sells it through copper'),'Responsive rates open with the two prices of the first stop');
      ok([...d.querySelectorAll('[data-quotes]')].every(n=>n.hidden===(n.dataset.quotes==='fixed')),'Page copy switches to moving quotes');
      click('preview');ok(text('result-return')==='115.830116' && text('preview-summary').includes('current quotes multiply to 1.2×'),'Preview includes the price impact of the order');
      ok(el('fee-panel').hidden,'The fee what-if is not mixed with moving quotes');
      click('compare-scenarios');ok(rows('comparison-table')===5 && el('comparison-table').textContent.includes('Responsive rates · current quotes'),'Comparison adds the market as it stands');
      click('explore-routes');ok(text('explorer-summary').includes('15 profitable, 0 neutral, 49 losing'),'Explorer prices a 100-grain order');
      click('execute');
      const cell=el('quote-matrix').tBodies[0].rows[0].cells[4];
      ok(cell.textContent==='0.2372▼' && cell.getAttribute('aria-label')==='One grain receives 0.237154 tea, down from 0.24 at the opening. In your route.','A moved quote is marked, and its label gives the opening quote');
      ok(rows('gap-table')===2 && el('gap-table').tBodies[0].rows[1].textContent==='After loop 14.2166674.88417+15.83%','The loop adds its two prices and gap');
      ok(text('status').includes('One tea now costs 4.216667 grain and brings 4.88417.') && text('history-summary').includes('moved the quotes'),'The move is announced and recorded');
      input('amount','');click('reveal');ok(d.activeElement===el('amount') && el('reveal-panel').hidden,'Best-loop search needs a valid order size');
      input('amount','100');let loops=1;
      for(;loops<20;loops++) {
        click('reveal');const best=text('reveal-summary');if(!best.startsWith('Best profitable loop')) break;
        [...el('explorer-table').querySelectorAll('button')].find(b=>best.includes(': '+b.getAttribute('aria-label').slice('Use route '.length)+'.')).click();
        click('preview');click('execute');
      }
      ok(loops===9 && text('reveal-summary').startsWith('No loop gains from an order this size'),'Nine loops exhaust the market');
      ok(text('explorer-summary').includes('0 profitable') && text('gap-summary').includes('trading did') && text('status').includes('No loop gains from an order this size'),'Explorer, gap panel and status agree that the gap has closed');
      for(let i=0;i<3;i++) {input('amount','1');click('preview');click('execute');}
      const labels=[...el('gap-table').tBodies[0].rows].map(tr=>tr.cells[0].textContent);
      ok(labels.length===10 && labels[0]==='Opening quotes' && labels[1]==='After loop 4' && labels[9]==='After loop 12','A long session keeps the opening and the latest nine loops');
      click('restart');ok(rows('gap-table')===1 && !d.querySelector('#quote-matrix .moved'),'Restart brings back the opening quotes');
      input('amount','0.0000001');click('preview');ok(!el('preview-table').textContent.includes('current:') && !text('preview-summary').includes('moves each quote'),'An order too small to move the quotes says nothing about price impact');
      input('scenario','opportunity','change');
      ok(el('gap-panel').hidden && [...d.querySelectorAll('[data-quotes]')].every(n=>n.hidden===(n.dataset.quotes==='moving')),'Leaving Responsive rates restores the fixed-quote page copy');
    }
    ok(errors.length===0,'No script or resource errors: '+errors.join('; '));
    console.log(JSON.stringify({checks,failures:0,variant:el('explore-routes')?'lab':'conservative'}));
  } finally {w.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
