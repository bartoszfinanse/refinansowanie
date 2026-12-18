/* app.js — walidacja config, pola, wyniki, kontakt, język */
(function () {
  'use strict';
  var C = window.RefiCalc;
  var I18N = window.I18N;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  /* ---------------- config: validation with clear console errors ---------------- */
  var FALLBACK = {
    newRate:     { min: 4.5, max: 6, step: 0.01, default: 5.25 },
    currentRate: { min: 1, max: 11, step: 0.01, default: 7 },
    balance:     { min: 50000, max: 3000000, step: 1000, default: 300000 },
    years:       { min: 1, max: 35, step: 1, default: 20 }
  };
  // Granice zdroworozsądkowe (ochrona przed literówką). Właściwe zakresy ustawia config.js.
  var HARD = {
    newRate:     { min: 0, max: 25 },
    currentRate: { min: 0, max: 25 },
    balance:     { min: 1, max: 100000000 },
    years:       { min: 1, max: 50 }
  };
  function cfgError(msg) { console.error('[config.js] ' + msg); }

  function resolveConfig(raw) {
    var out = { promoSuggestions: [] };
    if (!raw || typeof raw !== 'object') {
      cfgError('window.CONFIG is missing. Using built-in fallback ranges; contact buttons are hidden.');
      raw = {};
    }
    Object.keys(FALLBACK).forEach(function (key) {
      var r = raw[key], good = true;
      if (!r || typeof r !== 'object') { cfgError(key + ' is missing.'); good = false; }
      else {
        ['min', 'max', 'step', 'default'].forEach(function (p) {
          if (typeof r[p] !== 'number' || !isFinite(r[p])) { cfgError(key + '.' + p + ' is missing or not a number.'); good = false; }
        });
        if (good) {
          if (!(r.min < r.max)) { cfgError(key + ': min (' + r.min + ') must be lower than max (' + r.max + ').'); good = false; }
          if (!(r.step > 0)) { cfgError(key + '.step must be greater than 0.'); good = false; }
          if (r.min < HARD[key].min || r.max > HARD[key].max) {
            cfgError(key + ' range ' + r.min + '–' + r.max + ' is outside the allowed ' + HARD[key].min + '–' + HARD[key].max + '.'); good = false;
          }
          if (r.default < r.min || r.default > r.max) {
            cfgError(key + '.default (' + r.default + ') is outside ' + r.min + '–' + r.max + '.'); good = false;
          }
        }
      }
      if (!good) cfgError(key + ': using the built-in fallback ' + JSON.stringify(FALLBACK[key]) + '.');
      out[key] = good ? { min: r.min, max: r.max, step: r.step, default: r.default } : FALLBACK[key];
    });

    function str(key, re, hint) {
      var v = raw[key];
      if (typeof v !== 'string' || v.trim() === '') { cfgError(key + ' is missing. The related button is hidden.'); return null; }
      if (re && !re.test(v)) { cfgError(key + ' ("' + v + '") is invalid: ' + hint + ' The related button is hidden.'); return null; }
      return v;
    }
    function url(key) {
      var v = str(key);
      if (!v) return null;
      try { var u = new URL(v); if (u.protocol !== 'https:') throw new Error('not https'); return u.href; }
      catch (e) { cfgError(key + ' ("' + v + '") must be a full https:// URL. The related button is hidden.'); return null; }
    }
    out.phone = str('phone', /^\+[1-9]\d{7,14}$/, 'expected international format, e.g. +48XXXXXXXXX.');
    out.whatsapp = str('whatsapp', /^[1-9]\d{7,14}$/, 'expected digits only in international format, without "+" or spaces.');
    out.email = str('email', /^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'expected an e-mail address.');
    out.bookingUrl = url('bookingUrl');
    out.mainSiteUrl = url('mainSiteUrl');

    if (!Array.isArray(raw.promoSuggestions)) {
      cfgError('promoSuggestions is missing or not an array. Use [] to hide the promotional period selector.');
    } else {
      raw.promoSuggestions.forEach(function (p, i) {
        var okP = p && Number.isInteger(p.periodMonths) && p.periodMonths > 0;
        var okR = p && typeof p.rate === 'number' && p.rate >= out.newRate.min && p.rate <= out.newRate.max;
        if (!okP) cfgError('promoSuggestions[' + i + '].periodMonths must be a positive whole number. Entry skipped.');
        else if (!okR) cfgError('promoSuggestions[' + i + '].rate must be a number within ' + out.newRate.min + '–' + out.newRate.max + '. Entry skipped.');
        else out.promoSuggestions.push({ periodMonths: p.periodMonths, rate: Math.round(p.rate * 100) / 100 });
      });
    }
    return out;
  }
  var cfg = resolveConfig(window.CONFIG);

  var mainHost = cfg.mainSiteUrl ? new URL(cfg.mainSiteUrl).hostname.replace(/^www\./, '') : '';

  /* ---------------- language ---------------- */
  var lang = 'pl';
  try {
    var q = new URLSearchParams(location.search).get('lang');
    if (q && I18N[q]) lang = q;
  } catch (e) {}

  function t(key, params) {
    var s = (I18N[lang] && I18N[lang][key]);
    if (s == null) { s = I18N.pl[key]; if (s == null) { console.error('[i18n.js] missing key: ' + key); return key; } }
    if (params && typeof s === 'string') {
      Object.keys(params).forEach(function (k) { s = s.split('{' + k + '}').join(params[k]); });
    }
    // polska typografia: jednoliterowe spójniki i przyimki nie zostają na końcu wiersza
    if (lang === 'pl' && typeof s === 'string') s = s.replace(/(^|[\s(>])([aiouwzAIOUWZ]) /g, '$1$2\u00A0');
    return s;
  }
  function plural(key, n) {
    var f = t('plural.' + key);
    if (lang === 'pl') {
      var n10 = n % 10, n100 = n % 100;
      if (n === 1) return f[0];
      if (n10 >= 2 && n10 <= 4 && !(n100 >= 12 && n100 <= 14)) return f[1];
      return f[2];
    }
    return n === 1 ? f[0] : f[1];
  }

  /* ---------------- formatting ---------------- */
  var NBSP = '\u00A0';
  function group(n, sep) { return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, sep); }
  function fmtInt(n) { return group(Math.abs(n), lang === 'pl' ? NBSP : ','); }
  function fmtMoney(n) { return fmtInt(n) + NBSP + t('cur'); }
  function fmtApprox(n) { return t('approx') + ' ' + fmtMoney(n); }
  function fmtRate(n) { var s = n.toFixed(2); return (lang === 'pl' ? s.replace('.', ',') : s); }
  function fmtPct(n) { return fmtRate(n) + t('pct'); }
  function fmtYears(n) { return n + NBSP + plural('year', n); }
  function fmtMonths(n) { return n + NBSP + plural('month', n); }
  function fmtTerm(months) {
    var y = Math.floor(months / 12), m = months % 12, parts = [];
    if (y) parts.push(fmtYears(y));
    if (m || !y) parts.push(m + NBSP + t('moShort'));
    return parts.join(' ');
  }
  // "3 lata 11 miesięcy", "2 miesiące", "4 lata" — lata i miesiące pełnymi słowami
  function fmtDuration(months) {
    var d = C.splitMonths(months), parts = [];
    if (d.years) parts.push(fmtYears(d.years));
    if (d.months || !d.years) parts.push(fmtMonths(d.months));
    return parts.join(' ');
  }
  function plain(s) { return s.replace(/[\u00A0\u202F]/g, ' '); }

  /* ---------------- fields ---------------- */
  var FIELDS = {
    balance:     { decimals: 0, input: function (v) { return group(v, ' '); }, label: fmtMoney, unit: function () { return t('cur'); } },
    currentRate: { decimals: 2, input: fmtRate, label: fmtPct, unit: function () { return t('pct'); } },
    years:       { decimals: 0, input: String, label: fmtYears, unit: function (v) { return plural('year', v); } },
    newRate:     { decimals: 2, input: fmtRate, label: fmtPct, unit: function () { return t('pct'); } }
  };
  var state = {}, els = {}, timers = {};

  function parseNum(raw, decimals) {
    var s = String(raw).replace(/[\s\u00A0\u202F]/g, '').replace(/(zł|pln|%)$/i, '');
    if (s === '') return NaN;
    if (decimals === 0 && /^\d{1,3}([.,]\d{3})+$/.test(s)) s = s.replace(/[.,]/g, '');
    s = s.replace(',', '.');
    if (!/^(\d+\.?\d*|\.\d+)$/.test(s)) return NaN;
    var f = Math.pow(10, decimals);
    return Math.round(parseFloat(s) * f) / f;
  }
  function setSlider(key, v) {
    var r = cfg[key], sl = els[key].slider;
    sl.value = v;
    sl.style.setProperty('--pct', ((Math.min(Math.max(v, r.min), r.max) - r.min) / (r.max - r.min) * 100).toFixed(2) + '%');
    sl.setAttribute('aria-valuetext', plain(FIELDS[key].label(v)));
  }
  function setMsg(key, text) {
    clearTimeout(timers[key]);
    els[key].msg.textContent = text || '';
    if (text) els[key].input.setAttribute('aria-invalid', 'true'); else els[key].input.removeAttribute('aria-invalid');
  }
  function rangeParams(key) { return { min: FIELDS[key].label(cfg[key].min), max: FIELDS[key].label(cfg[key].max) }; }
  function commit(key, v, opts) {
    state[key] = v;
    setSlider(key, v);
    els[key].unit.textContent = FIELDS[key].unit(v);
    if (!opts || !opts.keepInput) els[key].input.value = FIELDS[key].input(v);
    render();
  }

  function initField(key) {
    var root = $('[data-field="' + key + '"]'), r = cfg[key];
    var e = els[key] = {
      input: $('#' + key + '-input'), slider: $('#' + key + '-slider'),
      unit: $('.unit', root), msg: $('#' + key + '-msg'), ends: $$('.ends span', root)
    };
    e.slider.min = r.min; e.slider.max = r.max; e.slider.step = r.step;
    state[key] = r.default;

    e.slider.addEventListener('input', function () {
      var f = Math.pow(10, FIELDS[key].decimals);
      setMsg(key, '');
      commit(key, Math.round(parseFloat(e.slider.value) * f) / f);
    });
    e.input.addEventListener('input', function () {
      var v = parseNum(e.input.value, FIELDS[key].decimals);
      if (isNaN(v) || v < r.min || v > r.max) {
        // friendly message, shown after a short pause so it does not flicker mid-typing
        clearTimeout(timers[key]);
        timers[key] = setTimeout(function () {
          var p = rangeParams(key); p.example = FIELDS[key].input(r.default);
          setMsg(key, isNaN(v) ? t('err.nan', p) : t('err.range', p));
        }, 700);
        return;
      }
      setMsg(key, '');
      commit(key, v, { keepInput: true });
    });
    e.input.addEventListener('blur', function () {
      var v = parseNum(e.input.value, FIELDS[key].decimals);
      if (isNaN(v)) { setMsg(key, ''); e.input.value = FIELDS[key].input(state[key]); return; }
      if (v < r.min || v > r.max) {
        var c = Math.min(Math.max(v, r.min), r.max), p = rangeParams(key);
        p.value = FIELDS[key].label(c);
        commit(key, c);
        setMsg(key, t('err.clamped', p));
        e.input.removeAttribute('aria-invalid');
        return;
      }
      setMsg(key, '');
      commit(key, v);
    });
    e.input.addEventListener('keydown', function (ev) { if (ev.key === 'Enter') { ev.preventDefault(); e.input.blur(); } });
    e.input.addEventListener('focus', function () { try { e.input.select(); } catch (err) {} });
  }
  function refreshField(key) {
    var e = els[key], r = cfg[key];
    e.ends[0].textContent = FIELDS[key].label(r.min);
    e.ends[1].textContent = FIELDS[key].label(r.max);
    e.unit.textContent = FIELDS[key].unit(state[key]);
    e.input.value = FIELDS[key].input(state[key]);
    setSlider(key, state[key]);
    setMsg(key, '');
  }

  /* ---------------- promo (only when config has entries) ---------------- */
  var promoIndex = -1;
  function promoLabel(p) { return p.periodMonths % 12 === 0 ? fmtYears(p.periodMonths / 12) : fmtMonths(p.periodMonths); }
  function renderPromo() {
    var box = $('#promo'), list = cfg.promoSuggestions;
    if (!list.length) { box.hidden = true; return; }
    box.hidden = false;
    var chips = $('#promo-chips');
    chips.textContent = '';
    list.forEach(function (p, i) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'chip'; b.textContent = promoLabel(p);
      b.setAttribute('aria-pressed', String(i === promoIndex));
      b.addEventListener('click', function () { promoIndex = (promoIndex === i ? -1 : i); renderPromo(); render(); });
      chips.appendChild(b);
    });
    var sug = $('#promo-suggest');
    sug.hidden = promoIndex < 0;
    if (promoIndex >= 0) $('#promo-rate').textContent = fmtPct(list[promoIndex].rate);
  }
  $('#promo-apply').addEventListener('click', function () {
    if (promoIndex < 0) return;
    setMsg('newRate', '');
    commit('newRate', cfg.promoSuggestions[promoIndex].rate);
  });

  /* ---------------- results ---------------- */
  var reduceMotion = false;
  try { reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}
  var nums = {};
  $$('[data-num]').forEach(function (el) { nums[el.getAttribute('data-num')] = { el: el, cur: null, raf: 0 }; });

  function setNum(name, target) {
    var n = nums[name];
    cancelAnimationFrame(n.raf);
    if (reduceMotion || n.cur === null || !isFinite(n.cur)) { n.cur = target; n.el.textContent = fmtInt(target); return; }
    var from = n.cur, start = null, dur = 320;
    function step(ts) {
      if (start === null) start = ts;
      var p = Math.min((ts - start) / dur, 1), e = 1 - Math.pow(1 - p, 3);
      n.cur = from + (target - from) * e;
      n.el.textContent = fmtInt(n.cur);
      if (p < 1) n.raf = requestAnimationFrame(step); else n.cur = target;
    }
    n.raf = requestAnimationFrame(step);
  }

  var last = null, liveTimer = 0;
  function render() {
    if (!els.newRate) return;
    var months = state.years * 12;
    var r = C.compare(state.balance, state.currentRate, state.newRate, months);
    var saves = Math.round(r.monthlySaving) > 0;
    var higher = Math.round(r.monthlySaving) < 0;
    var k = saves ? C.keepInstalment(state.balance, state.newRate, months, r.oldInstalment) : null;
    last = { months: months, r: r, k: k, saves: saves, higher: higher };

    var label = t(saves ? 'res.lower' : higher ? 'res.higher' : 'res.equal');
    $('#big-label').textContent = label;
    $('#dock-label').textContent = label;
    setNum('monthly', r.monthlySaving);
    setNum('dock', r.monthlySaving);
    setNum('old', r.oldInstalment);
    setNum('new', r.newInstalment);
    setNum('total', r.totalSaving);
    $('#no-saving').hidden = saves;
    $('#big').classList.toggle('neutral', !saves);
    $('#total-label').textContent = t(higher ? 'res.totalNeg' : 'res.total');
    $('#total-sub').textContent = t('res.totalSub', { n: months, inst: plural('inst', months) });

    var top = Math.max(r.oldInstalment, r.newInstalment);
    $('#bar-old').style.transform = 'scaleX(' + (r.oldInstalment / top).toFixed(4) + ')';
    $('#bar-new').style.transform = 'scaleX(' + (r.newInstalment / top).toFixed(4) + ')';

    $('#keep').hidden = !k;
    if (k) {
      $('#keep-saved').textContent = fmtDuration(k.monthsSaved);
      $('#keep-term').textContent = fmtTerm(k.months);
      setNum('keepTotal', k.totalSaving);
    }
    updateLinks();
    clearTimeout(liveTimer);
    liveTimer = setTimeout(function () {
      $('#live').textContent = plain(t('live', {
        old: fmtApprox(r.oldInstalment), new: fmtApprox(r.newInstalment),
        label: label, diff: fmtApprox(r.monthlySaving)
      }));
    }, 900);
  }

  /* ---------------- contact ---------------- */
  function buildMessage() {
    var r = last.r, k = last.k, more = last.higher;
    var lines = [
      t('msg.hello'), '',
      t('msg.inputs'),
      '- ' + t('msg.balance') + ': ' + fmtMoney(state.balance),
      '- ' + t('msg.currentRate') + ': ' + fmtPct(state.currentRate),
      '- ' + t('msg.years') + ': ' + fmtYears(state.years),
      '- ' + t('msg.newRate') + ': ' + fmtPct(state.newRate)
    ];
    if (promoIndex >= 0 && cfg.promoSuggestions[promoIndex]) {
      lines.push('- ' + t('msg.promo') + ': ' + promoLabel(cfg.promoSuggestions[promoIndex]));
    }
    lines.push('', t('msg.results'),
      '- ' + t('msg.old') + ': ' + fmtApprox(r.oldInstalment),
      '- ' + t('msg.new') + ': ' + fmtApprox(r.newInstalment),
      '- ' + t(more ? 'msg.monthlyMore' : 'msg.monthlySave') + ': ' + fmtApprox(r.monthlySaving),
      '- ' + t(more ? 'msg.totalMore' : 'msg.totalSave') + ': ' + fmtApprox(r.totalSaving));
    if (k) {
      lines.push('- ' + t('msg.keep', {
        months: fmtDuration(k.monthsSaved), term: fmtTerm(k.months), saving: fmtApprox(k.totalSaving)
      }));
    }
    return plain(lines.join('\n'));
  }
  var embedded = false;
  try { embedded = window.self !== window.top; } catch (e) { embedded = true; }

  function setLink(name, href) {
    $$('[data-link="' + name + '"]').forEach(function (a) {
      if (!href) { a.hidden = true; a.removeAttribute('href'); return; }
      a.hidden = false; a.href = href;
    });
  }
  function updateLinks() {
    var msg = buildMessage();
    setLink('call', cfg.phone && ('tel:' + cfg.phone));
    setLink('wa', cfg.whatsapp && ('https://wa.me/' + cfg.whatsapp + '?text=' + encodeURIComponent(msg)));
    setLink('mail', cfg.email && ('mailto:' + cfg.email +
      '?subject=' + encodeURIComponent(t('msg.subject')) +
      '&body=' + encodeURIComponent(msg.replace(/\n/g, '\r\n'))));
    setLink('book', cfg.bookingUrl);
    setLink('main', cfg.mainSiteUrl);
  }
  function fmtPhone(p) {
    var m = /^\+48(\d{3})(\d{3})(\d{3})$/.exec(p);
    return m ? '+48 ' + m[1] + ' ' + m[2] + ' ' + m[3] : p;
  }

  /* ---------------- i18n application ---------------- */
  function applyI18n() {
    document.documentElement.lang = lang;
    document.title = t('meta.title');
    var md = $('meta[name="description"]'); if (md) md.setAttribute('content', t('meta.desc'));
    $$('[data-i18n]').forEach(function (el) { el.textContent = t(el.getAttribute('data-i18n'), { host: mainHost }); });
    $$('[data-i18n-html]').forEach(function (el) { el.innerHTML = t(el.getAttribute('data-i18n-html')); });
    $$('[data-i18n-attr]').forEach(function (el) {
      el.getAttribute('data-i18n-attr').split(';').forEach(function (pair) {
        var kv = pair.split(':'); el.setAttribute(kv[0].trim(), t(kv[1].trim()));
      });
    });
    $$('.lang button').forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-lang') === lang)); });
    Object.keys(FIELDS).forEach(refreshField);
    Object.keys(nums).forEach(function (k) { nums[k].cur = null; });
    renderPromo();
    render();
  }
  $$('.lang button').forEach(function (b) {
    b.addEventListener('click', function () {
      lang = b.getAttribute('data-lang');
      try {
        var u = new URL(location.href);
        if (lang === 'pl') u.searchParams.delete('lang'); else u.searchParams.set('lang', lang);
        history.replaceState(null, '', u);
      } catch (e) {}
      applyI18n();
    });
  });

  /* ---------------- boot ---------------- */
  $('#form').addEventListener('submit', function (ev) { ev.preventDefault(); });
  Object.keys(FIELDS).forEach(initField);
  $('#year').textContent = new Date().getFullYear();
  if (cfg.mainSiteUrl) {
    $$('[data-main-host]').forEach(function (el) { el.textContent = mainHost; });
    if (embedded) $$('[data-link="main"]').forEach(function (a) { a.target = '_blank'; a.rel = 'noopener noreferrer'; });
  }
  if (cfg.phone) $('[data-phone]').textContent = fmtPhone(cfg.phone);
  if (cfg.email) $('[data-email]').textContent = cfg.email;
  applyI18n();

  // mobile dock: visible only while the result card is off-screen
  var dock = $('#dock');
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (entries) {
      dock.classList.toggle('off', entries[0].isIntersecting);
    }, { threshold: 0.12 }).observe($('#wynik'));
  }
})();
