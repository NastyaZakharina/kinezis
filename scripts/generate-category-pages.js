// Генерує посадкові сторінки категорій у корені сайту (для пошуку «купити …»).
// Запуск після зміни цін чи товарів:  node scripts/generate-category-pages.js
// Джерела: data.js (товари, ціни), trainers.js (ціни за стеками з прайсу), compare.html (шапка й підвал).
// Тексти про доставку, оплату, гарантію — лише ті, що вже опубліковані на сайті (faq, llms.txt).
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf-8');
const ctx = { window: { open: () => {} }, __out: {} };
vm.createContext(ctx);
vm.runInContext(read('data.js') + '\n__out.products = products;', ctx);
const products = ctx.__out.products;
const META = require(path.join(ROOT, 'trainers.js'));
const byId = Object.fromEntries(products.map(p => [p.id, p]));

const BASE = 'https://kinezis.com.ua';
const esc = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const money = n => n.toLocaleString('uk-UA').replace(/ /g, ' ') + ' грн';
const stacksOf = p => (META[p.id] && META[p.id].stacks && META[p.id].stacks[105] === p.price ? META[p.id].stacks : null);
const fromPrice = p => (stacksOf(p) ? stacksOf(p)[40] : p.price);

const skeleton = read('compare.html');
const analytics = skeleton.slice(skeleton.indexOf('<head>') + 6, skeleton.indexOf('<meta charset'));
const chromeTop = skeleton.slice(skeleton.indexOf('<body>'), skeleton.indexOf('<div class="page-hero"'));
const footer = skeleton.slice(skeleton.indexOf('<footer class="footer">'), skeleton.indexOf('<script src="data.js"></script>'));

const CATEGORIES = [
  ['trenazhery-mtb', 'Тренажери МТБ'],
  ['masazhni-stoly', 'Масажні столи'],
  ['reabilitatsiini-lavky', 'Лавки та гіперекстензії'],
  ['brusy-ta-skhody', 'Бруси та сходи'],
  ['aksesuary-mtb', 'Аксесуари до МТБ'],
];

function card(p, specFilter) {
  const specs = (p.specs || []).filter(specFilter || (() => true));
  const from = stacksOf(p) ? 'від ' : '';
  return `      <div class="product-card">
        <a href="products/${p.id}" class="product-card__stretched-link" aria-label="${esc(p.name)}"></a>
        <div class="product-card__img"><img src="${esc(p.image)}" alt="${esc(p.name)}" loading="lazy" width="400" height="300"/></div>
        <div class="product-card__body">
          <h3 class="product-card__name">${esc(p.name)}</h3>
          <div class="product-card__short">${esc(p.short || '')}</div>
          ${specs.length ? `<ul class="cat-specs">${specs.map(s => `<li>${esc(s)}</li>`).join('')}</ul>` : ''}
          <div class="product-card__footer">
            <div class="product-card__price" data-price="${p.id}">${from}${money(fromPrice(p))}</div>
            <div class="product-card__actions">
              <a href="products/${p.id}" class="btn btn--outline btn--sm">Детальніше</a>
              <button type="button" class="btn btn--primary btn--sm" data-cart="${p.id}">В кошик</button>
            </div>
          </div>
        </div>
      </div>`;
}
const grid = (list, specFilter) => `    <div class="cat-grid">\n${list.map(p => card(p, specFilter)).join('\n')}\n    </div>`;
const pick = ids => ids.map(id => { if (!byId[id]) throw new Error('no product ' + id); return byId[id]; });
const inCat = c => products.filter(p => p.category === c);
const h2 = t => `    <h2 class="cat-h2">${t}</h2>`;

const DELIVERY = `${h2('Доставка, оплата та гарантія')}
    <div class="cat-info">
      <div><h3>Доставка</h3><p>Новою Поштою або Укрпоштою по всій Україні. По Чернігову — безкоштовно при замовленні від 20 000 грн. Вартість залежить від міста та габаритів.</p></div>
      <div><h3>Оплата</h3><p>На розрахунковий рахунок (для юридичних осіб — з ПДВ і без), переказом на картку, для деяких товарів — накладеним платежем. Надаємо рахунок і видаткову накладну.</p></div>
      <div><h3>Гарантія й повернення</h3><p>12 місяців на раму та механічні вузли. Повернення — протягом 14 днів за умови збереження товарного вигляду й комплектації. <a href="return-policy">Умови повернення</a>.</p></div>
    </div>`;

