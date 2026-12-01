/* Характеристики тренажерів МТБ для квізу підбору та порівняння моделей.
   Взяті з описів і характеристик у data.js. null — у каталозі не зазначено (не вгадуємо).
   Ціни, назви й фото тут НЕ дублюються: вони завжди беруться з data.js.
   Додали або змінили модель у data.js — оновіть і цей список.
   blocks — кількість блоків, maxLoad — макс. навантаження (кг), adj — регульований блок,
   wall — шведська стінка, susp — підвісна терапія, pro — в описі призначена для клінік/центрів. */
(function (root) {
  var TRAINER_META = {
    'mtv1-40':       { blocks: 1,    maxLoad: 60,   adj: false, wall: false, susp: false, profile: '40×40 мм', pro: false },
    'mtb1-prof':     { blocks: 1,    maxLoad: 100,  adj: true,  wall: false, susp: false, profile: '60×60 мм', pro: false },
    'mtv1-reg':      { blocks: 1,    maxLoad: 80,   adj: true,  wall: false, susp: false, profile: '60×60 мм', pro: false },
    'mtb1':          { blocks: 1,    maxLoad: 80,   adj: false, wall: true,  susp: false, profile: '60×60 мм', pro: false },
    'mtb2-40':       { blocks: 2,    maxLoad: 80,   adj: false, wall: false, susp: false, profile: '40×40 мм', pro: false },
    'mtb2':          { blocks: 2,    maxLoad: 120,  adj: false, wall: false, susp: false, profile: '60×60 мм', pro: false },
    'mtv2-reg':      { blocks: 2,    maxLoad: 120,  adj: true,  wall: false, susp: false, profile: '60×60 мм', pro: false },
    'mtb4':          { blocks: 4,    maxLoad: 200,  adj: false, wall: false, susp: false, profile: '60×60 мм', pro: true },
    'mtb4-reg':      { blocks: 4,    maxLoad: null, adj: true,  wall: false, susp: false, profile: '60×60 мм', pro: true },
    'mtb1-shvedska': { blocks: null, maxLoad: null, adj: false, wall: true,  susp: false, profile: '60×60 мм', pro: true },
    'mtv070':        { blocks: null, maxLoad: null, adj: false, wall: true,  susp: true,  profile: null,       pro: true }
  };
  root.TRAINER_META = TRAINER_META;
  if (typeof module !== 'undefined') module.exports = TRAINER_META;
}(typeof window !== 'undefined' ? window : globalThis));
