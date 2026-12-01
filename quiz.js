/* Квіз «Підберіть тренажер» (pidbir.html). Потрібні data.js, trainers.js, lead-form.js.
   Правила підбору — у функції recommend(). Про діагнози й здоров'я квіз не запитує. */
(function (root) {
  'use strict';

  var QUESTIONS = [
    { key: 'place', title: 'Де стоятиме тренажер?', options: [
      ['home', 'Вдома'], ['office', 'У кабінеті фахівця'], ['center', 'У реабілітаційному центрі або клініці']] },
    { key: 'blocks', title: 'Скільки блоків потрібно?', hint: 'Більше блоків — більше варіантів вправ.', options: [
      ['1', 'Один'], ['2', 'Два'], ['4', 'Чотири'], ['unsure', 'Не знаю, порадьте']] },
    { key: 'load', title: 'Яке максимальне навантаження потрібне?', options: [
      ['60', 'До 60 кг'], ['80', 'До 80 кг'], ['over', 'Понад 80 кг'], ['unsure', 'Не знаю']] },
    { key: 'extra', title: 'Що важливо додатково?', options: [
      ['adj', 'Регульована висота блока'], ['wall', 'Шведська стінка'], ['susp', 'Підвісна терапія'], ['none', 'Нічого з цього / не знаю']] },
    { key: 'budget', title: 'Який орієнтовний бюджет на тренажер?', options: [
      ['35000', 'До 35 000 грн'], ['70000', 'До 70 000 грн'], ['any', 'Понад 70 000 грн або ще не визначились']] }
  ];

  var STACKS = [40, 60, 80, 105];
  /* Ціна під потрібне навантаження: найменший достатній стек. Якщо навантаження невідоме — «від». */
  function costFor(product, meta, need) {
    var s = meta.stacks && meta.stacks[105] === product.price ? meta.stacks : null;
    if (!s) return { price: product.price, stack: null, from: false };
    if (!need) return { price: s[40], stack: 40, from: true };
    var k = STACKS.filter(function (w) { return w >= need; })[0] || 105;
    return { price: s[k], stack: k, from: false };
  }

  /* Повертає { items: [{id, product, meta, cost}], notices: [] }.
     Якщо точного збігу немає, умови послаблюються по черзі, і про це ЗАВЖДИ є повідомлення. */
  function recommend(a, products, META) {
    var need = a.load === '60' ? 60 : a.load === '80' ? 80 : a.load === 'over' ? 81 : 0;
    var allowed = a.blocks === 'unsure'
      ? (a.place === 'center' ? [2, 4] : [1, 2])
      : [Number(a.blocks)];
    var wantsFrame = a.extra === 'wall' || a.extra === 'susp';

    var all = products.filter(function (p) { return META[p.id]; })
      .map(function (p) { return { id: p.id, product: p, meta: META[p.id], cost: costFor(p, META[p.id], need) }; });

    var tests = {
      blocks: function (m) {
        if (m.blocks === null) return wantsFrame || (a.blocks === 'unsure' && a.place === 'center');
        return allowed.indexOf(m.blocks) !== -1;
      },
      load: function (m) { return m.maxLoad === null || m.maxLoad >= need; },
      extra: function (m) { return a.extra === 'none' ? true : !!m[a.extra]; }
    };
    var relaxText = {
      extra: 'Моделі з усіма вашими умовами та обраною додатковою функцією немає — показуємо варіанти без неї.',
      blocks: 'Із такою кількістю блоків точного збігу немає — показуємо моделі з іншою кількістю.',
      load: 'Із таким навантаженням точного збігу немає — перевірте навантаження в картці моделі.'
    };

    var active = ['blocks', 'load', 'extra'];
    var relaxOrder = ['extra', 'blocks', 'load'];
    var notices = [];
    function run() { return all.filter(function (x) { return active.every(function (t) { return tests[t](x.meta); }); }); }
    var found = run();
    while (!found.length && relaxOrder.length) {
      var drop = relaxOrder.shift();
      if (drop === 'extra' && a.extra === 'none') continue;
      active.splice(active.indexOf(drop), 1);
      notices.push(relaxText[drop]);
      found = run();
    }

    // Вдома не пропонуємо моделі «для клінік», якщо людина сама про них не попросила і є інші.
    if (a.place === 'home' && a.blocks !== '4' && !wantsFrame) {
      var homey = found.filter(function (x) { return !x.meta.pro; });
      if (homey.length) found = homey;
    }

    function price(x) { return x.cost.price; }
    found.sort(function (x, y) {
      // Для кабінету й центру спершу посилений профіль 60×60, далі — за ціною.
      if (a.place !== 'home') {
        var dx = (x.meta.profile === '40×40 мм' ? 1 : 0) - (y.meta.profile === '40×40 мм' ? 1 : 0);
        if (dx) return dx;
      }
      return price(x) - price(y);
    });

    if (a.budget !== 'any') {
      var limit = Number(a.budget);
      var within = found.filter(function (x) { return price(x) <= limit; });
      if (within.length) {
        found = within;
      } else {
        found.sort(function (x, y) { return price(x) - price(y); });
        notices.push('У межах цього бюджету відповідних моделей немає — показуємо найдоступніші з тих, що підходять.');
      }
    }
    var picked = found;
    if (a.blocks === 'unsure') {
      // Людина не знає, скільки блоків потрібно — показуємо по одній моделі кожного типу, потім решту.
      var seen = {}, firsts = [], rest = [];
      found.forEach(function (x) {
        var k = String(x.meta.blocks);
        if (seen[k]) rest.push(x); else { seen[k] = true; firsts.push(x); }
      });
      picked = firsts.concat(rest);
    }
    var shortlist = picked.slice(0, 3);
    if (a.place === 'home') shortlist.sort(function (x, y) { return price(x) - price(y); });
    return { items: shortlist, notices: notices };
  }

  function answerText(a) {
    return QUESTIONS.map(function (q) {
      var o = q.options.filter(function (x) { return x[0] === a[q.key]; })[0];
      return q.title.replace('?', '') + ': ' + (o ? o[1] : '—');
    }).join('\n');
  }

  root.KinezisQuiz = { QUESTIONS: QUESTIONS, recommend: recommend, answerText: answerText };
  if (typeof module !== 'undefined') module.exports = root.KinezisQuiz;

  // ── Інтерфейс ─────────────────────────────────────────────────────────────
  if (typeof document === 'undefined') return;
  var box = document.getElementById('quiz');
  if (!box) return;

  var answers = {}, step = 0, started = false;

  function track(name, params) { if (typeof gtag === 'function') gtag('event', name, params || {}); }
  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    return e;
  }
  function focusTitle(node) { node.tabIndex = -1; node.focus({ preventScroll: true }); box.scrollIntoView({ block: 'nearest' }); }

  function renderQuestion(moveFocus) {
    var q = QUESTIONS[step];
    box.innerHTML = '';
    box.appendChild(el('p', 'quiz__step', 'Запитання ' + (step + 1) + ' з ' + QUESTIONS.length));
    var bar = el('div', 'quiz__bar'), fill = el('span');
    fill.style.width = (step / QUESTIONS.length * 100) + '%';
    bar.appendChild(fill); box.appendChild(bar);
    var h = el('h2', 'quiz__title', q.title); box.appendChild(h);
    if (q.hint) box.appendChild(el('p', 'quiz__hint', q.hint));
    var list = el('div', 'quiz__options');
    q.options.forEach(function (o) {
      var b = el('button', 'quiz__option' + (answers[q.key] === o[0] ? ' is-selected' : ''), o[1]);
      b.type = 'button';
      b.addEventListener('click', function () {
        if (!started) { started = true; track('quiz_start'); }
        answers[q.key] = o[0];
        step++;
        if (step < QUESTIONS.length) renderQuestion(true); else renderResult();
      });
      list.appendChild(b);
    });
    box.appendChild(list);
    if (step > 0) {
      var back = el('button', 'quiz__back', '← Назад');
      back.type = 'button';
      back.addEventListener('click', function () { step--; renderQuestion(true); });
      box.appendChild(back);
    }
    if (moveFocus) focusTitle(h);
  }

  function requestConsultation(modelName) {
    window._pendingCartComment = 'Квіз підбору. Модель: ' + modelName + '\n' + answerText(answers);
    window.openLeadModal(modelName + ' (квіз підбору)');
    var t = document.getElementById('lf-title'), s = document.getElementById('lf-subtitle'), b = document.getElementById('lf-btn');
    if (t) t.textContent = '📋 Консультація щодо підбору';
    if (s) s.textContent = 'Залиште контакти — менеджер зателефонує. Ваші відповіді вже в коментарі.';
    if (b) b.textContent = 'Надіслати заявку';
    track('quiz_lead_open', { item_name: modelName });
  }

  function renderResult() {
    var r = recommend(answers, products, window.TRAINER_META);
    track('quiz_complete', { result_first: r.items.length ? r.items[0].id : 'none' });
    box.innerHTML = '';
    var h = el('h2', 'quiz__title', r.items.length > 1 ? 'Вам можуть підійти ці моделі' : 'Вам може підійти ця модель');
    box.appendChild(h);
    r.notices.forEach(function (n) { box.appendChild(el('p', 'quiz__notice', n)); });
    var grid = el('div', 'quiz__results');
    r.items.forEach(function (x) {
      var p = x.product, m = x.meta;
      var card = el('article', 'quiz__card');
      var img = el('img'); img.src = p.image; img.alt = p.name; img.loading = 'lazy'; card.appendChild(img);
      var body = el('div', 'quiz__card-body');
      body.appendChild(el('h3', '', p.name));
      var cost = x.cost;
      var priceText = (cost.from ? 'від ' : '') + formatPrice(cost.price);
      body.appendChild(el('p', 'quiz__price', priceText));
      var ul = el('ul');
      [m.blocks ? 'Блоків: ' + m.blocks : 'Кількість блоків уточнить менеджер',
       cost.stack ? (cost.from ? 'Стек на вибір: 40, 60, 80 або 105 кг' : 'Ціна за стек ' + cost.stack + ' кг') : 'Стек вантажів уточнить менеджер',
       m.profile ? 'Профіль: ' + m.profile : '',
       m.adj ? 'Регульований блок' : '',
       m.wall ? 'Шведська стінка' : '',
       m.susp ? 'Підвісна терапія' : ''
      ].filter(Boolean).forEach(function (t) { ul.appendChild(el('li', '', t)); });
      body.appendChild(ul);
      var ask = el('button', 'btn btn--primary btn--full', 'Отримати консультацію');
      ask.type = 'button';
      ask.addEventListener('click', function () { requestConsultation(p.name + ' — ' + priceText + (cost.stack && !cost.from ? ', стек ' + cost.stack + ' кг' : '')); });
      body.appendChild(ask);
      var more = el('a', 'btn btn--outline btn--full', 'Детальніше про модель');
      more.href = 'products/' + p.id; body.appendChild(more);
      card.appendChild(body); grid.appendChild(card);
    });
    box.appendChild(grid);
    box.appendChild(el('p', 'quiz__hint', 'Це попередній підбір за характеристиками з каталогу. Ціни — за прайсом. Інша висота, колір, крок вантажу та аксесуари — за доплату, суму уточнює менеджер.'));
    var actions = el('div', 'quiz__actions');
    var cmp = el('a', 'btn btn--outline', 'Порівняти ці моделі');
    cmp.href = 'compare?m=' + r.items.map(function (x) { return x.id; }).join(',') + '#custom-compare';
    if (r.items.length > 1) actions.appendChild(cmp);
    var again = el('button', 'quiz__back', '↺ Пройти ще раз');
    again.type = 'button';
    again.addEventListener('click', function () { answers = {}; step = 0; renderQuestion(true); });
    actions.appendChild(again);
    box.appendChild(actions);
    focusTitle(h);
  }

  renderQuestion(false);
}(typeof window !== 'undefined' ? window : globalThis));