const COMMON_FAQ = [
  ['Як доставляєте по Україні?', 'Новою Поштою або Укрпоштою по всій Україні. По Чернігову доставка безкоштовна при замовленні від 20 000 грн. Точну вартість розраховуємо під час оформлення.'],
  ['Чи можна замовити на ФОП або клініку з документами?', 'Так. Виставляємо рахунок, надаємо видаткову накладну й документи для бухгалтерії.'],
];

function page(c) {
  const url = `${BASE}/${c.slug}`;
  const faq = c.faq.concat(COMMON_FAQ);
  const ld = [
    { '@context': 'https://schema.org', '@type': 'CollectionPage', name: c.h1, description: c.desc, url, inLanguage: 'uk-UA',
      mainEntity: { '@type': 'ItemList', itemListElement: c.items.map((p, i) => ({ '@type': 'ListItem', position: i + 1, name: p.name, url: `${BASE}/products/${p.id}` })) } },
    { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) },
  ];
  const faqHtml = `${h2('Часті запитання')}
    <div class="cat-faq">
${faq.map(([q, a]) => `      <details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('\n')}
    </div>`;
  const articles = c.articles.map(slug => {
    const t = read(`blog/${slug}.html`).match(/<title>([^<]*)<\/title>/)[1].replace(' — Кінезіс', '').trim();
    return `      <a href="blog/${slug}">${t} →</a>`;
  });
  const others = CATEGORIES.filter(([s]) => s !== c.slug).map(([s, n]) => `<a href="${s}" class="btn btn--outline btn--sm">${n}</a>`).join('\n      ');

  return `<!DOCTYPE html>
<html lang="uk">
<head>${analytics}<meta charset="UTF-8"/>
<meta name="viewport" content="width=device-width, initial-scale=1.0"/>
<title>${esc(c.title)}</title>
<meta name="description" content="${esc(c.desc)}"/>
<meta name="robots" content="index, follow"/>
<link rel="canonical" href="${url}"/>
<meta property="og:type" content="website"/>
<meta property="og:title" content="${esc(c.title)}"/>
<meta property="og:description" content="${esc(c.desc)}"/>
<meta property="og:url" content="${url}"/>
<meta property="og:image" content="${BASE}/${c.items[0].image}"/>
<link rel="icon" href="logo.png" type="image/png"/>
<link rel="preconnect" href="https://fonts.googleapis.com"/><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin/>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&family=Unbounded:wght@400;600;700&display=optional" rel="stylesheet"/>
<link rel="stylesheet" href="style.css"/>
<link rel="stylesheet" href="category.css"/>
${ld.map(x => `<script type="application/ld+json">${JSON.stringify(x)}</script>`).join('\n')}
</head>
${chromeTop}<section class="page-hero">
  <div class="container">
    <div class="breadcrumb"><a href="/">Головна</a><span>/</span><a href="catalog">Каталог</a><span>/</span><span>${c.crumb}</span></div>
    <h1>${c.h1}</h1>
    <p>${c.sub}</p>
  </div>
</section>

<section class="section cat-page">
  <div class="container">
${c.body}

${DELIVERY}

${faqHtml}

${articles.length ? `${h2('Корисні статті')}\n    <div class="cat-links">\n${articles.join('\n')}\n    </div>` : ''}

    <div class="cat-cta">
      <h2>Потрібна допомога з вибором?</h2>
      <p>Напишіть у Telegram або зателефонуйте: <a href="tel:+380992662688">+38 (099) 266-26-88</a></p>
      <a href="https://t.me/Kineziss_bot" target="_blank" rel="noopener" class="btn btn--primary btn--lg">Написати в Telegram</a>
    </div>

    <div class="cat-other">
      ${others}
    </div>
  </div>
</section>

