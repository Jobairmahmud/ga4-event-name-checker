# GA4 Event Name Checker

Check GA4 event and parameter names before you ship them. One wrong capital letter or a reserved name can split a conversion into two events or get it dropped, and you only find out weeks later in the reports.

**[Try it live](https://jobairmahmud.github.io/ga4-event-name-checker/)**. It runs in your browser and sends nothing anywhere.

![Screenshot of the checker](screenshot.png)

## What it checks

| Rule | Why it matters |
|---|---|
| Event and parameter names up to 40 characters | Longer names are rejected |
| Starts with a letter; only letters, numbers and `_` | `lead-form-submit` is not a valid name |
| Reserved events such as `session_start` and `first_visit` | GA4 collects these itself |
| Reserved prefixes `_`, `ga_`, `google_` and `firebase_` | Events with these prefixes are dropped |
| Capitals and case duplicates (`Purchase` vs `purchase`) | GA4 is case-sensitive, so you get two events |
| Near-misses of recommended events (`AddToCart` → `add_to_cart`) | Recommended names unlock GA4 ecommerce reports and Google Ads imports |
| Up to 25 parameters per event; values up to 100 characters | Extra parameters are dropped and long values are cut |

## Input formats

One event per line:

```
purchase transaction_id value currency
generate_lead lead_source=website
```

Or a JSON array:

```json
[{ "event": "generate_lead", "params": { "lead_source": "website" } }]
```

## Use it in code

`checker.js` has no dependencies and works in Node:

```js
const { check } = require('./checker.js');
console.log(check('Purchase value').summary); // { events: 1, errors: 0, warnings: 1 }
```

Run the tests with `node test.js`.

## About

Built by [Jobair Mahmud](https://jobairmahmud.com/), a GA4, server-side GTM and Meta CAPI tracking consultant. I audit and fix tracking for agencies and ecommerce brands. Need a full tracking audit? [Get in touch](https://jobairmahmud.com/contact-me/).

MIT licensed.
