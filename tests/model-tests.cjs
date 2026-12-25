'use strict';
const assert = require('assert/strict');
const M = require('../js/model.js');
let checks = 0;
function ok(c, message) { checks++; assert.ok(c, message); }
function equal(a, b, message) { checks++; assert.deepEqual(a, b, message); }
function close(a, b, message) { ok(Math.abs(a - b) <= 1e-12 * Math.max(1, Math.abs(b)), message + ': ' + a + ' / ' + b); }
const snapshot = x => JSON.stringify(x);

// Independent base-four enumeration: no model recursion or quote helpers.
const routes = [];
for (let length = 1; length <= 4; length++) {
  for (let code = 0; code < 4 ** length; code++) {
    let n = code, route = [];
    for (let digit = 0; digit < length; digit++) { route.push(1 + n % 4); n = Math.floor(n / 4); }
    if (new Set(route).size === length) routes.push(route);
  }
}
equal(routes.length, 64, 'Independent count');
const values = [1n, 2n, 4n, 5n, 10n];
function fraction(scenario, a, b) {
  if (scenario === 'opportunity' && a === 0 && b === 3) return [24n, 100n];
  if (scenario === 'opportunity' && a === 3 && b === 0) return [100n, 24n];
  return [values[a], values[b]];
}
function product(scenario, route) {
  const path = [0, ...route, 0]; let numerator = 1n, denominator = 1n;
  for (let i = 1; i < path.length; i++) { const [a, b] = fraction(scenario, path[i - 1], path[i]); numerator *= a; denominator *= b; }
  return [numerator, denominator];
}
for (const scenario of ['consistent', 'opportunity', 'corrected']) {
  const q = M.quotes(scenario), s = M.start(scenario), original = snapshot(s);
  const listed = M.enumerate(scenario);
  equal(new Set(listed.map(x => snapshot(x.route))).size, 64, 'Enumeration unique');
  equal(listed.map(x => snapshot(x.route)).sort(), routes.map(snapshot).sort(), 'Enumeration complete');
  for (let a = 0; a < 5; a++) for (let b = 0; b < 5; b++) {
    const [n, d] = fraction(scenario, a, b); close(q[a][b], Number(n) / Number(d), 'Independent quote'); close(q[a][b] * q[b][a], 1, 'Reciprocity');
  }
  for (const route of routes) {
    const [numerator, denominator] = product(scenario, route), expected = Number(numerator) / Number(denominator);
    const status = numerator > denominator ? 'Profitable' : numerator < denominator ? 'Losing' : 'Neutral';
    const item = listed.find(x => snapshot(x.route) === snapshot(route));
    close(item.multiplier, expected, 'Enumerated rational product'); equal(item.classification, status, 'Exact rational classification');
    for (const amount of [0.000001, 0.005, 1, 17.25, 50, 100]) {
      const p = M.preview(s, route, amount); ok(p.ok, 'Valid preview');
      close(p.multiplier, expected, 'Preview product'); close(p.returned, amount * expected, 'Return'); close(p.profit, amount * (expected - 1), 'Profit');
      close(p.after, 100 + amount * (expected - 1), 'Unused balance retained'); equal(p.classification, status, 'Preview classification');
      equal(p.legs.length, route.length + 1, 'Leg count');
      let running = amount;
      for (const leg of p.legs) { const [n, d] = fraction(scenario, leg.from, leg.to); close(leg.before, running, 'Leg starts with previous amount'); running = running * Number(n) / Number(d); close(leg.after, running, 'Independent leg conversion'); }
      const result = M.execute(s, route, amount); ok(result.ok, 'Executes'); close(result.state.balance, p.after, 'Atomic balance'); equal(result.state.history.length, 1, 'One history record');
      equal(result.state.history[0].route, route, 'Recorded route'); close(result.state.history[0].returned, amount * expected, 'Recorded return');
      equal(snapshot(s), original, 'Original state unchanged');
    }
  }
  const best = M.bestLoop(scenario); equal(best.count, 64, 'Best searches every route');
  equal(best.route, scenario === 'opportunity' ? [3, 1] : [1], 'Shortest then goods-order tie break');
  close(best.multiplier, scenario === 'opportunity' ? 1.2 : 1, 'Best rational multiplier'); equal(best.profitable, scenario === 'opportunity', 'No gain at consistent quotes');
  equal(M.bestLoop(scenario), best, 'Deterministic reveal');
}