${footer}<script src="data.js"></script>
<script src="main.js"></script>
<script src="cart.js"></script>
<script src="lead-form.js"></script>
<script src="category.js"></script>
</body>
</html>
`;
}

// ── Тренажери МТБ ────────────────────────────────────────────────────────────
const one = pick(['mtv1-40', 'mtv1-reg', 'mtb1-prof', 'mtb1']);
const two = pick(['mtb2-40', 'mtb2', 'mtv2-reg']);
const four = pick(['mtb4', 'mtb4-reg']);
const clinic = pick(['mtb1-shvedska', 'mtv070', 'mtv070-1', 'mtv070-2']);
const minFrom = list => Math.min(...list.map(fromPrice));
const stackRows = [...one, ...two, ...four, ...clinic].filter(stacksOf).map(p => {
  const s = stacksOf(p);
  return `          <tr data-stacks="${p.id}" data-top="${s[105]}"><th scope="row"><a href="products/${p.id}">${esc(p.name.replace(/^Тренажер /, ''))}</a></th>${[40, 60, 80, 105].map(w => `<td>${money(s[w])}</td>`).join('')}</tr>`;
}).join('\n');

const mtb = {
  slug: 'trenazhery-mtb',
  crumb: 'Тренажери МТБ',
  title: 'Тренажери МТБ (Бубновського) — купити від виробника, ціни | Кінезіс',
  h1: 'Тренажери МТБ від виробника',
  sub: `Багатофункціональні тренажери Бубновського для дому, кабінету й реабілітаційного центру. Виробляємо в Україні, ціни від ${money(fromPrice(byId['mtv1-40']))}.`,
  desc: `Тренажери МТБ за методом Бубновського від українського виробника: 1, 2 та 4 блоки, стеки 40–105 кг. Ціни від ${money(fromPrice(byId['mtv1-40']))}, доставка по Україні.`,
  items: [...one, ...two, ...four, ...clinic],
  body: `    <p class="cat-lead">МТБ — блоковий тренажер для кінезітерапії. Ви обираєте кількість блоків, профіль рами та стек вантажів — від цього залежить ціна.</p>
    <p class="cat-actions"><a href="pidbir" class="btn btn--primary">Підібрати за 5 запитань</a> <a href="compare#custom-compare" class="btn btn--outline">Порівняти моделі</a></p>

${h2(`Одноблочні тренажери МТБ-1 — від ${money(minFrom(one))}`)}
    <p class="cat-lead">Займають найменше місця — оптимальний вибір для одного користувача вдома.</p>
${grid(one)}

${h2(`Двоблочні тренажери МТБ-2 — від ${money(minFrom(two))}`)}
    <p class="cat-lead">Верхній і нижній блоки дають більше вправ; підходять, коли займаються кілька людей, і для невеликих кабінетів.</p>
${grid(two)}

${h2(`Чотириблочні тренажери МТБ-4 — від ${money(minFrom(four))}`)}
    <p class="cat-lead">Для реабілітаційних центрів і клінік: чотири незалежні блоки.</p>
${grid(four)}

${h2('Комплекси зі шведською стінкою та підвісною терапією')}
${grid(clinic)}

${h2('Ціни тренажерів МТБ за стеком вантажів')}
    <div class="cat-scroll">
      <table class="cat-table">
        <thead><tr><th scope="col">Модель</th><th scope="col">40 кг</th><th scope="col">60 кг</th><th scope="col">80 кг</th><th scope="col">105 кг</th></tr></thead>
        <tbody>
${stackRows}
        </tbody>
      </table>
    </div>
    <p class="cat-note">Інша висота, колір фарбування або крок вантажу 1-2-3-4-5 кг (з двома вантажами по 2,5 кг) — за доплату від 600 грн залежно від моделі. Ціна в кошику відповідає стеку 105 кг; інший стек вкажіть у коментарі до замовлення.</p>

