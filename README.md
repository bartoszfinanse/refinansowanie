# refinansowanie

Mortgage refinancing calculator for [bartoszfinanse.pl](https://bartoszfinanse.pl/), served at
`https://refinansowanie.bartoszfinanse.pl/`.

Static site: plain HTML, CSS and JavaScript. No framework, no backend, no build step, no cookies
and no external requests.

## What it calculates

Equal instalments (annuity) in PLN: `M = P·r / (1 − (1+r)^−n)`, where `r` is the monthly rate and
`n` the number of months.

- Current vs new instalment, monthly saving, total saving over the remaining term.
- Keeping the current instalment at the new rate: time saved (years and months), new term and
  total saving.
- Refinancing costs are not included. All results are shown as approximations.

## Files

| File | Purpose |
| --- | --- |
| `index.html` | Page markup |
| `styles.css` | Styles |
| `config.js` | Ranges, defaults, promotional periods, contact details (`window.CONFIG`) |
| `i18n.js` | All interface text, Polish (default) and English |
| `calc.js` | Calculation logic, no DOM |
| `app.js` | Config validation, inputs, results, contact links, language toggle |
| `tests/calc.test.js` | Unit tests for the formula |
| `_headers` | Cloudflare Pages security headers |

## Quarterly update (rates and promotional periods)

Everything that changes over time lives in `config.js`. Edit it on GitHub (pencil icon), commit to
`main`, and Cloudflare Pages publishes the new version automatically.

- `newRate` — slider range, step and starting value of the new fixed rate.
- `promoSuggestions` — promotional periods. With an empty list `[]` the period selector and the
  rate suggestion stay hidden. Each entry is `{ periodMonths: <months>, rate: <rate in %> }`;
  `rate` must be inside the `newRate` range.
- `currentRate`, `balance`, `years` — ranges and starting values of the other inputs.
- `phone`, `whatsapp`, `email`, `bookingUrl`, `mainSiteUrl` — contact buttons.

If a value is missing or out of range, the browser console shows an error starting with
`[config.js]`. The affected range falls back to a built-in default and an invalid contact button
is hidden.

After each change, open the page and check the browser console for `[config.js]` errors.

## Tests

Requires Node.js 18 or newer. No dependencies to install.

```
node --test tests/
```

The benchmark case is 400,000 PLN at 6.61% over 6 years against 5.51%: about 6,745 vs 6,537 PLN a
month, about 208 PLN monthly saving and about 14,970 PLN in total.

## Local preview

```
python3 -m http.server 8080
```

Then open `http://localhost:8080/`. Add `?lang=en` for English.

## Cloudflare Pages

| Setting | Value |
| --- | --- |
| Project name | `refinansowanie` |
| Production branch | `main` |
| Framework preset | None |
| Build command | (empty) |
| Build output directory | `/` |
| Custom domain | `refinansowanie.bartoszfinanse.pl` |

`_headers` sets a Content Security Policy that allows only this site's own files plus Cloudflare
Web Analytics. Any other third-party script added later must be allowed there first.
