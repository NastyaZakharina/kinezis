/* «Порівняйте свої моделі» (compare.html#custom-compare). Потрібні data.js і trainers.js.
   Посилання виду compare?m=mtb2,mtv2-reg одразу відкриває потрібне порівняння. */
(function () {
  'use strict';
  var root = document.getElementById('custom-compare');
  if (!root) return;

  var CATS = [['mtb', 'Тренажери МТБ'], ['benches', 'Лавки та гіперекстензії'], ['massage', 'Масажні столи та стільці'], ['stairs', 'Бруси та сходи']];
  var MAX = 3;
  var tabs = root.querySelector('.cmp__tabs');
  var picks = root.querySelector('.cmp__picks');
  var out = root.querySelector('.cmp__out');
  var byId = {};
  products.forEach(function (p) { byId[p.id] = p; });

  // До порівняння тренажерів додаємо й універсальну кабіну (у каталозі вона в категорії «інше»).
  function inCat(cat) {
    return products.filter(function (p) { return cat === 'mtb' ? !!TRAINER_META[p.id] : p.category === cat; });
  }
  function catOf(p) { return TRAINER_META[p.id] ? 'mtb' : p.category; }

  var cat = 'mtb';
  var chosen = [];
  var param = new URLSearchParams(location.search).get('m');
  if (param) {
    var ids = param.split(',').filter(function (id) {
      return byId[id] && CATS.some(function (c) { return c[0] === catOf(byId[id]); });
    });
    if (ids.length) {
      cat = catOf(byId[ids[0]]);
      chosen = ids.filter(function (id, i) { return catOf(byId[id]) === cat && ids.indexOf(id) === i; }).slice(0, MAX);
    }
  }
  function defaults() {
    var want = cat === 'mtb' ? ['mtb1-prof', 'mtb2'] : [];
    var list = want.filter(function (id) { return byId[id]; });
    inCat(cat).forEach(function (p) { if (list.length < 2 && list.indexOf(p.id) === -1) list.push(p.id); });
    return list;
  }
  if (!chosen.length) chosen = defaults();

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    return e;
  }

  function renderTabs() {
    tabs.innerHTML = '';
    CATS.forEach(function (c) {
      var b = el('button', 'cmp__tab' + (c[0] === cat ? ' is-active' : ''), c[1]);
      b.type = 'button';
      b.setAttribute('aria-pressed', c[0] === cat ? 'true' : 'false');
      b.addEventListener('click', function () { cat = c[0]; chosen = defaults(); renderAll(); });
      tabs.appendChild(b);
    });
  }

  function renderPicks() {
    picks.innerHTML = '';
    for (var i = 0; i < MAX; i++) {
      (function (i) {
        var label = el('label', 'cmp__pick');
        label.appendChild(el('span', '', 'Модель ' + (i + 1) + (i === 2 ? ' (необовʼязково)' : '')));
        var s = el('select');
        var none = el('option', '', '— не вибрано —'); none.value = ''; s.appendChild(none);
        inCat(cat).forEach(function (p) {
          var o = el('option', '', p.name); o.value = p.id;
          if (chosen[i] === p.id) o.selected = true;
          else if (chosen.indexOf(p.id) !== -1) o.disabled = true;
          s.appendChild(o);
        });
        s.addEventListener('change', function () {
          var next = [0, 1, 2].map(function (j) { return j === i ? s.value : chosen[j]; });
          chosen = next.filter(Boolean);
          renderPicks(); renderTable(); saveUrl();
        });
        label.appendChild(s); picks.appendChild(label);
      }(i));
    }
  }

  function rowsFor(list) {
    var rows = [['Ціна', list.map(function (p) {
      var s = trainerStacks(p.id, p.price);
      return s ? 'від ' + formatPrice(s[40]) : formatPrice(p.price);
    })]];
    if (cat === 'mtb') {
      var yes = function (v) { return v ? '✓ Є' : '—'; };
      var unknown = 'уточнюйте';
      var m = list.map(function (p) { return TRAINER_META[p.id]; });
      rows.push(['Кількість блоків', m.map(function (x) { return x.blocks ? String(x.blocks) : unknown; })]);
      [40, 60, 80, 105].forEach(function (w) {
        rows.push(['Стек ' + w + ' кг', list.map(function (p) {
          var s = trainerStacks(p.id, p.price);
          return s ? formatPrice(s[w]) : unknown;
        })]);
      });
      rows.push(['Профіль рами', m.map(function (x) { return x.profile || unknown; })]);
      rows.push(['Регульований блок', m.map(function (x) { return yes(x.adj); })]);
      rows.push(['Шведська стінка', m.map(function (x) { return yes(x.wall); })]);
      rows.push(['Підвісна терапія', m.map(function (x) { return yes(x.susp); })]);
      rows.push(['Опис', list.map(function (p) { return p.short; })]);
      return rows;
    }
    // Інші категорії: рядки з характеристик виду «Назва: значення», решта — в «Особливості».
    var keys = [], parsed = list.map(function (p) {
      var d = {}, extra = [];
      (p.specs || []).forEach(function (s) {
        var i = s.indexOf(':');
        if (i === -1) { extra.push(s); return; }
        var k = s.slice(0, i).trim();
        d[k] = s.slice(i + 1).trim();
        if (keys.indexOf(k) === -1) keys.push(k);
      });
      return { d: d, extra: extra };
    });
    keys.forEach(function (k) { rows.push([k, parsed.map(function (x) { return x.d[k] || 'не вказано'; })]); });
    if (parsed.some(function (x) { return x.extra.length; })) {
      rows.push(['Особливості', parsed.map(function (x) { return x.extra.join(', ') || '—'; })]);
    }
    rows.push(['Опис', list.map(function (p) { return p.short; })]);
    return rows;
  }

  function renderTable() {
    out.innerHTML = '';
    var list = chosen.map(function (id) { return byId[id]; });
    if (list.length < 2) { out.appendChild(el('p', 'cmp__empty', 'Виберіть щонайменше дві моделі, щоб порівняти їх.')); return; }
    var wrap = el('div', 'cmp__scroll');
    var table = el('table', 'cmp__table' + (list.length === 3 ? ' cmp__table--3' : ''));
    var thead = el('thead'), tr = el('tr');
    tr.appendChild(el('th', 'cmp__feature', ''));
    list.forEach(function (p) {
      var th = el('th'); th.scope = 'col';
      var img = el('img'); img.src = p.image; img.alt = ''; img.loading = 'lazy'; th.appendChild(img);
      var a = el('a', '', p.name); a.href = 'products/' + p.id; th.appendChild(a);
      tr.appendChild(th);
    });
    thead.appendChild(tr); table.appendChild(thead);
    var tbody = el('tbody');
    rowsFor(list).forEach(function (row) {
      var differs = row[1].some(function (v) { return v !== row[1][0]; });
      var r = el('tr', differs && row[0] !== 'Опис' ? 'cmp__diff' : '');
      var th = el('th', 'cmp__feature', row[0]); th.scope = 'row'; r.appendChild(th);
      row[1].forEach(function (v) { r.appendChild(el('td', '', v)); });
      tbody.appendChild(r);
    });
    table.appendChild(tbody); wrap.appendChild(table); out.appendChild(wrap);
    out.appendChild(el('p', 'cmp__note', 'Жовтим позначено відмінності. «—» — функція не зазначена в каталозі для цієї моделі. Ціни — за прайсом; інша висота, колір і крок вантажу — за доплату.'));
  }

  function saveUrl() {
    if (chosen.length > 1 && history.replaceState) {
      history.replaceState(null, '', location.pathname + '?m=' + chosen.join(',') + '#custom-compare');
    }
  }
  function renderAll() { renderTabs(); renderPicks(); renderTable(); }
  renderAll();
}());