${h2('Як вибрати тренажер МТБ')}
    <div class="cat-info">
      <div><h3>Кількість блоків</h3><p>Один блок — для базових занять удома. Два — для ширшого набору вправ. Чотири — для центрів, де потрібна одночасна робота.</p></div>
      <div><h3>Профіль рами</h3><p>40×40 мм — легша й дешевша конструкція для дому. 60×60 мм — посилена, для щоденної інтенсивної роботи.</p></div>
      <div><h3>Регульований блок</h3><p>Дозволяє змінювати висоту кріплення троса по рамі, тому вправ більше. Для базових вправ достатньо фіксованого блока.</p></div>
      <div><h3>Місце та збирання</h3><p>МТБ-1 займає приблизно 1×1 м, а з зоною для вправ — близько 2×3 м. МТБ-1 збирають за 30–60 хвилин, МТБ-2 і МТБ-4 — за 1–2 години, краще вдвох.</p></div>
    </div>
    <p class="cat-note">Перед початком занять при болю, захворюваннях або після операцій порадьтеся з лікарем чи реабілітологом.</p>`,
  faq: [
    ['Скільки коштує тренажер МТБ?', `МТБ-1 — від ${money(minFrom(one))}, МТБ-2 — від ${money(minFrom(two))}, МТБ-4 — від ${money(minFrom(four))}. Ціна залежить від стека вантажів (40, 60, 80 або 105 кг), профілю рами та комплектації.`],
    ['Чи це те саме, що тренажер Бубновського?', 'Так. МТБ — багатофункціональний тренажер Бубновського, обладнання для кінезітерапії за методом доктора Бубновського.'],
    ['Скільки місця потрібно для МТБ-1?', 'Сам тренажер займає приблизно 1×1 м. Разом із зоною для вправ потрібно близько 2×3 м вільного простору.'],
    ['Яка гарантія на тренажер?', '12 місяців офіційної гарантії на раму та механічні вузли. Знос троса й блоків при інтенсивному клінічному використанні не є гарантійним випадком.'],
  ],
  articles: ['how-to-choose-mtb', 'mtb-trainer-price-guide', 'mtb-for-beginners', 'mtb-exercises', 'buy-mtb-ukraine', 'home-gym'],
};

// ── Масажні столи ────────────────────────────────────────────────────────────
const tables = pick(['massage1', 'massage2']);
const chair = byId['massage-chair'];
const spec = (p, key) => {
  const s = (p.specs || []).find(x => x.startsWith(key + ':'));
  return s ? s.slice(key.length + 1).trim() : 'уточнюйте';
};
const massage = {
  slug: 'masazhni-stoly',
  crumb: 'Масажні столи',
  title: 'Масажні столи — купити від виробника в Україні, ціни | Кінезіс',
  h1: 'Масажні столи від виробника',
  sub: `Складний і стаціонарний масажні столи та стілець для масажу. Ціни від ${money(chair.price)}, доставка по Україні.`,
  desc: `Купити масажний стіл в Україні від виробника: складний MTB-051 за ${money(byId.massage1.price)}, стаціонарний MTB-050 за ${money(byId.massage2.price)}, масажний стілець. Доставка по всій Україні.`,
  items: [...tables, chair],
  body: `    <p class="cat-lead">Для масажистів, фізіотерапевтів, реабілітологів і кабінетів: легкий складаний стіл для виїздів або міцний стаціонарний для постійної роботи.</p>

${h2('Масажні столи')}
${grid(tables)}

${h2('Складний чи стаціонарний: порівняння')}
    <div class="cat-scroll">
      <table class="cat-table">
        <thead><tr><th scope="col">Характеристика</th><th scope="col">Складний MTB-051</th><th scope="col">Стаціонарний MTB-050</th></tr></thead>
        <tbody>
${[['Ціна', money(byId.massage1.price), money(byId.massage2.price)],
    ['Висота', spec(byId.massage1, 'Висота'), spec(byId.massage2, 'Висота')],
    ['Ширина', spec(byId.massage1, 'Ширина'), spec(byId.massage2, 'Ширина')],
    ['Навантаження', spec(byId.massage1, 'Навантаження'), spec(byId.massage2, 'Навантаження')],
    ['Вага стола', spec(byId.massage1, 'Вага'), spec(byId.massage2, 'Вага')],
    ['Матеріали', spec(byId.massage1, 'Матеріал'), spec(byId.massage2, 'Матеріал')],
  ].map(r => `          <tr><th scope="row">${r[0]}</th><td>${esc(r[1])}</td><td>${esc(r[2])}</td></tr>`).join('\n')}
        </tbody>
      </table>
    </div>
    <div class="cat-info">
      <div><h3>Складний стіл</h3><p>Обирайте, якщо виїжджаєте до клієнтів, маєте невеликий кабінет або прибираєте стіл після сеансів. Висота регулюється.</p></div>
      <div><h3>Стаціонарний стіл</h3><p>Обирайте для постійної роботи в кабінеті чи реабілітаційному центрі, коли важливі стійкість і більше навантаження.</p></div>
    </div>

