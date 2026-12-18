/* calc.js — czysta logika obliczeń (bez DOM); testy: node --test tests/ */
(function (root) {
  'use strict';

  /** Rata równa (annuitetowa): M = P·r / (1 − (1+r)^−n), r = stopa miesięczna, n = liczba miesięcy. */
  function annuity(principal, annualRatePct, months) {
    if (!(principal > 0) || !(months > 0) || !(annualRatePct >= 0) ||
        !isFinite(principal) || !isFinite(months) || !isFinite(annualRatePct)) return NaN;
    var r = annualRatePct / 100 / 12;
    if (r === 0) return principal / months;
    return principal * r / (1 - Math.pow(1 + r, -months));
  }

  /** Porównanie raty obecnej i nowej na tym samym okresie. */
  function compare(principal, currentRatePct, newRatePct, months) {
    var oldInstalment = annuity(principal, currentRatePct, months);
    var newInstalment = annuity(principal, newRatePct, months);
    var monthlySaving = oldInstalment - newInstalment;
    return {
      oldInstalment: oldInstalment,
      newInstalment: newInstalment,
      monthlySaving: monthlySaving,
      totalSaving: monthlySaving * months
    };
  }

  /**
   * Scenariusz "zachowuję dotychczasową ratę": spłata saldem przy nowej stopie ratą `payment`.
   * Ostatnia rata jest wyrównująca (niższa). Zwraca null, gdy rata nie pokrywa odsetek
   * albo spłata nie kończy się w `months`.
   */
  function keepInstalment(principal, newRatePct, months, payment) {
    if (!(principal > 0) || !(months > 0) || !(payment > 0) || !(newRatePct >= 0)) return null;
    var r = newRatePct / 100 / 12;
    if (payment <= principal * r) return null;
    var balance = principal, paid = 0, m = 0, last = 0;
    while (balance > 0.005) {
      if (m >= months) return null;
      var due = balance * (1 + r);
      last = Math.min(payment, due);
      balance = due - last;
      paid += last;
      m++;
    }
    return {
      months: m,
      monthsSaved: months - m,
      lastPayment: last,
      totalPaid: paid,
      totalSaving: payment * months - paid
    };
  }

  /** Liczba miesięcy rozbita na pełne lata i pozostałe miesiące, np. 47 → { years: 3, months: 11 }. */
  function splitMonths(totalMonths) {
    var n = Math.max(0, Math.round(totalMonths));
    return { years: Math.floor(n / 12), months: n % 12 };
  }

  var api = { annuity: annuity, compare: compare, keepInstalment: keepInstalment, splitMonths: splitMonths };
  root.RefiCalc = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
