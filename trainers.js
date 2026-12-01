/* Характеристики тренажерів МТБ для квізу підбору та порівняння моделей.
   Взяті з описів і характеристик у data.js. null — у каталозі не зазначено (не вгадуємо).
   Назви, фото та основна ціна беруться з data.js.
   stacks — ціни за стеком вантажів (40/60/80/105 кг) з прайсу від 09.10.2026.
   В data.js стоїть ціна за 105 кг. Якщо вона перестане збігатися зі stacks[105], ціни за стеками
   НЕ показуються (щоб не було застарілих цифр) — тоді оновіть stacks за новим прайсом.
   mtb1-prof: у прайсі немає регульованої моделі за такою ціною — уточнити.
   Додали або змінили модель у data.js — оновіть і цей список.
   blocks — кількість блоків, maxLoad — макс. навантаження (кг), adj — регульований блок,
   wall — шведська стінка, susp — підвісна терапія, pro — в описі призначена для клінік/центрів. */
(function (root) {
  var TRAINER_META = {
    'mtv1-40':       { blocks: 1,    maxLoad: 105,   adj: false, wall: false, susp: false, profile: '40×40 мм', pro: false, stacks: { 40: 18500, 60: 21500, 80: 24500, 105: 27500 } },
    'mtb1-prof':     { blocks: 1,    maxLoad: null,  adj: true,  wall: false, susp: false, profile: '60×60 мм', pro: false },
    'mtv1-reg':      { blocks: 1,    maxLoad: 105,   adj: true,  wall: false, susp: false, profile: '60×60 мм', pro: false, stacks: { 40: 25000, 60: 28000, 80: 31000, 105: 33000 } },
    'mtb1':          { blocks: 1,    maxLoad: 105,   adj: false, wall: true,  susp: false, profile: '60×60 мм', pro: false, stacks: { 40: 34500, 60: 40500, 80: 46500, 105: 52500 } },
    'mtb2-40':       { blocks: 2,    maxLoad: 105,   adj: false, wall: false, susp: false, profile: '40×40 мм', pro: false, stacks: { 40: 39500, 60: 45500, 80: 51500, 105: 57500 } },
    'mtb2':          { blocks: 2,    maxLoad: 105,  adj: false, wall: false, susp: false, profile: '60×60 мм', pro: false, stacks: { 40: 44500, 60: 50500, 80: 56500, 105: 62500 } },
    'mtv2-reg':      { blocks: 2,    maxLoad: 105,  adj: true,  wall: false, susp: false, profile: '60×60 мм', pro: false, stacks: { 40: 52500, 60: 58500, 80: 64500, 105: 68500 } },
    'mtb4':          { blocks: 4,    maxLoad: 105,  adj: false, wall: false, susp: false, profile: '60×60 мм', pro: true, stacks: { 40: 90600, 60: 102600, 80: 114600, 105: 126600 } },
    'mtb4-reg':      { blocks: 4,    maxLoad: 105, adj: true,  wall: false, susp: false, profile: '60×60 мм', pro: true, stacks: { 40: 106600, 60: 118600, 80: 130600, 105: 138600 } },
    'mtb1-shvedska': { blocks: null, maxLoad: 105, adj: false, wall: true,  susp: false, profile: '60×60 мм', pro: true, stacks: { 40: 80600, 60: 92600, 80: 104600, 105: 116600 } },
    'mtv070':        { blocks: null, maxLoad: null, adj: false, wall: true,  susp: true,  profile: null,       pro: true }
  };
  root.TRAINER_META = TRAINER_META;
  // Ціни за стеками для товару або null, якщо їх немає чи вони розійшлися з ціною в каталозі.
  root.trainerStacks = function (id, catalogPrice) {
    var m = TRAINER_META[id];
    return m && m.stacks && m.stacks[105] === catalogPrice ? m.stacks : null;
  };
  if (typeof module !== 'undefined') module.exports = TRAINER_META;
}(typeof window !== 'undefined' ? window : globalThis));