let s = M.start();
let p = M.preview(s, [3, 2], 100); close(p.returned, 120, 'Hand-calculated 20% gain'); close(p.after, 120, 'All-holdings gain');
p = M.preview(s, [2, 3], 100); close(p.returned, 100 * 5 / 6, 'Reverse loses');
p = M.preview(s, [3], 100); close(p.returned, 100, 'Reciprocal direct round trip');
p = M.preview(s, [3, 2], 40); close(p.after, 108, '40 exchanged plus 60 unused');
close(M.preview(s, [3, 2], '0.005').after, 100.001, 'No denomination restriction');
ok(M.preview(s, [3, 2], '1e2').ok, 'Finite scientific notation');
for (let i = 1; i <= 50; i++) {
  const original = snapshot(s), quotes = snapshot(M.quotes(s.scenario)), prior = s.balance;
  const result = M.execute(s, [3, 2], s.balance); ok(result.ok, 'Repeated loop valid');
  close(result.state.balance, 100 * 1.2 ** i, 'Repeated compounding'); equal(result.state.history.length, i, 'History grows once');
  close(result.state.history[i - 1].before, prior, 'History before balance'); equal(snapshot(s), original, 'Repeated execution immutable');
  equal(snapshot(M.quotes(result.state.scenario)), quotes, 'Trades never move quotes'); s = result.state;
}
for (const route of [null, [], [0], [5], [1, 1], [1.5], ['1'], [1, 2, 3, 4, 1], [NaN], [undefined]]) {
  const before = snapshot(s), result = M.execute(s, route, 1); ok(!result.ok && result.errors.route, 'Invalid route rejected'); equal(result.state, s, 'Invalid route retains state'); equal(snapshot(s), before, 'Invalid route preserves history');
}
for (const amount of ['', '  ', null, true, {}, [], 'oops', NaN, Infinity, -Infinity, 0, -1, s.balance + 1]) {
  const before = snapshot(s), result = M.execute(s, [3, 2], amount); ok(!result.ok && result.errors.amount, 'Invalid amount rejected'); equal(result.state, s, 'Invalid amount retains state'); equal(snapshot(s), before, 'Invalid amount preserves history');
}
ok(!M.preview(M.start(), [1], Number.MIN_VALUE).ok, 'Subnormal conversion underflow rejected');
ok(M.preview(M.start(), [3, 2], 1e-200).ok, 'Representable tiny amount retained');
const limit = { scenario: 'opportunity', balance: M.maxBalance, history: [] };
ok(!M.execute(limit, [3, 2], 1).ok, 'Overflow result rejected');
ok(M.execute(limit, [1], limit.balance).ok, 'Neutral loop at exact limit');
const below = { scenario: 'opportunity', balance: M.maxBalance - 1, history: [] };
ok(M.execute(below, [3, 2], 5).ok, 'Gain reaches exact limit');
ok(!M.execute(below, [3, 2], 6).ok, 'Gain past limit fails');
for (const bad of [null, { scenario: 'unknown', balance: 100, history: [] }, { scenario: 'opportunity', balance: 0, history: [] }, { scenario: 'opportunity', balance: Infinity, history: [] }, { scenario: 'opportunity', balance: 1e10, history: [] }, { scenario: 'opportunity', balance: 100 }]) ok(!M.preview(bad, [1], 1).ok, 'Invalid state rejected');
equal(M.classification(1 + 0.5e-9), 'Neutral', 'Positive tolerance'); equal(M.classification(1 - 0.5e-9), 'Neutral', 'Negative tolerance');
equal(M.classification(1 + 2e-9), 'Profitable', 'Above tolerance'); equal(M.classification(1 - 2e-9), 'Losing', 'Below tolerance');
equal(M.start('opportunity'), { scenario: 'opportunity', balance: 100, history: [] }, 'Restart default');
equal(M.start('corrected').balance, 100, 'Scenario restart balance');
checks++; assert.throws(() => M.quotes('unknown'), RangeError); checks++; assert.throws(() => M.prompt('unknown'), RangeError);