${h2('Масажний стілець')}
${grid([chair])}`,
  faq: [
    ['Скільки коштує масажний стіл?', `Складний MTB-051 — ${money(byId.massage1.price)}, стаціонарний MTB-050 — ${money(byId.massage2.price)}. Масажний стілець MTB-052 — ${money(chair.price)}.`],
    ['Який масажний стіл обрати: складний чи стаціонарний?', 'Складний — для виїздів і невеликих приміщень: він легкий і має регульовану висоту. Стаціонарний — для постійної роботи в кабінеті: витримує більше навантаження.'],
    ['Яке навантаження витримують столи?', `Складний MTB-051: ${spec(byId.massage1, 'Навантаження')}; стаціонарний MTB-050: ${spec(byId.massage2, 'Навантаження')}.`],
  ],
  articles: ['massage-table-choose', 'massage-table-vs-chair', 'massage-table'],
};

// ── Лавки та гіперекстензії ──────────────────────────────────────────────────
const benches = inCat('benches');
const isHyper = p => /Гіперекстензія|Римський стілець/.test(p.name);
const traction = benches.filter(p => p.id === 'bench-vitjag');
const hyper = benches.filter(isHyper);
const plain = benches.filter(p => !isHyper(p) && p.id !== 'bench-vitjag');
const bench = {
  slug: 'reabilitatsiini-lavky',
  crumb: 'Лавки та гіперекстензії',
  title: 'Реабілітаційні лавки та гіперекстензії — купити, ціни | Кінезіс',
  h1: 'Реабілітаційні лавки та гіперекстензії',
  sub: `Лавки для занять на МТБ, гіперекстензії, римські стільці та лавка для витягування. Ціни від ${money(Math.min(...benches.map(p => p.price)))}.`,
  desc: `Реабілітаційні лавки для МТБ, гіперекстензії, римські стільці та лавка для витягування хребта. Ціни від ${money(Math.min(...benches.map(p => p.price)))}, доставка по Україні.`,
  items: [...plain, ...hyper, ...traction],
  body: `    <p class="cat-lead">Лавка доповнює тренажер МТБ: на ній виконують вправи лежачи та сидячи. Гіперекстензії використовують для зміцнення м’язів спини й сідниць.</p>

${h2('Лавки для кінезітерапії та тренувань')}
${grid(plain)}

${h2('Гіперекстензії та римські стільці')}
${grid(hyper)}

${h2('Лавка для витягування')}
${grid(traction)}
    <p class="cat-note">Витягування та вправи при захворюваннях хребта виконуйте лише після консультації з лікарем.</p>`,
  faq: [
    ['Яка лавка потрібна для тренажера МТБ?', `Для більшості вправ підходить пряма лавка MTB-30 (${money(byId['bench-mtb30'].price)}). Якщо потрібен регульований кут спинки — складна MTB-31 (${money(byId.bench1.price)}).`],
    ['Чим гіперекстензія відрізняється від лавки?', 'Гіперекстензія має упори для ніг або корпуса і призначена для вправ на розгиначі спини та сідниці. Лавка — універсальна опора для вправ лежачи й сидячи.'],
  ],
  articles: ['hyperextension-guide', 'how-to-choose-mtb'],
};

// ── Бруси та сходи ───────────────────────────────────────────────────────────
// Габарити та допустиме навантаження в прайсі й на сайті розходяться, тому тут їх не показуємо.
const noNumbers = s => !/Навантаження|Довжина|Висота|Ширина|Кількість/.test(s);
const bars = pick(['bars1', 'bars-mtb018', 'bars-mtb020', 'bars-mtb019']);
const stairs = pick(['stairs-mtb028', 'stairs1', 'stairs-mtb033']);
const walk = {
  slug: 'brusy-ta-skhody',
  crumb: 'Бруси та сходи',
  title: 'Реабілітаційні бруси та сходи для відновлення ходьби — ціни | Кінезіс',
  h1: 'Бруси та сходи для відновлення ходьби',
  sub: `Паралельні бруси, бруси з перешкодами, дитячі бруси та реабілітаційні сходи. Ціни від ${money(Math.min(...bars.concat(stairs).map(p => p.price)))}.`,
  desc: `Реабілітаційні бруси та сходи для відновлення навичок ходьби: дорослі й дитячі, з перешкодами та рампою. Ціни від ${money(Math.min(...bars.concat(stairs).map(p => p.price)))}.`,
  items: [...bars, ...stairs],
  body: `    <p class="cat-lead">Обладнання для відновлення навичок ходьби під наглядом фахівця: для реабілітаційних центрів, лікарень і домашньої реабілітації.</p>

