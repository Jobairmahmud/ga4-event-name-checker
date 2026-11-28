// Run: node test.js
const assert = require('node:assert');
const { check, checkName } = require('./checker.js');

assert.deepStrictEqual(checkName('purchase', 'event'), []);
assert.ok(checkName('session_start', 'event').some((i) => i.msg.startsWith('Reserved')));
assert.ok(checkName('google_click', 'event').some((i) => i.msg.includes('reserved prefix')));
assert.ok(checkName('1st_click', 'event').some((i) => i.msg.includes('start with a letter')));
assert.ok(checkName('form-submit', 'event').some((i) => i.msg.includes('underscores')));
assert.ok(checkName('a'.repeat(41), 'event').some((i) => i.msg.includes('41 characters')));
assert.ok(checkName('AddToCart', 'event').some((i) => i.msg.includes('"add_to_cart"')));

const r = check('purchase value=10 currency=USD\nPurchase\nlead_form_submit form_id=' + 'x'.repeat(101));
assert.strictEqual(r.summary.events, 3);
assert.ok(r.rows[1].issues.some((i) => i.msg.includes('Also sent as "purchase"')));
assert.ok(r.rows[2].params[0].issues.some((i) => i.msg.includes('cuts it at 100')));

const j = check('[{"event":"generate_lead","params":{"lead_source":"form"}}]');
assert.strictEqual(j.summary.errors + j.summary.warnings, 0);

console.log('all tests passed');
