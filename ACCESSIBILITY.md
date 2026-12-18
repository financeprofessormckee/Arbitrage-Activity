# Accessibility Conformance Report

**Product:** Arbitrage Lab (Friedman Economic Games, Proposal 15), West Texas A&M University, Paul and Virginia Engler College of Business
**Version:** Revised trading lab, commit `32530a0` (the published page matched this commit when tested); the 2.5.3 fix was rechecked at `e2e36ba`
**Report date:** 2026-12-17
**Assessment:** The activity meets every WCAG 2.2 and WCAG 2.1 Level A and AA criterion tested. The one failure found, **2.5.3 Label in Name (Level A)** on the route explorer's "Use route" buttons, was fixed in PR #6. The assessment covers the whole page, including every optional panel. It does not cover the course platform or external hosting.

## Methods and limits

- Read the source (`index.html`, `styles.css`, `js/`, `assets/cob-brand.css`) against the W3C WCAG 2.1 and 2.2 Recommendations. Checked HTML structure, unique IDs, ARIA references, accessible names, roles, states and live regions.
- Used the published page in a Chromium-based browser with external analytics absent (the page makes no other requests). Opened every panel: preview, scenario comparison, best-loop reveal, the 64-route explorer, each self-check, trade history and both disclosures.
- Walked the page with the Tab key and ran a full preview and execute with Enter only. Checked reflow at 320 CSS pixels with every panel open, 200% root text size at desktop width, and the WCAG 1.4.12 text-spacing overrides at 320 pixels.
- Measured contrast with the WCAG relative-luminance formula, from computed colours on the live page and from the stylesheet for states that appear only after an action.
- No screen reader, speech-input software, forced-colours mode, physical phone or student testing was performed. Axe or a similar automated checker was not run.

## WCAG 2.1 conformance

Related criteria share a row when the evidence applies to all of them. Supports means the assessment found no failure. Not Applicable means the activity has no relevant content or action.