for (const info of M.prompts) {
  const task = M.prompt(info.id), state = M.start(task.scenario), preview = M.preview(state, task.route, 100);
  ok(!M.checkPrompt(info.id, state, null, task.answer).complete, 'Prompt requires preview');
  ok(!M.checkPrompt(info.id, state, preview, '').complete, 'Prompt requires answer');
  for (const option of task.options) equal(M.checkPrompt(info.id, state, preview, option[0]).complete, option[0] === task.answer, 'Each conceptual option');
  close(preview.multiplier, task.multiplier, 'Prompt expected multiplier');
  const changed = M.execute(state, task.route, 50).state;
  if (changed.balance !== state.balance) ok(!M.checkPrompt(info.id, changed, preview, task.answer).complete, 'Stale balance cannot pass prompt');
  const wrongRoute = M.preview(state, [4], 100); if (snapshot(task.route) !== '[4]') ok(!M.checkPrompt(info.id, state, wrongRoute, task.answer).complete, 'Wrong route cannot pass');
  const wrongScenario = M.start(task.scenario === 'consistent' ? 'opportunity' : 'consistent');
  ok(!M.checkPrompt(info.id, wrongScenario, M.preview(wrongScenario, task.route, 100), task.answer).complete, 'Wrong scenario cannot pass');
}