${h2('Паралельні бруси')}
${grid(bars, noNumbers)}

${h2('Реабілітаційні сходи')}
${grid(stairs, noNumbers)}
    <p class="cat-note">Габарити, діапазон регулювання та допустиме навантаження уточніть у менеджера перед замовленням — під конкретну модель і приміщення.</p>`,
  faq: [
    ['Для чого потрібні реабілітаційні бруси?', 'Для відновлення навичок ходьби: людина тримається за поручні й тренує крок під наглядом або самостійно. Моделі з перешкодами допомагають відпрацьовувати піднімання ніг.'],
    ['Чи підходять бруси для дому?', 'Так, якщо вистачає місця: це великогабаритне обладнання. Напишіть менеджеру розміри приміщення, щоб перевірити, чи вони підходять.'],
  ],
  articles: ['fall-prevention', 'stroke-rehab-home'],
};

// ── Аксесуари ────────────────────────────────────────────────────────────────
const acc = inCat('accessories');
const isCuff = p => /Манжет|Сандал|Петля|Подовжувач м/i.test(p.name);
const accessories = {
  slug: 'aksesuary-mtb',
  crumb: 'Аксесуари до МТБ',
  title: 'Аксесуари до тренажера МТБ: манжети, ручки, сандалі — ціни | Кінезіс',
  h1: 'Аксесуари до тренажерів МТБ',
  sub: `Манжети, реабілітаційні сандалі, петлі та ручки для тяги. Ціни від ${money(Math.min(...acc.map(p => p.price)))}.`,
  desc: `Аксесуари до тренажера МТБ (Бубновського): манжети м’які, жорсткі та дитячі, сандалі, петлі й ручки для тяги. Ціни від ${money(Math.min(...acc.map(p => p.price)))}.`,
  items: [...acc.filter(isCuff), ...acc.filter(p => !isCuff(p))],
  body: `    <p class="cat-lead">Аксесуари кріпляться до троса тренажера й визначають, які вправи ви зможете виконувати. Для початку зазвичай беруть манжети, сандаль і кілька ручок.</p>

${h2('Манжети, сандалі та петлі')}
${grid(acc.filter(isCuff))}

${h2('Ручки та ланцюги для тяги')}
${grid(acc.filter(p => !isCuff(p)))}`,
  faq: [
    ['Які аксесуари потрібні для початку?', `Зазвичай достатньо м’яких манжет (${money(byId.mtb10.price)}), реабілітаційного сандаля (${money(byId.mtb13.price)}) і кількох ручок для тяги. Менеджер допоможе підібрати набір під ваші вправи.`],
    ['Чи є дитячі аксесуари?', 'Так: дитячі м’які манжети та дитячий реабілітаційний сандаль.'],
  ],
  articles: ['mtb-exercises', 'mtb-for-beginners'],
};

const PAGES = [mtb, massage, bench, walk, accessories];
PAGES.forEach(c => {
  c.articles = c.articles.filter(s => fs.existsSync(path.join(ROOT, 'blog', s + '.html')));
  fs.writeFileSync(path.join(ROOT, c.slug + '.html'), page(c), 'utf-8');
  console.log(c.slug + '.html', '| товарів:', c.items.length, '| статей:', c.articles.length);
});
const listed = new Set(PAGES.flatMap(c => c.items.map(p => p.id)));
console.log('Товари без сторінки категорії:', products.filter(p => !listed.has(p.id)).map(p => p.id).join(', ') || 'немає');
