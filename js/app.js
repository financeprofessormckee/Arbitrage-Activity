/* Economic concepts: David Friedman. Development: Eric McKee. */
(function () {
  'use strict';
  var M = window.ArbitrageModel, V = window.ArbitrageView, el = V.el;
  var state = M.start(), route = [3, 2], currentPreview = null, activePrompt = null;
  function announce(message) { el('status').textContent = message; }
  function clearErrors() {
    ['amount', 'route'].forEach(function (key) { el(key + '-error').textContent = ''; el(key + '-error').hidden = true; });
    el('amount').removeAttribute('aria-invalid');
    el('route-selectors').querySelectorAll('select').forEach(function (select) { select.removeAttribute('aria-invalid'); });
  }
  function showErrors(errors) {
    clearErrors();
    ['route', 'amount'].forEach(function (key) {
      if (!errors[key]) return;
      el(key + '-error').textContent = errors[key]; el(key + '-error').hidden = false;
      if (key === 'amount') el('amount').setAttribute('aria-invalid', 'true');
      else el('route-selectors').querySelectorAll('select').forEach(function (select) { select.setAttribute('aria-invalid', 'true'); });
    });
    announce('Loop not applied. ' + Object.values(errors).join(' '));
    if (errors.route) el('route-selectors').querySelector('select').focus();
    else if (errors.amount) el('amount').focus();
  }
  function clearSuccess() { el('prompt-result').textContent = ''; el('prompt-result').className = ''; }
  function invalidate(message) {
    currentPreview = null; el('execute').disabled = true; V.preview(null); V.fees(null);
    el('compare-scenarios').disabled = true; el('comparison-panel').hidden = true;
    el('prompt-preview-summary').textContent = 'Preview the loaded loop to see the evidence for your answer.';
    el('reveal-panel').hidden = true; clearErrors(); clearSuccess();
    if (message) announce(message);
  }
  function refreshOptions() {
    el('route-selectors').querySelectorAll('select').forEach(function (select, i) {
      Array.from(select.options).forEach(function (option) { option.disabled = route.indexOf(Number(option.value)) !== -1 && Number(option.value) !== route[i]; });
    });
    el('add-stop').disabled = route.length === 4; el('remove-stop').disabled = route.length === 1;
    V.diagram(route, state); V.matrix(state, route); V.gap(state, route); markExplorerRoute();
  }
  // The explorer depends only on the current quotes, so it stays open across route and amount edits;
  // the row matching the current route is marked.
  function markExplorerRoute() {
    var key = route.join(',');
    Array.from(el('explorer-table').tBodies[0].rows).forEach(function (tr) {
      if (tr.dataset.route === key) tr.setAttribute('aria-current', 'true'); else tr.removeAttribute('aria-current');
    });
  }
  function buildRoute() {
    var container = el('route-selectors'); container.replaceChildren();
    route.forEach(function (good, i) {
      var box = V.node('div'), label = V.node('label', 'Stop ' + (i + 1)), select = V.node('select');
      select.id = 'stop-' + (i + 1); label.htmlFor = select.id; select.setAttribute('aria-describedby', 'route-help route-error');
      for (var g = 1; g <= 4; g++) { var option = V.node('option', M.goods[g]); option.value = String(g); select.appendChild(option); }
      select.value = String(good);
      select.addEventListener('change', function () { route[i] = Number(select.value); invalidate('Route changed. Preview it again before executing.'); refreshOptions(); });
      box.append(label, select); container.appendChild(box);
    });
    refreshOptions();
  }
  function markPrompt() {
    el('prompt-buttons').querySelectorAll('button').forEach(function (button) {
      button.setAttribute('aria-pressed', String(button.id === 'prompt-' + activePrompt));
    });
  }
  function clearPrompt() { activePrompt = null; el('prompt-panel').hidden = true; clearSuccess(); markPrompt(); }
  function restart(id, keepPrompt) {
    state = M.start(id); route = [3, 2]; el('scenario').value = id; el('amount').value = '100';
    var moves = !!M.scenario(id).moves; // Page copy that depends on this is written both ways in index.html.
    document.querySelectorAll('[data-quotes]').forEach(function (n) { n.hidden = (n.dataset.quotes === 'moving') !== moves; });
    invalidate(); el('explorer-panel').hidden = true; if (!keepPrompt) clearPrompt(); buildRoute(); V.quotes(state); V.summary(state); V.history(state);
  }
  el('scenario').addEventListener('change', function () {
    restart(el('scenario').value, false); announce('Loaded ' + M.scenario(state.scenario).title + '. Holdings restarted at 100 grain; history cleared.');
  });
  el('restart').addEventListener('click', function () { restart(state.scenario, false); announce('Restarted this scenario at 100 grain. History, preview, and self-check cleared.'); });
  el('add-stop').addEventListener('click', function () {
    if (route.length >= 4) return;
    route.push([1, 2, 3, 4].find(function (g) { return route.indexOf(g) === -1; }));
    invalidate('Stop added. Preview the new route.'); buildRoute(); el('stop-' + route.length).focus();
  });
  el('remove-stop').addEventListener('click', function () {
    if (route.length <= 1) return;
    route.pop(); invalidate('Last stop removed. Preview the new route.'); buildRoute(); el('stop-' + route.length).focus();
  });
  el('reverse-route').addEventListener('click', function () {
    route.reverse(); invalidate('Route reversed. Preview it to compare the reciprocal multiplier.'); buildRoute();
  });
  el('amount').addEventListener('input', function () { invalidate('Amount changed. Preview it again before executing.'); });
  el('all-holdings').addEventListener('click', function () { el('amount').value = String(state.balance); invalidate('Amount set to all ' + V.number(state.balance) + ' grain. Preview before executing.'); });
  function previewLoop() {
    invalidate();
    var p = M.preview(state, route, el('amount').value);
    if (!p.ok) { showErrors(p.errors); return; }
    // The fee what-if assumes fixed quotes, so it is not offered where the order itself moves them.
    currentPreview = p; V.preview(p); V.fees(M.scenario(state.scenario).moves ? null : p, el('fee').value); el('execute').disabled = false; el('compare-scenarios').disabled = false;
    el('prompt-preview-summary').textContent = el('preview-summary').textContent;
    announce(p.classification + ' preview. ' + V.number(p.amount) + ' grain would return ' + V.number(p.returned) + ' grain, multiplier ' + V.number(p.multiplier) + '. No trade executed.');
  }
  el('trade-form').addEventListener('submit', function (event) {
    event.preventDefault(); previewLoop();
  });
  el('preview-prompt').addEventListener('click', previewLoop);
  el('execute').addEventListener('click', function () {
    if (!currentPreview) return;
    // Read current controls and revalidate; never execute a stale or invalid preview.
    if (currentPreview.amount !== Number(el('amount').value) || JSON.stringify(currentPreview.route) !== JSON.stringify(route) || currentPreview.before !== state.balance) {
      invalidate('Preview is out of date. Preview the current route and amount again.'); return;
    }
    var result = M.execute(state, route, el('amount').value);
    if (!result.ok) { invalidate(); showErrors(result.errors); return; }
    state = result.state; el('amount').value = String(Math.min(result.preview.amount, state.balance));
    invalidate(); V.summary(state); V.history(state);
    var moved = 'Quotes unchanged.';
    if (M.scenario(state.scenario).moves) {
      V.quotes(state); refreshOptions(); if (!el('explorer-panel').hidden) renderExplorer();
      var gap = M.priceGap(state, route).pop();
      moved = 'One ' + M.goods[route[0]].toLowerCase() + ' now costs ' + V.number(gap.cost) + ' grain and brings ' + V.number(gap.brings) + '.' + (M.bestLoop(state, 100).profitable ? '' : ' No loop would now gain from a 100-grain order.');
    }
    announce('Executed ' + V.routeText(route) + '. Returned ' + V.number(result.preview.returned) + ' grain; holdings now ' + V.number(state.balance) + ' grain. ' + moved + ' Preview again for another trade.');
    // Execute becomes disabled; move focus to the next usable action rather than leaving it on a disabled control.
    el('preview').focus();
  });
  el('reveal').addEventListener('click', function () {
    var amount = el('amount').value, error = M.amountError(amount, state.balance);
    if (error) { showErrors({ amount: error }); return; }
    var best = M.bestLoop(state, Number(amount)), p = M.preview(state, best.route, amount);
    if (!p.ok) { showErrors(p.errors); return; }
    clearErrors(); V.reveal(best, p);
    announce(best.profitable ? 'Best loop revealed: ' + V.routeText(best.route) + ', multiplier ' + V.number(best.multiplier) + '. Your route and holdings are unchanged.' : 'Searched all 64 routes. ' + (p.classification === 'Losing' ? 'No loop gains from an order this size.' : 'No profitable loop exists at these quotes.'));
  });
  el('fee').addEventListener('input', function () { if (currentPreview) V.fees(currentPreview, el('fee').value); });
  el('compare-scenarios').addEventListener('click', function () {
    if (!currentPreview) return;
    V.comparison(state, route, currentPreview.amount);
    announce('Compared the same route and amount across all three scenarios and the reverse direction. No trade executed; your market and holdings are unchanged.');
  });
  function renderExplorer() {
    var filter = el('route-filter').value, counts = {Profitable:0, Neutral:0, Losing:0};
    var ranking = {Profitable:0, Neutral:1, Losing:2};
    var loops = M.enumerate(state, 100).sort(function (a, b) {
      var difference = ranking[a.classification] - ranking[b.classification] || a.route.length - b.route.length;
      if (difference) return difference;
      for (var i = 0; i < a.route.length; i++) if (a.route[i] !== b.route[i]) return a.route[i] - b.route[i];
      return 0;
    });
    loops.forEach(function (loop) { counts[loop.classification]++; });
    var filtered = loops.filter(function (loop) { return filter === 'all' || loop.classification === filter; });
    el('explorer-summary').textContent = M.scenario(state.scenario).title + ': ' + counts.Profitable + ' profitable, ' + counts.Neutral + ' neutral, ' + counts.Losing + ' losing. Showing ' + filtered.length + ' of 64 routes.';
    var body = el('explorer-table').tBodies[0]; body.replaceChildren();
    filtered.forEach(function (loop) {
      var tr = V.node('tr'), heading = V.node('th', V.routeText(loop.route)); heading.scope = 'row'; tr.dataset.route = loop.route.join(','); tr.appendChild(heading);
      [loop.classification, V.number(loop.multiplier) + '×', V.number(100 * loop.multiplier)].forEach(function (value) { tr.appendChild(V.node('td', value)); });
      var cell = V.node('td'), button = V.node('button', 'Use route'); button.type = 'button'; button.setAttribute('aria-label', 'Use route ' + V.routeText(loop.route));
      button.addEventListener('click', function () {
        route = loop.route.slice(); invalidate('Route loaded from the explorer. Preview it before executing. Holdings and history are unchanged.'); buildRoute(); el('preview').focus();
      });
      cell.appendChild(button); tr.appendChild(cell); body.appendChild(tr);
    });
    markExplorerRoute(); el('explorer-empty').hidden = filtered.length !== 0; el('explorer-panel').hidden = false;
  }
  el('explore-routes').addEventListener('click', function () {
    el('route-filter').value = 'all'; renderExplorer(); announce(el('explorer-summary').textContent + ' No trade executed.');
  });
  el('route-filter').addEventListener('change', function () { renderExplorer(); announce(el('explorer-summary').textContent); });
  el('download-history').addEventListener('click', function () {
    if (!state.history.length) return;
    var blob = new Blob([M.historyCSV(state)], {type:'text/csv;charset=utf-8'}), url = URL.createObjectURL(blob);
    var link = V.node('a'); link.href = url; link.download = 'arbitrage-' + state.scenario + '-history.csv';
    document.body.appendChild(link); link.click(); link.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
    announce('Trade history downloaded as CSV. Values retain calculation precision.');
  });
  M.prompts.forEach(function (info) {
    var button = V.node('button', info.title); button.type = 'button'; button.id = 'prompt-' + info.id;
    button.setAttribute('aria-pressed', 'false');
    button.addEventListener('click', function () {
      var task = M.prompt(info.id); restart(task.scenario, true); activePrompt = task.id; markPrompt();
      route = task.route.slice(); buildRoute(); el('prompt-panel').hidden = false;
      el('prompt-title').textContent = task.title; el('prompt-question').textContent = task.question;
      var options = el('prompt-options'); options.replaceChildren();
      task.options.forEach(function (option, i) {
        var label = V.node('label', undefined, 'answer'), radio = V.node('input'), text = V.node('span', option[1]);
        radio.type = 'radio'; radio.name = 'prompt-answer'; radio.value = option[0]; radio.id = 'answer-' + i; label.htmlFor = radio.id;
        radio.addEventListener('change', clearSuccess); label.append(radio, text); options.appendChild(label);
      });
      announce(task.title + ' loaded. Holdings and history restarted. Preview ' + V.routeText(route) + ', then choose an answer.');
    });
    el('prompt-buttons').appendChild(button);
  });
  el('check-prompt').addEventListener('click', function () {
    if (!activePrompt) return;
    var selected = el('prompt-options').querySelector('input:checked');
    var result = M.checkPrompt(activePrompt, state, currentPreview, selected ? selected.value : '');
    el('prompt-result').textContent = result.message; el('prompt-result').className = result.complete ? 'success' : '';
    announce(result.message);
  });
  restart('opportunity', false);
})();
