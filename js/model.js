/* Economic concepts: David Friedman. Development: Eric McKee.
   Fresh model of fixed and responsive quotes. Adaptations are recorded in SPECIFICATION.md. */
(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.ArbitrageModel = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var GOODS = ['Grain', 'Cloth', 'Copper', 'Tea', 'Salt'];
  var VALUES = [1, 2, 4, 5, 10], EPS = 1e-9, MAX = 1000000000;
  // Responsive rates only: 100 grain's worth of trading moves a quote by this share of its opening value.
  var IMPACT = 0.01;
  var SCENARIOS = [
    { id: 'consistent', title: 'Consistent rates', explanation: 'All quotes agree with one set of relative values. Every closed loop returns the amount it started with, apart from floating-point precision.' },
    { id: 'opportunity', title: 'Arbitrage opportunity', explanation: 'Grain buys 0.24 tea instead of 0.2. The reverse quote is reciprocal, but this pair disagrees with the other markets. Can you find a profitable loop?' },
    { id: 'corrected', title: 'Corrected rates', explanation: 'Grain buys 0.2 tea again. Restoring the consistent quotes removes the former gain. This scenario changes quotes explicitly; your trades do not change them.' },
    { id: 'responsive', title: 'Responsive rates', moves: true, explanation: 'Opens with the Arbitrage opportunity quotes, but here your trades move them. Buying a good raises its price on that pair; selling it lowers its price. How much can you gain before the gap closes?' }
  ];
  var PROMPTS = [
    { id: 'consistent', title: '1. Test consistent quotes', scenario: 'consistent', route: [1], multiplier: 1,
      question: 'Why does grain → cloth → grain return the amount you started with?', answer: 'reciprocal',
      options: [['gain', 'Any exchange automatically creates a profit'], ['reciprocal', 'The two rates are reciprocals, so their product is one'], ['time', 'The return depends on future price changes']],
      explanation: 'Reciprocal quotes cancel in a two-leg round trip. Here all relative prices also agree, so longer loops are neutral too.' },
    { id: 'gain', title: '2. Find the 20% gain', scenario: 'opportunity', route: [3, 2], multiplier: 1.2,
      question: 'Why can this locked-quote loop return 120 grain from 100?', answer: 'inconsistent',
      options: [['future', 'It bets that tea prices rise later'], ['impact', 'Your trade raises the exchange rates'], ['inconsistent', 'The three current quotes have a product greater than one']],
      explanation: '100 grain × 0.24 tea/grain × 1.25 copper/tea × 4 grain/copper = 120 grain. All three quotes are locked during execution; no future price prediction is required.' },
    { id: 'reverse', title: '3. Reverse the route', scenario: 'opportunity', route: [2, 3], multiplier: 5 / 6,
      question: 'Why does the reverse loop lose grain?', answer: 'inverse',
      options: [['inverse', 'Its multiplier is 1/1.2 = 5/6, below one'], ['same', 'Both directions must earn the same gain'], ['fee', 'A transaction fee was charged']],
      explanation: 'Reversing every quote inverts the original product. The loop returns about 83.333333 grain from 100. There are no transaction fees in this model.' },
    { id: 'corrected', title: '4. Remove the inconsistency', scenario: 'corrected', route: [3, 2], multiplier: 1,
      question: 'What removed the former 20% gain?', answer: 'correction',
      options: [['trade', 'Executing a loop changed the market quotes'], ['correction', 'The scenario restored consistent relative prices'], ['smaller', 'Trading a smaller amount eliminated arbitrage']],
      explanation: 'The same route now multiplies to 1 instead of 1.2. The scenario explicitly restores consistent rates; trades themselves never change quotes here.' },
    { id: 'responsive', title: '5. Trade the gain away', scenario: 'responsive', route: [3, 2], multiplier: 1.2 / (1 + 3.6 * IMPACT),
      question: 'What happens to this gain if you keep repeating the loop?', answer: 'shrinks', hint: 'Compare the rate product with the current quotes',
      options: [['grows', 'It grows, because each loop leaves you more grain to trade'], ['stays', 'It stays the same, because the pairs still disagree'], ['shrinks', 'It shrinks, because each order raises what tea costs and lowers what it brings']],
      explanation: 'Each order bids tea up where you buy it and down where you sell it, until the two prices meet. In self-check 4 the scenario corrected the quotes; here trading does it. Try it: execute this loop until it stops paying. How many times does it gain?' }
  ];
  function scenario(id) {
    var s = SCENARIOS.find(function (item) { return item.id === id; });
    if (!s) throw new RangeError('Choose a known scenario.');
    return Object.assign({}, s);
  }
  function quotes(id) {
    scenario(id);
    var q = VALUES.map(function (a) { return VALUES.map(function (b) { return a / b; }); });
    if (id === 'opportunity' || id === 'responsive') { q[0][3] = 0.24; q[3][0] = 1 / 0.24; }
    return q;
  }
  // Quotes as the first `loops` executed loops left them (all loops by default). Only responsive quotes move.
  function currentQuotes(s, loops) {
    var q = quotes(s.scenario);
    if (scenario(s.scenario).moves) s.history.slice(0, loops).forEach(function (record) {
      var path = [0].concat(record.route, [0]);
      record.rates.forEach(function (rate, i) { q[path[i]][path[i + 1]] = rate; q[path[i + 1]][path[i]] = 1 / rate; });
    });
    return q;
  }
  // The rate one order gets on each leg. Fixed quotes ignore its size. Responsive quotes follow price-model version 2 in
  // the Living Paper: P(ij) = A(ij) + B(ij) × ΣQ(ij), where ΣQ(ij) is every unit of j taken for i so far, this order
  // included. So an order gets the quote it leaves behind. Here i is the pair's earlier good and B(ij) is -slope.
  function orderRates(s, route, amount) {
    var q = currentQuotes(s), opening = quotes(s.scenario), moves = scenario(s.scenario).moves, path = [0].concat(route, [0]), rates = [];
    for (var n = 0; n < path.length - 1; n++) {
      var from = path[n], to = path[n + 1], rate = q[from][to];
      if (moves) {
        var i = Math.min(from, to), j = Math.max(from, to), slope = IMPACT * opening[i][j] * VALUES[j] / 100;
        rate = from === i ? rate / (1 + slope * amount) : 1 / (q[i][j] + slope * amount);
        q[from][to] = rate; q[to][from] = 1 / rate;
      }
      rates.push(rate); amount *= rate;
    }
    return rates;
  }
  function start(id) { scenario(id = id || 'opportunity'); return { scenario: id, balance: 100, history: [] }; }
  function stateError(s) {
    if (!s || !SCENARIOS.some(function (x) { return x.id === s.scenario; }) ||
      !Number.isFinite(s.balance) || s.balance <= 0 || s.balance > MAX || !Array.isArray(s.history)) return 'Invalid activity state.';
    return '';
  }
  function routeError(route) {
    if (!Array.isArray(route) || route.length < 1 || route.length > 4) return 'Choose one to four intermediate goods.';
    var seen = {};
    for (var i = 0; i < route.length; i++) {
      var g = route[i];
      if (!Number.isInteger(g) || g < 1 || g > 4 || seen[g]) return 'Choose distinct intermediate goods; grain is the start and finish.';
      seen[g] = true;
    }
    return '';
  }
  function amountError(value, balance) {
    if ((typeof value !== 'number' && typeof value !== 'string') || String(value).trim() === '' || !Number.isFinite(Number(value))) return 'Enter a finite positive amount of grain.';
    var n = Number(value);
    if (n <= 0) return 'Enter an amount greater than zero.';
    if (n > balance) return 'The amount cannot exceed your current grain holdings.';
    return '';
  }
  function classification(multiplier) { return multiplier > 1 + EPS ? 'Profitable' : multiplier < 1 - EPS ? 'Losing' : 'Neutral'; }
  function validate(s, route, amount) {
    var errors = {}, invalidState = stateError(s);
    if (invalidState) { errors.state = invalidState; return errors; }
    var re = routeError(route), ae = amountError(amount, s.balance);
    if (re) errors.route = re;
    if (ae) errors.amount = ae;
    if (re || ae) return errors;
    var rates = orderRates(s, route, Number(amount)), running = Number(amount), product = 1;
    for (var i = 0; i < rates.length; i++) {
      product *= rates[i]; running *= rates[i];
      if (!Number.isFinite(running) || running <= 0) { errors.amount = 'This amount is too small or large for reliable conversion. Choose another amount.'; return errors; }
    }
    var returned = Number(amount) * product, after = s.balance - Number(amount) + returned;
    if (!Number.isFinite(after) || after > MAX) errors.amount = 'This loop would exceed the activity limit of 1,000,000,000 grain. Choose a smaller amount or restart.';
    if (returned <= 0 || after <= 0) errors.amount = 'This amount is too small for reliable conversion. Choose another amount.';
    return errors;
  }
  function preview(s, route, amount) {
    var errors = validate(s, route, amount);
    if (Object.keys(errors).length) return { ok: false, errors: errors };
    amount = Number(amount);
    var q = currentQuotes(s), rates = orderRates(s, route, amount), path = [0].concat(route, [0]), product = 1, atCurrent = 1, legs = [];
    // Prefix products keep all quantities tied to the original amount without intermediate rounding.
    for (var i = 0; i < path.length - 1; i++) {
      var before = amount * product, rate = rates[i], quote = q[path[i]][path[i + 1]];
      product *= rate; atCurrent *= quote;
      legs.push({ from: path[i], to: path[i + 1], rate: rate, current: quote, before: before, after: amount * product });
    }
    var returned = amount * product;
    return { ok: true, scenario: s.scenario, route: route.slice(), path: path, amount: amount,
      multiplier: product, currentMultiplier: atCurrent, classification: classification(product), legs: legs, returned: returned,
      profit: returned - amount, before: s.balance, after: s.balance - amount + returned,
      historyLength: s.history.length };
  }
  // Hypothetical only: each conversion keeps (1 - fee) of its output. Trades never use this.
  function feeComparison(p, percent) {
    var value = Number(percent);
    if (String(percent).trim() === '' || !Number.isFinite(value) || value < 0 || value >= 100) return { ok: false, error: 'Enter a fee of at least 0% and below 100%.' };
    var n = p.legs.length, net = p.multiplier * Math.pow(1 - value / 100, n);
    return { ok: true, percent: value, conversions: n, multiplier: net, classification: classification(net),
      returned: p.amount * net, profit: p.amount * net - p.amount,
      breakEven: p.classification === 'Profitable' ? 100 * (1 - Math.pow(p.multiplier, -1 / n)) : null };
  }
  function execute(s, route, amount) {
    var p = preview(s, route, amount);
    if (!p.ok) return { ok: false, errors: p.errors, state: s };
    var record = { number: s.history.length + 1, route: p.route.slice(), rates: p.legs.map(function (leg) { return leg.rate; }), amount: p.amount,
      multiplier: p.multiplier, returned: p.returned, profit: p.profit, before: p.before, after: p.after };
    return { ok: true, preview: p, state: { scenario: s.scenario, balance: p.after, history: s.history.concat([record]) } };
  }
  // market: a scenario id for its opening quotes, or an activity state for its current quotes.
  // amount: the size of the order each loop is priced for; omit it to multiply the quotes as they stand.
  function enumerate(market, amount) {
    var s = typeof market === 'string' ? start(market) : market, results = [];
    function visit(route, unused) {
      if (route.length) {
        var multiplier = orderRates(s, route, amount || 0).reduce(function (product, rate) { return product * rate; }, 1);
        results.push({ route: route.slice(), multiplier: multiplier, classification: classification(multiplier) });
      }
      unused.forEach(function (g) { visit(route.concat([g]), unused.filter(function (x) { return x !== g; })); });
    }
    visit([], [1, 2, 3, 4]); return results;
  }
  function bestLoop(market, amount) {
    var list = enumerate(market, amount), highest = Math.max.apply(null, list.map(function (r) { return r.multiplier; }));
    // First form the maximum's tolerance group; avoid non-transitive tolerance comparators.
    var best = list.filter(function (r) { return highest - r.multiplier <= EPS; }).sort(function (a, b) {
      if (a.route.length !== b.route.length) return a.route.length - b.route.length;
      for (var i = 0; i < a.route.length; i++) if (a.route[i] !== b.route[i]) return a.route[i] - b.route[i];
      return 0;
    })[0];
    return { route: best.route.slice(), multiplier: best.multiplier, profitable: highest > 1 + EPS, count: list.length };
  }
  // A loop gains while its first good brings more grain along the rest of the route than it costs.
  // One row for the opening quotes, then one after each executed loop.
  function priceGap(s, route) {
    var path = route.concat([0]);
    return [null].concat(s.history).map(function (record, loops) {
      var q = currentQuotes(s, loops), brings = 1;
      for (var i = 0; i < path.length - 1; i++) brings *= q[path[i]][path[i + 1]];
      return { loops: loops, cost: q[path[0]][0], brings: brings, multiplier: brings / q[path[0]][0] };
    });
  }
  function historyCSV(s) {
    var error = stateError(s); if (error) throw new RangeError(error);
    var lines = [['Scenario', 'Loop', 'Route', 'Exchanged grain', 'Multiplier', 'Returned grain', 'Profit or loss grain', 'Balance before', 'Balance after']];
    s.history.forEach(function (record) {
      lines.push([s.scenario, record.number, [0].concat(record.route, [0]).map(function (g) { return GOODS[g]; }).join(' -> '), record.amount, record.multiplier, record.returned, record.profit, record.before, record.after]);
    });
    return lines.map(function (line) { return line.map(function (value) { return '"' + String(value).replace(/"/g, '""') + '"'; }).join(','); }).join('\r\n') + '\r\n';
  }
  function prompt(id) {
    var p = PROMPTS.find(function (x) { return x.id === id; });
    if (!p) throw new RangeError('Choose a known self-check.');
    return Object.assign({}, p, { route: p.route.slice(), options: p.options.map(function (x) { return x.slice(); }) });
  }
  function checkPrompt(id, s, p, answer) {
    var task = prompt(id);
    if (!p || !p.ok || p.scenario !== s.scenario || p.before !== s.balance || p.historyLength !== s.history.length ||
      s.scenario !== task.scenario || JSON.stringify(p.route) !== JSON.stringify(task.route)) return { complete: false, message: 'Preview the self-check’s loaded route in its scenario before checking your answer.' };
    if (p.amount !== 100) return { complete: false, message: 'This self-check uses exactly 100 grain. Reload the self-check, then preview its loop before answering.' };
    var actual = preview(s, p.route, p.amount);
    // Trading first is better evidence, not worse, where trades change the multiplier.
    if (!actual.ok || (!scenario(s.scenario).moves && Math.abs(actual.multiplier - task.multiplier) > EPS)) return { complete: false, message: 'Preview the self-check’s loaded route before checking your answer.' };
    if (!answer) return { complete: false, message: 'Choose an answer before checking it.' };
    if (answer !== task.answer) return { complete: false, message: 'Not yet. ' + (task.hint || 'Compare the rate product with one') + ', then try your answer again.' };
    return { complete: true, message: 'Self-check complete. ' + task.explanation };
  }
  return { goods: GOODS.slice(), scenarios: SCENARIOS.map(function (s) { return Object.assign({}, s); }),
    maxBalance: MAX, tolerance: EPS, scenario: scenario, quotes: quotes, currentQuotes: currentQuotes, start: start,
    routeError: routeError, amountError: amountError, validate: validate, classification: classification,
    preview: preview, feeComparison: feeComparison, execute: execute, enumerate: enumerate, bestLoop: bestLoop, priceGap: priceGap, historyCSV: historyCSV,
    prompts: PROMPTS.map(function (p) { return { id: p.id, title: p.title }; }), prompt: prompt, checkPrompt: checkPrompt };
});
