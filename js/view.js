/* Economic concepts: David Friedman. Development: Eric McKee. */
(function () {
  'use strict';
  var M = window.ArbitrageModel, G = M.goods;
  function el(id) { return document.getElementById(id); }
  function node(tag, text, className) { var n = document.createElement(tag); if (text !== undefined) n.textContent = text; if (className) n.className = className; return n; }
  function number(n) {
    if (n !== 0 && Math.abs(n) < 0.000001) return n.toExponential(6);
    return n.toLocaleString('en-US', { maximumFractionDigits: 6 });
  }
  function percent(multiplier) {
    var value = Math.round((multiplier - 1) * 10000) / 100;
    return value ? (value > 0 ? '+' : '') + number(value) + '%' : '≈0%';
  }
  function routeText(route) { return [0].concat(route, [0]).map(function (g) { return G[g]; }).join(' → '); }
  function row(body, values) {
    var tr = node('tr');
    values.forEach(function (v, i) { var cell = node(i === 0 ? 'th' : 'td', v); if (i === 0) cell.scope = 'row'; tr.appendChild(cell); });
    body.appendChild(tr);
  }
  function quotes(s) {
    var q = M.currentQuotes(s), body = el('quotes-table').tBodies[0]; body.replaceChildren();
    for (var i = 0; i < G.length; i++) for (var j = i + 1; j < G.length; j++) {
      row(body, [G[i] + ' / ' + G[j], number(q[i][j]) + ' ' + G[j].toLowerCase() + ' per ' + G[i].toLowerCase(), number(q[j][i]) + ' ' + G[i].toLowerCase() + ' per ' + G[j].toLowerCase()]);
    }
    el('scenario-explanation').textContent = M.scenario(s.scenario).explanation;
  }
  function matrix(s, route) {
    var q = M.currentQuotes(s), opening = M.quotes(s.scenario), table = el('quote-matrix');
    var head = node('tr'), corner = node('th', 'Give / Receive'); corner.scope = 'col'; head.appendChild(corner);
    G.forEach(function (g) { var cell = node('th', g); cell.scope = 'col'; head.appendChild(cell); });
    table.tHead.replaceChildren(head); table.tBodies[0].replaceChildren();
    var path = [0].concat(route, [0]);
    G.forEach(function (good, from) {
      var tr = node('tr'), label = node('th', good); label.scope = 'row'; tr.appendChild(label);
      G.forEach(function (toGood, to) {
        var selected = path.some(function (g, i) { return i < path.length - 1 && g === from && path[i + 1] === to; });
        var ratio = q[from][to] / opening[from][to], moved = ratio > 1 + M.tolerance ? 'up' : ratio < 1 - M.tolerance ? 'down' : '';
        // Four digits of a moved quote fit the narrow card; its label below has the rest.
        var cell = node('td', from === to ? '—' : moved ? q[from][to].toFixed(4) : number(q[from][to]), selected ? 'in-route' : '');
        if (moved) cell.appendChild(node('span', moved === 'up' ? '▲' : '▼', 'moved'));
        var description = from === to ? 'Same good; no exchange' : 'One ' + good.toLowerCase() + ' receives ' + number(q[from][to]) + ' ' + toGood.toLowerCase() +
          (moved && ', ' + moved + ' from ' + number(opening[from][to]) + ' at the opening') + (selected ? '. In your route.' : '.');
        cell.setAttribute('aria-label', description); cell.title = description; tr.appendChild(cell);
      });
      table.tBodies[0].appendChild(tr);
    });
  }
  function diagram(route, s) {
    var list = el('route-path'); list.replaceChildren();
    var path = [0].concat(route, [0]), q = M.currentQuotes(s);
    path.forEach(function (g, i) {
      var item = node('li');
      if (i) { var arrow = node('span', undefined, 'arrow'); arrow.append(node('span', '×' + number(q[path[i - 1]][g])), node('span', '→')); arrow.setAttribute('aria-hidden', 'true'); item.appendChild(arrow); }
      item.appendChild(node('span', G[g], 'good')); list.appendChild(item);
    });
  }
  function summary(s) {
    el('balance').textContent = number(s.balance) + ' grain';
    el('profit').textContent = number(s.balance - 100) + ' grain';
    el('ratio').textContent = number(s.balance / 100) + '×';
  }
  function preview(p) {
    el('preview-scroll').hidden = !p; el('precision-note').hidden = !p;
    el('result-metrics').hidden = !p; el('rate-equation').hidden = !p;
    if (p) {
      el('result-metrics').dataset.outcome = p.classification;
      el('result-return').textContent = number(p.returned);
      el('result-percent').textContent = p.classification === 'Neutral' ? '≈0%' : (p.classification === 'Profitable' ? '+' : '') + number((p.multiplier - 1) * 100) + '%';
      el('result-multiplier').textContent = number(p.multiplier) + '×';
      el('rate-equation').textContent = 'Rate product: ' + p.legs.map(function (leg) { return number(leg.rate); }).join(' × ') + ' ≈ ' + number(p.multiplier) + '. Displayed quotes are rounded.';
    }
    var body = el('preview-table').tBodies[0]; body.replaceChildren();
    if (!p) { el('preview-summary').textContent = 'Preview your route to see each conversion. Nothing further has been exchanged.'; return; }
    el('preview-summary').textContent = p.classification + ' loop · multiplier ' + number(p.multiplier) + '×. Exchange ' + number(p.amount) + ' grain; receive ' + number(p.returned) + ' grain. Profit / loss: ' + number(p.profit) + ' grain. Balance would be ' + number(p.after) + ' grain. Preview only; nothing exchanged.' +
      (p.currentMultiplier - p.multiplier <= M.tolerance ? '' : ' The current quotes multiply to ' + number(p.currentMultiplier) + '×, but this order moves each quote it uses.' +
        (p.classification !== 'Profitable' && M.classification(p.currentMultiplier) === 'Profitable' ? ' A smaller order would move them less.' : ''));
    p.legs.forEach(function (leg, i) { row(body, [String(i + 1) + '. ' + G[leg.from] + ' → ' + G[leg.to], number(leg.before) + ' ' + G[leg.from].toLowerCase(), number(leg.rate) + ' ' + G[leg.to].toLowerCase() + ' per ' + G[leg.from].toLowerCase() + (number(leg.rate) === number(leg.current) ? '' : ' (current: ' + number(leg.current) + ')'), number(leg.after) + ' ' + G[leg.to].toLowerCase()]); });
  }
  function fees(p, percent) {
    el('fee-panel').hidden = !p; el('fee-error').hidden = true; el('fee').removeAttribute('aria-invalid');
    var body = el('fee-table').tBodies[0]; body.replaceChildren();
    el('fee-summary').textContent = '';
    if (!p) return;
    var f = M.feeComparison(p, percent);
    el('fee-scroll').hidden = !f.ok;
    if (!f.ok) { el('fee-error').textContent = f.error; el('fee-error').hidden = false; el('fee').setAttribute('aria-invalid', 'true'); return; }
    row(body, ['No fee', number(p.multiplier) + '×', number(p.returned), number(p.profit)]);
    row(body, [number(f.percent) + '% per conversion', number(f.multiplier) + '×', number(f.returned), number(f.profit)]);
    el('fee-summary').textContent = f.conversions + ' conversions at ' + number(f.percent) + '% each: ' + number(p.amount) + ' grain returns ' + number(f.returned) + ' grain. ' +
      (f.breakEven === null ? (p.classification === 'Neutral' ? 'This loop only breaks even without fees, so any fee makes it lose.' : 'This loop already loses before any fee.')
        : 'This loop breaks even at a fee of about ' + f.breakEven.toFixed(4) + '% per conversion.');
  }
  function history(s) {
    var moves = M.scenario(s.scenario).moves;
    el('history-scroll').hidden = !s.history.length; el('download-history').disabled = !s.history.length;
    el('history-summary').textContent = s.history.length ? s.history.length + ' loop' + (s.history.length === 1 ? '' : 's') + ' executed. ' + (moves ? 'Each one moved the quotes it used.' : 'Quotes are unchanged.') + ' Cumulative profit / loss: ' + number(s.balance - 100) + ' grain.' : 'No loops executed. ' + (moves ? 'Each trade will move the quotes it uses.' : 'Quotes stay fixed after every trade.');
    var body = el('history-table').tBodies[0]; body.replaceChildren();
    s.history.forEach(function (r) { row(body, [String(r.number), routeText(r.route), number(r.amount), number(r.multiplier) + '×', number(r.returned), number(r.profit), number(r.after)]); });
  }
  function reveal(best, p) {
    el('reveal-panel').hidden = false;
    el('reveal-summary').textContent = (best.profitable ? 'Best profitable loop: ' : p.classification === 'Losing' ? 'No loop gains from an order this size, because the order moves the quotes. The smallest loss is: ' : 'No profitable loop exists. A best neutral loop is: ') + routeText(best.route) + '. Multiplier ' + number(best.multiplier) + '×; ' + number(p.amount) + ' grain returns ' + number(p.returned) + ' grain. Searched all ' + best.count + ' routes; ties prefer fewer legs, then grain, cloth, copper, tea, salt order. Your selected route and holdings are unchanged.';
    var list = el('reveal-legs'); list.replaceChildren();
    p.legs.forEach(function (leg) { list.appendChild(node('li', number(leg.before) + ' ' + G[leg.from].toLowerCase() + ' × ' + number(leg.rate) + ' ' + G[leg.to].toLowerCase() + ' per ' + G[leg.from].toLowerCase() + ' = ' + number(leg.after) + ' ' + G[leg.to].toLowerCase())); });
  }
  function comparison(s, route, amount) {
    var body = el('comparison-table').tBodies[0]; body.replaceChildren();
    el('comparison-note').textContent = routeText(route) + ', using ' + number(amount) + ' grain in each case. Your market, holdings, and history are unchanged.';
    function add(title, scenario, selectedRoute) {
      var result = M.preview({scenario:scenario, balance:s.balance, history:s.history}, selectedRoute, amount);
      if (result.ok) row(body, [title, number(result.multiplier) + '×', number(result.returned), number(result.profit)]);
      else row(body, [title, 'Not available', '—', Object.values(result.errors).join(' ')]);
    }
    M.scenarios.forEach(function (scenario) {
      if (!scenario.moves) add(scenario.title, scenario.id, route);
      else if (scenario.id === s.scenario) add(scenario.title + ' · current quotes', scenario.id, route);
    });
    add('Reverse route · ' + M.scenario(s.scenario).title, s.scenario, route.slice().reverse());
    el('comparison-panel').hidden = false;
  }
  // Responsive rates only: what the route's first good costs and brings, in grain, after each loop.
  function gap(s, route) {
    var moves = M.scenario(s.scenario).moves; el('gap-panel').hidden = !moves;
    if (!moves) return;
    var good = G[route[0]].toLowerCase(), body = el('gap-table').tBodies[0]; body.replaceChildren();
    var rows = M.priceGap(s, route).filter(function (r, i, all) { return !i || i > all.length - 10; }); // the opening and the latest nine loops
    el('gap-table').caption.textContent = 'Two prices for one unit of ' + good + ', in grain';
    el('gap-note').textContent = 'Your route buys ' + good + ' with grain, then sells it ' + (route.length === 1 ? 'straight back on the same pair. One pair has one price, so there is no gap to trade.'
      : 'through ' + route.slice(1).map(function (g) { return G[g].toLowerCase(); }).join(', then ') + '. It gains only while ' + good + ' brings more than it costs.');
    var prices = rows.reduce(function (all, r) { return all.concat(r.cost, r.brings); }, []), low = Math.min.apply(null, prices), span = Math.max.apply(null, prices) - low || 1;
    rows.forEach(function (r) {
      row(body, [r.loops ? 'After loop ' + r.loops : 'Opening quotes', number(r.cost), number(r.brings), percent(r.multiplier)]);
      var scale = node('span', undefined, 'gap-scale'), cost = 100 * (r.cost - low) / span, brings = 100 * (r.brings - low) / span;
      scale.setAttribute('aria-hidden', 'true');
      [['gap-line', Math.min(cost, brings)], ['gap-cost', cost], ['gap-brings', brings]].forEach(function (mark) {
        var n = node('span', undefined, mark[0]); n.style.left = mark[1] + '%'; scale.appendChild(n);
      });
      scale.firstChild.style.width = Math.abs(brings - cost) + '%'; body.lastChild.lastChild.appendChild(scale);
    });
    el('gap-summary').textContent = 'Widest gap left on any of the 64 loops: ' + percent(M.bestLoop(s).multiplier) + (M.bestLoop(s, 100).profitable ? '.' : ', too small for a 100-grain order to gain from. Nobody corrected these quotes; trading did.');
  }
  window.ArbitrageView = { el: el, node: node, number: number, routeText: routeText, quotes: quotes,
    diagram: diagram, matrix: matrix, comparison: comparison, gap: gap, summary: summary, preview: preview, fees: fees, history: history, reveal: reveal };
})();
