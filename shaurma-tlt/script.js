const MAX_WEBHOOK_URL = 'https://yandexcloud.net';
let memoryCart = [];

function getCart() {
  try {
    const saved = localStorage.getItem('shaurma_tlt_cart');
    if (saved) memoryCart = JSON.parse(saved);
  } catch (e) {}
  return memoryCart;
}

function saveCart(cart) {
  memoryCart = cart;
  try {
    localStorage.setItem('shaurma_tlt_cart', JSON.stringify(cart));
  } catch (e) {}
  updateHeaderBadge();
  renderCart();
}

function addToCart(name, price) {
  const cart = getCart();
  const existing = cart.find(item => item.name === name);
  if (existing) {
    existing.qty += 1;
  } else {
    cart.push({ name, price, qty: 1 });
  }
  saveCart(cart);
  showToast(`Добавлено: ${name}`);
}

function changeQty(index, delta) {
  const cart = getCart();
  cart[index].qty += delta;
  if (cart[index].qty <= 0) cart.splice(index, 1);
  saveCart(cart);
}

function updateHeaderBadge() {
  const cart = getCart();
  const totalCount = cart.reduce((sum, item) => sum + item.qty, 0);
  const totalSum = cart.reduce((sum, item) => sum + item.price * item.qty, 0);
  document.querySelectorAll('.cart-count').forEach(b => b.textContent = totalCount);
  document.querySelectorAll('.mobile-sum').forEach(s => s.textContent = `${totalSum} ₽`);
}

function showToast(text) {
  let toast = document.getElementById('toast');
  if (!toast) {
    toast = document.createElement('div');
    toast.id = 'toast';
    toast.className = 'toast';
    document.body.appendChild(toast);
  }
  toast.textContent = text;
  toast.classList.add('show');
  setTimeout(() => toast.classList.remove('show'), 2000);
}

function filterMenu(category, btn) {
  document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  document.querySelectorAll('.menu-board').forEach(board => {
    board.style.display = (category === 'all' || board.dataset.category === category) ? 'block' : 'none';
  });
}

function renderCart() {
  const container = document.getElementById('cart-items');
  const totalEl = document.getElementById('cart-total-sum');
  if (!container || !totalEl) return;

  const cart = getCart();
  if (cart.length === 0) {
    container.innerHTML = '<p style="color:#b5aba4; font-size:14px;">Корзина пока пуста. Выберите блюда из меню.</p>';
    totalEl.textContent = '0 ₽';
    return;
  }

  let total = 0;
  container.innerHTML = cart.map((item, idx) => {
    const sum = item.price * item.qty;
    total += sum;
    return `
      <div class="cart-item">
        <div>
          <strong>${item.name}</strong><br>
          <span style="color:#ffde00;">${sum} ₽</span>
        </div>
        <div class="qty-controls">
          <button class="qty-btn" onclick="changeQty(${idx}, -1)">-</button>
          <span>${item.qty}</span>
          <button class="qty-btn" onclick="changeQty(${idx}, 1)">+</button>
        </div>
      </div>
    `;
  }).join('');

  totalEl.textContent = `${total} ₽`;
}

function showSuccessModal(orderNum, total) {
  const modal = document.getElementById('success-modal');
  if (!modal) return;
  document.getElementById('modal-order-num').textContent = `№${orderNum}`;
  document.getElementById('modal-order-sum').textContent = `${total} ₽`;
  modal.classList.add('show');
}

function closeSuccessModal() {
  document.getElementById('success-modal')?.classList.remove('show');
}

function sendMaxBotOrder() {
  const cart = getCart();
  if (cart.length === 0) {
    alert('Сначала добавьте блюда в корзину!');
    return;
  }

  const phone = document.getElementById('client-phone')?.value.trim() || '';
  if (phone.length < 6) {
    alert('Укажите номер телефона, чтобы мы могли подтвердить заказ!');
    return;
  }

  const orderType = document.getElementById('order-type')?.value || 'Самовывоз';
  const comment = document.getElementById('order-comment')?.value.trim() || 'Как можно скорее';
  const orderNum = Math.floor(1000 + Math.random() * 9000);
  const now = new Date().toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });

  let total = 0;
  const itemsList = cart.map(item => {
    const sum = item.price * item.qty;
    total += sum;
    return `${item.name} (${item.qty} шт. = ${sum} руб.)`;
  }).join(', ');

  const receiptText = `ЧЕК №${orderNum} (${now}) | Клиент: ${phone} | Тип: ${orderType} | Пожелания: ${comment} | ЗАКАЗ: ${itemsList} | ИТОГО: ${total} руб.`;

  let iframe = document.getElementById('max-hidden-frame');
  if (!iframe) {
    iframe = document.createElement('iframe');
    iframe.id = 'max-hidden-frame';
    iframe.name = 'max-hidden-frame';
    iframe.style.display = 'none';
    document.body.appendChild(iframe);
  }

  const form = document.createElement('form');
  form.method = 'GET';
  form.action = MAX_WEBHOOK_URL;
  form.target = 'max-hidden-frame';

  const input = document.createElement('input');
  input.type = 'hidden';
  input.name = 'text';
  input.value = receiptText;

  form.appendChild(input);
  document.body.appendChild(form);
  form.submit();
  form.remove();

  saveCart([]);
  document.getElementById('client-phone').value = '';
  document.getElementById('order-comment').value = '';
  showSuccessModal(orderNum, total);
}

document.addEventListener('DOMContentLoaded', () => {
  updateHeaderBadge();
  renderCart();
});
