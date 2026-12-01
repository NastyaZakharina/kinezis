/* Карта тіла (karta-tila.html). Статті беруться прямо з blog.html, тому нові статті
   з'являються на карті самі. Зона визначається за словами в назві статті та її адресі. */
(function (root) {
  'use strict';

  // re перевіряється по рядку «адреса статті + заголовок картки» в нижньому регістрі.
  var ZONES = [
    { id: 'head',   name: 'Голова і щелепа',
      re: /headache|migraine|tmj|jaw|vertigo|dizz|головн\S* бол|мігрен|щелеп|запамороч/ },
    { id: 'neck',   name: 'Шия',
      re: /neck|cervic|chin-tuck|torticollis|whiplash|(^|[^а-яіїєґ])ши[яїює]($|[^а-яіїєґ])|шийн/ },
    { id: 'shoulder', name: 'Плече',
      re: /shoulder|rotator|scapul|clavic|плеч|лопатк|ключиц|манжет\S* плеч/ },
    { id: 'elbow',  name: 'Лікоть',
      re: /elbow|epicondyl|cubital|лікт|лікот|епікондил|ліктьов/ },
    { id: 'hand',   name: 'Кисть і зап’ястя',
      re: /wrist|carpal|hand-|-hand|hands|finger|grip|dequervain|de-quervain|trigger-finger|кист[іьей]|кистьов|зап.ясть|зап.ястк|пальц\S* рук|пальців рук|хват/ },
    { id: 'upper-back', name: 'Грудний відділ і постава',
      re: /posture|scolio|kyphos|thoracic|rib-|постав|сколіоз|кіфоз|грудн\S* відділ|сутул|ребр/ },
    { id: 'lower-back', name: 'Поперек і спина',
      re: /lower-back|back-pain|lumbar|hernia|spondyl|sciatica|sacroili|spine|lumbar-stenosis|radiculopathy|mckenzie|поперек|попере[кц]|(^|[^а-яіїєґ])спин[аиіуо]|хребт|хребет|кил[аи] |протрузі|ішіас|радикуліт/ },
    { id: 'hip',    name: 'Таз і кульшовий суглоб',
      re: /(^|[-\s])hip([-\s]|$)|pelvi|piriformis|glute|coxarth|groin|кульш|тазостегн|тазов|сідничн|грушоподібн|стегн/ },
    { id: 'knee',   name: 'Коліно',
      re: /knee|acl|menisc|patell|gonarth|pes-anserine|колін|меніск|хрестоподібн|наколінк|гонартроз/ },
    { id: 'foot',   name: 'Гомілка і стопа',
      re: /ankle|foot|feet|plantar|achilles|shin-|heel|flat-?feet|metatars|bunion|hallux|calf|гомілк|гомілковостоп|стоп[аиіуо]($|[^а-яіїєґ])|стопи|п.ят[каи]|ахілл|плоскостоп|литк/ }
  ];

  function classify(text) {
    var t = text.toLowerCase();
    return ZONES.filter(function (z) { return z.re.test(t); }).map(function (z) { return z.id; });
  }

  root.KinezisBodyMap = { ZONES: ZONES, classify: classify };
  if (typeof module !== 'undefined') module.exports = root.KinezisBodyMap;

  if (typeof document === 'undefined') return;
  var box = document.getElementById('body-map');
  if (!box) return;

  var STEP = 12;
  var chips = box.querySelector('.bm__chips');
  var title = box.querySelector('.bm__title');
  var list = box.querySelector('.bm__list');
  var moreBtn = box.querySelector('.bm__more');
  var spots = Array.prototype.slice.call(box.querySelectorAll('.bm__spot'));
  var byZone = null, current = null, shown = STEP;

  ZONES.forEach(function (z) {
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'bm__chip'; b.textContent = z.name; b.dataset.zone = z.id;
    b.setAttribute('aria-pressed', 'false');
    b.addEventListener('click', function () { select(z.id, true); });
    chips.appendChild(b);
  });
  spots.forEach(function (s) {
    var id = s.getAttribute('data-zone');
    s.addEventListener('click', function () { select(id, true); });
    s.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); select(id, true); }
    });
  });

  function render() {
    list.innerHTML = '';
    moreBtn.hidden = true;
    if (!current) return;
    var zone = ZONES.filter(function (z) { return z.id === current; })[0];
    if (!byZone) { title.textContent = 'Завантажуємо статті…'; return; }
    var items = byZone[current] || [];
    title.textContent = zone.name + ' — статей: ' + items.length;
    items.slice(0, shown).forEach(function (a) {
      var link = document.createElement('a');
      link.className = 'bm__item'; link.href = a.href;
      var s = document.createElement('strong'); s.textContent = a.title; link.appendChild(s);
      var p = document.createElement('span'); p.textContent = a.text; link.appendChild(p);
      list.appendChild(link);
    });
    moreBtn.hidden = items.length <= shown;
  }

  function select(id, byUser) {
    current = id; shown = STEP;
    chips.querySelectorAll('.bm__chip').forEach(function (c) {
      c.setAttribute('aria-pressed', c.dataset.zone === id ? 'true' : 'false');
    });
    spots.forEach(function (s) { s.classList.toggle('is-active', s.getAttribute('data-zone') === id); });
    render();
    if (byUser) {
      if (history.replaceState) history.replaceState(null, '', '#' + id);
      if (typeof gtag === 'function') gtag('event', 'body_map_select', { zone: id });
      if (window.innerWidth < 860) title.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }
  moreBtn.addEventListener('click', function () { shown += STEP; render(); });

  var hash = location.hash.slice(1);
  if (ZONES.some(function (z) { return z.id === hash; })) select(hash, false);

  fetch('blog.html')
    .then(function (r) { if (!r.ok) throw new Error(); return r.text(); })
    .then(function (html) {
      var doc = new DOMParser().parseFromString(html, 'text/html');
      var result = {};
      doc.querySelectorAll('#blog-grid .blog-card').forEach(function (card) {
        var href = card.getAttribute('href') || '';
        var h = card.querySelector('h2'), p = card.querySelector('p');
        if (!h) return;
        var item = { href: href, title: h.textContent.trim(), text: p ? p.textContent.trim() : '' };
        classify(href.replace(/^\/?blog\//, '') + ' ' + item.title).forEach(function (z) {
          (result[z] = result[z] || []).push(item);
        });
      });
      byZone = result; render();
    })
    .catch(function () {
      title.textContent = 'Не вдалося завантажити статті. Відкрийте, будь ласка, блог.';
    });
}(typeof window !== 'undefined' ? window : globalThis));
