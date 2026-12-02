const PRODUCT = {
  id: 'black-tee',
  name: 'The Black Tee',
  price: 32,
  image: 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=700&q=85'
};
const availableSizes = ['S', 'M', 'L', 'XL'];
const cart = [];
let selectedSize = null;
let toastTimer;

function renderCart() {
  const count = cart.reduce((total, item) => total + item.quantity, 0);
  document.querySelectorAll('.cart-count').forEach(element => element.textContent = count);
  const drawer = document.querySelector('.cart-drawer');
  drawer.classList.toggle('is-empty', count === 0);
  document.querySelector('.cart-items').innerHTML = cart.map((item, index) => `
    <article class="cart-line">
      <img src="${PRODUCT.image}" alt="">
      <div><h3>${PRODUCT.name}</h3><p>Black · Size ${item.size} · $${PRODUCT.price}.00</p><div class="quantity-control"><button data-quantity="${index}" data-change="-1" aria-label="Remove one ${PRODUCT.name}">−</button><span>${item.quantity}</span><button data-quantity="${index}" data-change="1" aria-label="Add one ${PRODUCT.name}">+</button></div></div>
      <div><span class="cart-line-price">$${(PRODUCT.price * item.quantity).toFixed(2)}</span><br><button class="remove-item" data-remove="${index}" aria-label="Remove ${PRODUCT.name}">×</button></div>
    </article>`).join('');
  const subtotal = cart.reduce((total, item) => total + PRODUCT.price * item.quantity, 0);
  document.querySelector('.subtotal strong').textContent = `$${subtotal.toFixed(2)}`;
  const remaining = Math.max(0, 75 - subtotal);
  document.querySelector('.shipping-note').innerHTML = remaining
    ? `You’re <strong class="shipping-amount">$${remaining.toFixed(2)}</strong> away from free shipping.`
    : 'You hit free shipping. Nice one.';
}

function showToast(message) {
  const toast = document.querySelector('.toast');
  toast.textContent = message;
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show'), 2200);
}

function openCart() {
  const drawer = document.querySelector('.cart-drawer');
  drawer.classList.add('open');
  drawer.setAttribute('aria-hidden', 'false');
  document.querySelector('.cart-backdrop').hidden = false;
  document.body.classList.add('cart-open');
  document.querySelector('.cart-close').focus();
}
function closeCart() {
  const drawer = document.querySelector('.cart-drawer');
  drawer.classList.remove('open');
  drawer.setAttribute('aria-hidden', 'true');
  document.querySelector('.cart-backdrop').hidden = true;
  document.body.classList.remove('cart-open');
}

function addToCart() {
  if (!availableSizes.includes(selectedSize)) {
    document.querySelector('.selection-hint').textContent = 'Please choose S, M, L, or XL first.';
    document.querySelector('.single-sizes').focus();
    return;
  }
  const existing = cart.find(item => item.size === selectedSize);
  if (existing) existing.quantity += 1;
  else cart.push({ size: selectedSize, quantity: 1 });
  renderCart();
  showToast(`The Black Tee · ${selectedSize} added to your bag`);
}

document.querySelector('.single-sizes').addEventListener('click', event => {
  const button = event.target.closest('[data-size]');
  if (!button) return;
  selectedSize = button.dataset.size;
  document.querySelectorAll('.single-size').forEach(sizeButton => {
    const isSelected = sizeButton === button;
    sizeButton.classList.toggle('selected', isSelected);
    sizeButton.setAttribute('aria-pressed', String(isSelected));
  });
  document.querySelector('.selection-hint').textContent = `Size ${selectedSize} selected.`;
  document.querySelector('.add-to-bag').disabled = false;
});
document.querySelector('.add-to-bag').addEventListener('click', addToCart);
document.querySelector('.cart-trigger').addEventListener('click', openCart);
document.querySelector('.cart-close').addEventListener('click', closeCart);
document.querySelector('.cart-backdrop').addEventListener('click', closeCart);
document.querySelector('.cart-items').addEventListener('click', event => {
  if (event.target.matches('[data-remove]')) cart.splice(Number(event.target.dataset.remove), 1);
  if (event.target.matches('[data-quantity]')) {
    const index = Number(event.target.dataset.quantity);
    cart[index].quantity += Number(event.target.dataset.change);
    if (cart[index].quantity <= 0) cart.splice(index, 1);
  }
  renderCart();
});
document.querySelector('.checkout-button').addEventListener('click', () => {
  if (cart.length) showToast('Thanks for shopping! Checkout is coming soon.');
});
document.querySelector('.size-guide').addEventListener('click', () => document.querySelector('.size-dialog').showModal());
document.querySelector('.dialog-close').addEventListener('click', () => document.querySelector('.size-dialog').close());
document.querySelector('.size-dialog').addEventListener('click', event => {
  if (event.target === event.currentTarget) event.currentTarget.close();
});
document.querySelectorAll('.main-nav a').forEach(link => link.addEventListener('click', () => {
  document.querySelector('.main-nav').classList.remove('open');
  document.querySelector('.menu-toggle').setAttribute('aria-expanded', 'false');
}));
document.querySelector('.menu-toggle').addEventListener('click', event => {
  const menu = document.querySelector('.main-nav');
  const isOpen = menu.classList.toggle('open');
  event.currentTarget.setAttribute('aria-expanded', String(isOpen));
  event.currentTarget.setAttribute('aria-label', isOpen ? 'Close navigation' : 'Open navigation');
});
document.addEventListener('keydown', event => { if (event.key === 'Escape') closeCart(); });
renderCart();