| SC | Criterion | Level | Status | Evidence |
|----|------|-------|--------|-------|
| 1.1.1 | Non-text Content | A | Supports | The seal has alternative text. The masthead rule is hidden from assistive technology. The arrows and per-leg quotes in the route diagram are hidden; the same quotes appear in the rate matrix (cells on the route are labelled "In your route") and in the preview table. |
| 1.2.1–1.2.5 | Time-based media | A, AA | Not Applicable | No audio or video. |
| 1.3.1–1.3.3 | Structure, sequence and cues | A | Supports | Landmarks, headings, a labelled fieldset for the route, captioned tables with row and column headers, and a fieldset with legend for each self-check. Reading order matches the visual order. Instructions refer to names, not position or shape. |
| 1.3.4 | Orientation | AA | Supports | No orientation lock. The workbench stacks below 950 pixels. |
| 1.3.5 | Input purpose | AA | Not Applicable | No personal information fields. |
| 1.4.1 | Use of Color | A | Supports | Outcomes are written as Profitable, Neutral or Losing and as signed numbers. Route cells in the matrix are also bold with a 3.4 to 1 outline; the current explorer row is bold and marked `aria-current`; the active self-check has a 2-pixel border and `aria-pressed`. |
| 1.4.2 | Audio Control | A | Not Applicable | No audio. |
| 1.4.3 | Contrast | AA | Supports | Every text pair passes; the lowest is 5.18 to 1. See measured pairs below. |
| 1.4.4 | Resize Text | AA | Supports | At 200% root text size the content wraps, no controls overlap and nothing outside the scrolling tables overflows. |
| 1.4.5 | Images of Text | AA | Supports | Live text throughout. The seal identifies the institution. |
| 1.4.10 | Reflow | AA | Supports | At 320 CSS pixels the page does not scroll horizontally with every panel open. The data tables scroll inside their own keyboard-focusable, labelled regions, which the criterion allows for content that needs two-dimensional layout. |
| 1.4.11 | Non-text Contrast | AA | Supports | Control borders 4.31 to 1, focus outline 13.14 to 1 or more, invalid-field border 7.33 to 1, matrix route outline 3.40 to 1. Disabled controls are exempt. |
| 1.4.12 | Text Spacing | AA | Supports | With line height 1.5, paragraph spacing 2 em, letter spacing 0.12 em and word spacing 0.16 em at 320 pixels, nothing was clipped or overflowed. |
| 1.4.13 | Hover or Focus | AA | Supports | The only hover content is the browser's own `title` tooltip on matrix cells, which repeats each cell's label. |
| 2.1.1–2.1.2 | Keyboard and traps | A | Supports | Every control is reachable with Tab and operable with Enter, Space or arrow keys. The scrolling table regions take focus so they can be scrolled from the keyboard. Focus moves past the last control back to the browser and the skip link. No traps. |
| 2.1.4 | Character shortcuts | A | Not Applicable | No single-character shortcuts. |
| 2.2.1–2.2.2 | Timing and motion | A | Not Applicable | No time limits, animation or automatic updates. Reduced-motion preferences also suppress transitions. |
| 2.3.1 | Flashes | A | Supports | No flashing content. |
| 2.4.1–2.4.3 | Bypass, title and focus order | A | Supports | A skip link is the first focusable item and becomes visible on focus. The page title names the activity. Tab order follows the visual order. Adding or removing a stop moves focus to the affected stop; executing a loop and loading a route from the explorer move focus to Preview loop rather than leaving it on a disabled or removed control. |
| 2.4.4 | Link Purpose | A | Supports | Section links, document links and the source link name their destinations. |
| 2.4.5 | Multiple Ways | AA | Not Applicable | A single page; the in-page section navigation is an extra aid. |
| 2.4.6–2.4.7 | Headings, labels and focus | AA | Supports | Descriptive headings and labels. Every focusable element shows a 3-pixel maroon outline. |
| 2.5.1–2.5.2 | Gestures and cancellation | A | Supports | Single-pointer clicks only, activated on release by native controls. |
| 2.5.3 | Label in Name | A | Supports | Each "Use route" button in the route explorer has an `aria-label` that starts with its visible text, followed by the route (for example "Use route Grain → Tea → Cloth → Grain"), so a speech-input user who says "click Use route" reaches it. Fixed in PR #6 (the label previously began "Use" alone); `tests/dom-tests.cjs` checks it. Every other control's accessible name contains its visible label. |
| 2.5.4 | Motion Actuation | A | Not Applicable | No device motion commands. |
| 3.1.1 | Page language | A | Supports | Root language is English. |
| 3.1.2 | Language of parts | AA | Not Applicable | English throughout. |
| 3.2.1–3.2.2 | Focus and input | A | Supports | Focus never changes context. Changing the scenario restarts holdings and history, but this is a change of content on the same page and the help text attached to the menu says so beforehand. |
| 3.2.3–3.2.4 | Consistency | AA | Supports | One page with consistent controls and terms. |
| 3.3.1–3.3.2 | Errors and labels | A | Supports | Every field and route stop has a visible label. Invalid amounts and routes are described in text next to the field, marked `aria-invalid`, announced in the status region and focused. Checking a self-check without previewing or choosing an answer explains what is missing. |
| 3.3.3 | Error Suggestion | AA | Supports | Messages say what to change, for example the allowed amount range or that the route must be previewed again. |
| 3.3.4 | Error Prevention | AA | Not Applicable | No legal, financial or stored-data transactions; trades are simulated and reset on reload. |
| 4.1.1 | Parsing | A | Supports | No duplicate IDs; every `aria-labelledby` and `aria-describedby` target exists; elements nest and close correctly. Retained for WCAG 2.1 only. |
| 4.1.2 | Name, Role, Value | A | Supports | Native controls throughout. Self-check buttons expose `aria-pressed`, the explorer exposes the current route with `aria-current`, and disclosures use `details` and `summary`. (The route diagram's `aria-labelledby` on a plain `div` has no effect, but its heading already labels it, so nothing is lost.) |
| 4.1.3 | Status Messages | AA | Supports | One polite, atomic status region announces previews, executions, errors, resets, comparisons, reveals, explorer counts, self-check results and the CSV download. |

## Additional WCAG 2.2 criteria

| SC | Criterion | Level | Status | Evidence |
|----|------|-------|--------|-------|
| 2.4.11 | Focus Not Obscured | AA | Supports | No sticky headers or overlays. |
| 2.5.7 | Dragging Movements | AA | Supports | No dragging. |
| 2.5.8 | Target Size | AA | Supports | Buttons, fields, links and summaries are at least 44 CSS pixels tall. The self-check radio buttons are 19 pixels, but each sits in a full-width label at least 44 pixels tall that also selects it. |
| 3.2.6 | Consistent Help | A | Not Applicable | No repeated help mechanism. |
| 3.3.7 | Redundant Entry | A | Not Applicable | Nothing entered earlier is asked for again. |
| 3.3.8 | Accessible Authentication | AA | Not Applicable | No authentication. |

## ADA Title II

The U.S. Department of Justice's April 2024 Title II rule adopts WCAG 2.1 Level AA as the technical standard for state and local government web content. This activity meets every criterion of that standard tested.

## Measured contrast

Ratios use WCAG relative luminance. The minimum is 4.5 to 1 for ordinary text, 3 to 1 for large text and for the non-text indicators at the end of the table.

| Element | Foreground | Background | Ratio | Result |
|---------|-----------|-----------|-------|--------|
| Body and headings | #28262b | #ffffff | 14.97 | Pass |
| Intro and hero text | #28262b | #f8f6f3 | 13.88 | Pass |
| Principle panel | #28262b | #efe8e9 | 12.40 | Pass |
| Eyebrows and links | #5c0025 | #f8f6f3 | 13.14 | Pass |
| Principle eyebrow | #5c0025 | #efe8e9 | 11.74 | Pass |
| Holdings figures | #5c0025 | #ffffff | 14.17 | Pass |
| Muted labels and help | #625d65 | #ffffff | 6.42 | Pass |
| Subtitle, status and footer | #625d65 | #f8f6f3 | 5.95 | Pass |
| Result labels, profitable | #625d65 | #f1f5f2 | 5.83 | Pass |
| Result labels, losing | #625d65 | #fff3eb | 5.89 | Pass |
| Result labels, neutral | #625d65 | #f2eff4 | 5.63 | Pass |
| Reveal panel muted text | #625d65 | #f8f3f5 | 5.84 | Pass |
| Matrix and table headers | #28262b | #f5f2f3 | 13.46 | Pass |
| Route cells and current explorer row | #47001d | #f0dce5 | 12.50 | Pass |
| Route diagram goods | #28262b | #fbf6f8 | 14.00 | Pass |
| Active self-check | #5c0025 | #f7edf2 | 12.38 | Pass |
| Self-check evidence | #28262b | #f8f5f6 | 13.82 | Pass |
| Error text | #923200 | #ffffff | 7.84 | Pass |
| Success text | #1d6835 | #ffffff | 6.81 | Pass |
| Primary button | #ffffff | #5c0025 | 14.17 | Pass |
| Primary button, hover | #ffffff | #3c0018 | 17.42 | Pass |
| Secondary button, hover | #28262b | #f5edf1 | 13.03 | Pass |
| Disabled button (exempt) | #686269 | #f1eff0 | 5.18 | Pass |
| Masthead university | #2a2a2a | #ffffff | 14.35 | Pass |
| Masthead college | #6b6b6b | #ffffff | 5.33 | Pass |
| Control border | #81777e | #ffffff | 4.31 | Pass |
| Invalid-field border | #9a3400 | #ffffff | 7.33 | Pass |
| Matrix route outline | #af7d92 | #ffffff | 3.40 | Pass |
| Focus outline | #5c0025 | #f8f6f3 | 13.14 | Pass |
