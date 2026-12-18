'use strict';
// Testy jednostkowe wzoru. Uruchomienie: node --test tests/
const test = require('node:test');
const assert = require('node:assert/strict');
const C = require('../calc.js');

function near(actual, expected, tol, label) {
  assert.ok(Math.abs(actual - expected) <= tol,
    `${label || 'value'}: expected ${expected} ±${tol}, got ${actual}`);
}

test('benchmark: 400 000 PLN, 6.61%, 6 lat → rata ok. 6 745 PLN', () => {
  near(C.annuity(400000, 6.61, 72), 6745, 1, 'old instalment');
});

test('benchmark: 400 000 PLN, 5.51%, 6 lat → rata ok. 6 537 PLN', () => {
  near(C.annuity(400000, 5.51, 72), 6537, 1, 'new instalment');
});

test('benchmark: oszczędność ok. 208 PLN/mies. i ok. 14 970 PLN łącznie', () => {
  const r = C.compare(400000, 6.61, 5.51, 72);
  near(r.monthlySaving, 208, 1, 'monthly saving');
  near(r.totalSaving, 14970, 15, 'total saving');
  near(r.totalSaving, r.monthlySaving * 72, 1e-6, 'total = monthly × n');
});

test('wzór: M = P·r / (1 − (1+r)^−n) dla wartości policzonej ręcznie', () => {
  // 100 000 PLN, 12% rocznie (r = 0.01), 12 miesięcy → 8 884.88 PLN
  near(C.annuity(100000, 12, 12), 8884.88, 0.01, 'textbook annuity');
});

test('stopa 0% → rata = P / n', () => {
  near(C.annuity(120000, 0, 120), 1000, 1e-9, 'zero rate');
});

test('n = 1 → rata = P·(1 + r)', () => {
  near(C.annuity(1000, 12, 1), 1010, 1e-9, 'single month');
});

test('harmonogram z ratą annuitetową kończy się saldem 0', () => {
  const P = 400000, r = 5.51 / 1200, M = C.annuity(P, 5.51, 72);
  let b = P;
  for (let i = 0; i < 72; i++) b = b * (1 + r) - M;
  near(b, 0, 0.01, 'final balance');
});

test('niższa stopa → niższa rata; równa stopa → brak oszczędności', () => {
  assert.ok(C.annuity(400000, 5.51, 72) < C.annuity(400000, 6.61, 72));
  near(C.compare(400000, 6, 6, 72).monthlySaving, 0, 1e-9, 'equal rates');
});

test('błędne dane → NaN', () => {
  assert.ok(Number.isNaN(C.annuity(0, 5, 12)), 'zero principal');
  assert.ok(Number.isNaN(C.annuity(1000, 5, 0)), 'zero months');
  assert.ok(Number.isNaN(C.annuity(1000, -1, 12)), 'negative rate');
  assert.ok(Number.isNaN(C.annuity(NaN, 5, 12)), 'NaN principal');
});

test('zachowanie starej raty (benchmark): 70 rat zamiast 72, oszczędność ok. 17 624 PLN', () => {
  const M = C.annuity(400000, 6.61, 72), k = C.keepInstalment(400000, 5.51, 72, M);
  assert.notEqual(k, null);
  assert.equal(k.months, 70);
  assert.equal(k.monthsSaved, 2);
  near(k.totalSaving, 17624, 2, 'total saving');
  assert.ok(k.lastPayment > 0 && k.lastPayment <= M, 'last payment is a balancing one');
  // zgodność z postacią zamkniętą: n' = −ln(1 − P·r/M) / ln(1 + r)
  const r = 5.51 / 1200, nExact = -Math.log(1 - 400000 * r / M) / Math.log(1 + r);
  assert.equal(Math.ceil(nExact), k.months);
});

test('zachowanie starej raty przy tej samej stopie → ten sam okres, zero oszczędności', () => {
  const M = C.annuity(250000, 6, 120), k = C.keepInstalment(250000, 6, 120, M);
  assert.equal(k.months, 120);
  near(k.totalSaving, 0, 0.01, 'no saving');
});

test('zachowanie starej raty: rata niepokrywająca odsetek → null', () => {
  assert.equal(C.keepInstalment(400000, 6, 420, 1500), null);
});

test('miesiące → lata i miesiące: 47 → 3 lata 11 mies.', () => {
  assert.deepEqual(C.splitMonths(47), { years: 3, months: 11 });
  assert.deepEqual(C.splitMonths(2), { years: 0, months: 2 });
  assert.deepEqual(C.splitMonths(24), { years: 2, months: 0 });
  assert.deepEqual(C.splitMonths(0), { years: 0, months: 0 });
});
