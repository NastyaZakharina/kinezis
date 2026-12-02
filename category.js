/* Сторінки категорій: актуальні ціни з data.js і кнопки «В кошик».
   Ціни в HTML записані для пошуковиків; якщо data.js змінився, тут показуємо свіжі. */
(function () {
  'use strict';
  if (typeof products === 'undefined') return;
  var byId = {};
  products.forEach(function (p) { byId[p.id] = p; });
  function money(n) { return n.toLocaleString('uk-UA') + ' грн'; }

  document.querySelectorAll('[data-price]').forEach(function (el) {
    var p = byId[el.getAttribute('data-price')];
    // «від …» — це ціна за стеком із прайсу, її не чіпаємо.
    if (p && el.textContent.indexOf('від') !== 0) el.textContent = money(p.price);
  });
  // Ціна за 105 кг змінилась у каталозі, а таблицю ще не перегенерували — ховаємо рядок.
  document.querySelectorAll('[data-stacks]').forEach(function (row) {
    var p = byId[row.getAttribute('data-stacks')];
    if (p && p.price !== Number(row.getAttribute('data-top'))) row.hidden = true;
  });
  document.querySelectorAll('[data-cart]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var p = byId[btn.getAttribute('data-cart')];
      if (p && typeof addToCart === 'function') addToCart(p.id, p.name, p.price);
    });
  });
}());