// Ensure callers cannot alter scenario mathematics or future task copies.
const q = M.quotes('opportunity'); q[0][3] = 999; close(M.quotes('opportunity')[0][3], .24, 'Quote copy');
const task = M.prompt('gain'); task.route[0] = 4; task.options[0][0] = 'changed'; equal(M.prompt('gain').route, [3, 2], 'Prompt route copy');
equal(M.prompt('gain').options[0][0], 'future', 'Prompt answer copy');
// Self-check evidence must match both the amount and the trade history.
for (const info of M.prompts) {
  const task = M.prompt(info.id), state = M.start(task.scenario);
  for (const amount of [1, 50, 99.99]) {
    const wrongAmount = M.preview(state, task.route, amount);
    ok(!M.checkPrompt(info.id, state, wrongAmount, task.answer).complete, 'Self-check rejects a different amount');
  }
  if (M.scenario(task.scenario).moves) continue; // No trade is neutral once orders move quotes; tested below.
  const evidence = M.preview(state, task.route, 100);
  const afterNeutralTrade = M.execute(state, [1], 100).state;
  equal(afterNeutralTrade.balance, state.balance, 'Neutral trade retains the same balance');
  ok(!M.checkPrompt(info.id, afterNeutralTrade, evidence, task.answer).complete, 'Neutral trade invalidates earlier evidence');
  ok(M.checkPrompt(info.id, afterNeutralTrade, M.preview(afterNeutralTrade, task.route, 100), task.answer).complete, 'Fresh evidence passes');
  equal(M.checkPrompt(info.id, state, evidence, '').message, 'Choose an answer before checking it.', 'Missing answer has actionable feedback');
}
// Export the actual executed ledger, with full numeric precision and stable columns.
// Hypothetical fees: figures worked by hand in issue #3 for three loops that all return 120 grain.
for (const [route, net, breakEven] of [[[3, 2], 102.885, 5.8964], [[3, 2, 1], 97.74075, 4.4557], [[3, 2, 1, 4], 92.853713, 3.5807]]) {
  const state = M.start(), before = snapshot(state), p = M.preview(state, route, 100), previewBefore = snapshot(p);
  const fee = M.feeComparison(p, 5);
  ok(p.ok && Math.abs(p.returned - 120) < 1e-9, 'Fee example returns 120 before fees');
  equal(fee.conversions, route.length + 1, 'Fee applies to every conversion');
  ok(Math.abs(fee.returned - net) < 1e-6, 'Net grain after a 5% fee: ' + fee.returned);
  ok(Math.abs(fee.breakEven - breakEven) < 5e-5, 'Break-even fee: ' + fee.breakEven);
  close(M.feeComparison(p, fee.breakEven).returned, 100, 'Break-even fee returns the starting grain');
  equal(M.feeComparison(p, 0).returned, p.returned, 'A zero fee changes nothing');
  equal([snapshot(state), snapshot(p)], [before, previewBefore], 'Fee comparison leaves state and preview unchanged');
  for (const bad of ['', ' ', 'x', -1, 100, Infinity, NaN]) equal(M.feeComparison(p, bad).ok, false, 'Rejects fee ' + bad);
}
{
  const losing = M.feeComparison(M.preview(M.start(), [2, 3], 100), 5), neutral = M.feeComparison(M.preview(M.start('consistent'), [3, 2], 100), 5);
  equal([losing.breakEven, neutral.breakEven], [null, null], 'Only profitable loops have a break-even fee');
  equal([losing.classification, neutral.classification], ['Losing', 'Losing'], 'A fee cannot rescue a losing or neutral loop');
}
// Responsive rates use price-model version 2 in the Living Paper: P(ij) = A(ij) + B(ij) x (all units of j taken for i so far).
// This ledger prices every order from that equation alone, solving for the units received by bisection.
{
  const near = (a, b, message) => ok(Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(b)), message + ': ' + a + ' / ' + b);
  const worth = [1, 2, 4, 5, 10], taken = {};
  const A = (i, j) => i === 0 && j === 3 ? 0.24 : worth[i] / worth[j], B = (i, j) => -0.01 * A(i, j) * worth[j] / 100;
  const price = (i, j, extra) => A(i, j) + B(i, j) * ((taken[i + '-' + j] || 0) + extra);
  function trade(from, to, x) {
    if (from > to) { const y = x / price(to, from, -x); taken[to + '-' + from] = (taken[to + '-' + from] || 0) - x; return y; }
    let low = 0, high = x * price(from, to, 0);
    for (let n = 0; n < 100; n++) { const y = (low + high) / 2; if (y < x * price(from, to, y)) low = y; else high = y; }
    taken[from + '-' + to] = (taken[from + '-' + to] || 0) + low; return low;
  }
  let state = M.start('responsive'), seed = 15;
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  equal(M.quotes('responsive'), M.quotes('opportunity'), 'Responsive rates open at the opportunity quotes');
  for (let n = 1; n <= 150; n++) {
    const route = routes[Math.floor(random() * 64)], amount = random() * state.balance, before = snapshot(state), old = snapshot(M.currentQuotes(state));
    const result = M.execute(state, route, amount); ok(result.ok, 'Responsive loop executes');
    let running = amount;
    for (const leg of result.preview.legs) { near(leg.before, running, 'Leg starts with the previous amount'); running = trade(leg.from, leg.to, running); near(leg.after, running, 'Order clears at the equation price'); }
    near(result.state.balance, state.balance - amount + running, 'Responsive balance');
    equal([snapshot(state), snapshot(M.currentQuotes(state))], [before, old], 'Earlier state and its quotes unchanged');
    state = result.state;
    const q = M.currentQuotes(state);
    for (let i = 0; i < 5; i++) for (let j = i + 1; j < 5; j++) { near(q[i][j], price(i, j, 0), 'Quote follows cumulative trades'); close(q[i][j] * q[j][i], 1, 'Moved quotes stay reciprocal'); }
  }
  equal(M.historyCSV(state).trim().split('\r\n').length, 151, 'Responsive ledger exports');
}
// Worked by hand: from the opening quotes, each conversion costs 1% per 100 grain's worth it carries, and a loop that buys tea with grain carries 1.2 times as much.
for (const route of routes) for (const amount of [1, 40, 100]) {
  const [n, d] = product('opportunity', route), conversions = route.length === 1 ? 1 : route.length + 1; // a round trip nets out on its one pair
  const p = M.preview(M.start('responsive'), route, amount), expected = Number(n) / Number(d) / (1 + conversions * amount * (route[0] === 3 ? 1.2 : 1) / 10000);
  close(p.multiplier, expected, 'Price impact on every loop'); close(p.currentMultiplier, Number(n) / Number(d), 'Current quotes ignore the order'); equal(p.legs.length, route.length + 1, 'Responsive leg count');
}
{
  // Repeating one loop: five gains, each smaller, then a loss. The two prices of tea meet.
  let state = M.start('responsive'), fixed = M.start(); const returns = [];
  for (let n = 0; n < 6; n++) { const result = M.execute(state, [3, 2], 100); returns.push(result.preview.returned); state = result.state; fixed = M.execute(fixed, [3, 2], 100).state; }
  equal(returns.map(x => x.toFixed(4)), ['115.8301', '111.8805', '108.1352', '104.5797', '101.2006', '97.9861'], 'Each repeat of the loop returns less');
  equal(new Set(fixed.history.map(r => r.returned)).size, 1, 'The same loop never tires at fixed quotes');
  const gap = M.priceGap(state, [3, 2]);
  equal(gap.length, 7, 'Opening prices plus one row per loop'); close(gap[0].cost, 25 / 6, 'Tea costs 1/0.24 grain at the opening'); close(gap[0].brings, 5, 'Tea brings 5 grain at the opening');
  for (let n = 1; n < 7; n++) { ok(gap[n].cost > gap[n - 1].cost && gap[n].brings < gap[n - 1].brings, 'Buying bids tea up; selling bids it down'); close(gap[n].multiplier * 100, returns[n - 1], 'An order gets the quotes it leaves behind'); }

  // Trading the best loop each time brings all 64 into line, at quotes nobody chose.
  state = M.start('responsive'); let widest = M.bestLoop(state).multiplier;
  close(widest, 1.2, 'Opening gap');
  while (M.bestLoop(state, 100).profitable) {
    state = M.execute(state, M.bestLoop(state, 100).route, 100).state;
    const next = M.bestLoop(state).multiplier; ok(next < widest, 'The widest gap narrows with every best loop'); widest = next;
  }
  equal([state.history.length, state.balance.toFixed(2)], [9, '173.97'], 'Nine loops exhaust the market');
  ok(M.enumerate(state, 100).every(loop => loop.classification === 'Losing'), 'No loop gains from another 100-grain order');
  ok(M.enumerate(state).every(loop => Math.abs(loop.multiplier - 1) < 0.01), 'All 64 loops agree within 1%');
  ok(Math.abs(M.currentQuotes(state)[0][3] - 0.2) > 0.01, 'Trading does not restore the corrected quote');

  // Order size matters, and nobody profits from trading with themselves.
  const rich = { scenario: 'responsive', balance: 1000, history: [] };
  equal([555, 556].map(x => M.preview(rich, [3, 2], x).classification), ['Profitable', 'Losing'], 'A big enough order closes the whole gap: 0.2 / 0.00036 = 555.6 grain');
  let split = M.start('responsive'); for (let n = 0; n < 10; n++) split = M.execute(split, [3, 2], 10).state;
  ok(split.balance > M.execute(M.start('responsive'), [3, 2], 100).state.balance, 'Ten small orders beat one large order');
  for (const stop of [1, 2, 3, 4]) {
    const result = M.execute(M.start('responsive'), [stop], 100), q = M.currentQuotes(result.state);
    ok(result.preview.classification === 'Losing', 'A round trip on one pair loses'); close(q[0][stop], M.quotes('responsive')[0][stop], 'A round trip leaves the quote where it began');
  }
  const evidence = M.preview(M.start('responsive'), [3, 2], 100);
  equal(M.checkPrompt('responsive', M.start('responsive'), evidence, 'stays').message, 'Not yet. Compare the rate product with the current quotes, then try your answer again.', 'Responsive self-check has its own hint');
  equal(M.checkPrompt('responsive', M.start('responsive'), evidence, '').message, 'Choose an answer before checking it.', 'Responsive self-check asks for an answer');
  const traded = M.execute(M.start('responsive'), [3, 2], 100).state;
  ok(!M.checkPrompt('responsive', traded, evidence, 'shrinks').complete, 'A loop makes the earlier preview stale');
  ok(M.checkPrompt('responsive', traded, M.preview(traded, [3, 2], 100), 'shrinks').complete, 'Students may trade before answering');
}
// Fixed scenarios ignore both past trades and order size.
for (const scenario of ['consistent', 'opportunity', 'corrected']) for (const route of routes) {
  const traded = M.execute(M.start(scenario), route, 100).state;
  equal([M.currentQuotes(traded), M.enumerate(traded, 80), M.bestLoop(traded, 80)], [M.quotes(scenario), M.enumerate(scenario), M.bestLoop(scenario)], 'Fixed quotes never move');
}
let exportState = M.start();
exportState = M.execute(exportState, [3, 2], 40).state;
exportState = M.execute(exportState, [2, 3], 20).state;
const exportBefore = snapshot(exportState);
const csv = M.historyCSV(exportState);
const csvRows = csv.trim().split('\r\n').map(line => line.slice(1, -1).split('","'));
equal(csvRows.length, 3, 'CSV includes header and both executed trades');
equal(csvRows[0].length, 9, 'CSV has nine explicit columns');
equal(csvRows[1], ['opportunity', '1', 'Grain -> Tea -> Copper -> Grain', '40', '1.2', '48', '8', '100', '108'], 'CSV matches independent partial-trade ledger');
equal(csvRows[2][5], String(exportState.history[1].returned), 'CSV retains full return precision');
equal(csvRows[2][8], String(exportState.balance), 'CSV final balance agrees with history');
equal(snapshot(exportState), exportBefore, 'Export does not mutate state');
equal(M.historyCSV(M.start()).trim().split('\r\n').length, 1, 'Empty ledger exports only header');
checks++; assert.throws(() => M.historyCSV(null), RangeError);
console.log(JSON.stringify({ checks, failures: 0, routes: 64, scenarios: 4 }, null, 2));
