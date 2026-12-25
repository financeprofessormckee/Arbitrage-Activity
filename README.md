# Arbitrage

**[Click Here to Launch the Interactive Activity](https://financeprofessormckee.github.io/Arbitrage-Activity/)**

> **Status:** revised development version (November 2026), under review with David Friedman.
> Audited against WCAG 2.2 AA in December 2026 ([ACCESSIBILITY.md](ACCESSIBILITY.md)).
> It meets every Level A and AA criterion tested; screen readers were not tested.
> Review notes for this revision are in [REVIEW.md](REVIEW.md).

Discover profitable locked-quote loops and how consistent rates remove the opportunity. Starting with 100 grain, students choose a route through grain, cloth, copper, tea, and salt, preview each conversion, and execute the loop at locked quotes. A reveal searches all 64 routes for the best loop without changing the student's holdings. This revision is a trading lab with scenario comparison and a route explorer that stays open and highlights the current route. In the Responsive rates scenario, students' own trades move the quotes until the gap closes.

## Educator Guide: Classroom Integration

This activity is a browser adaptation of Proposal 15 in David Friedman's
[Living Paper](http://daviddfriedman.com/Living_Paper/living_paper.htm) catalog of teaching programs
([original program descriptions](http://daviddfriedman.com/Living_Paper/Program_Descriptions/program_descriptions.htm)).

### The Economic Model

* **Quotes:** reciprocal exchange rates with no fees, and no price impact outside Responsive rates. After a preview, an optional
  comparison shows what a hypothetical fee per conversion would do to the loop, and the fee at
  which it breaks even. Executed trades never pay a fee.
* **Scenarios:** inconsistent quotes (a profitable loop exists) versus corrected quotes (every loop is neutral), and
  responsive quotes, which open inconsistent and move as the student trades.
* **Responsive rates:** Friedman's price-model version 2. Every 100 grain's worth traded on a pair moves its quote by 1%
  of its opening value, and an order gets the quote it leaves behind. Repeating the opening loop with 100 grain gains
  five times and then loses. Trading the best loop each time leaves nothing to gain from another 100 grain after nine
  loops, with holdings of about 174.
* **Self-checks:** five optional prompts on consistency, a 20% gain, the reverse loss, corrected quotes, and a gain
  that shrinks with each trade.

The full model, its adaptations from Friedman's description, and acceptance cases are in
[SPECIFICATION.md](SPECIFICATION.md). The recorded source brief is in [DESIGN.md](DESIGN.md).

### Running it locally

Open `index.html` in a browser. There's no build step, installation, or server, and
everything is local. Model tests run with Node: `node tests/model-tests.cjs`.

### License and Citation

The source code for this web application is licensed under the [MIT License](LICENSE). You
are free to use, modify, and distribute the software, consistent with the Living Paper's
request that code based on Friedman's proposals remain open source.

The economic concepts are David Friedman's. The West Texas A&M University name, seal, and
branding assets are not covered by the license and do not imply institutional endorsement
of derivative works. If you use or adapt this activity, please cite this repository.

---
*Economic concepts: [David Friedman](http://daviddfriedman.com/Living_Paper/living_paper.htm). Development: [Eric McKee](https://github.com/financeprofessormckee),
Paul and Virginia Engler College of Business, West Texas A&M University.*
