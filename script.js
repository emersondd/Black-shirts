const products = [
  { id: 'original', name: 'The Original', subtitle: 'Classic fit · Midweight cotton', price: 32, category: 'classic', badge: 'THE ONE', image: 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=700&q=85' },
  { id: 'boxy', name: 'The Boxy', subtitle: 'Relaxed fit · Dropped shoulder', price: 36, category: 'relaxed', badge: 'ROOM TO MOVE', image: 'https://images.unsplash.com/photo-1503342217505-b0a15ec3261c?auto=format&fit=crop&w=700&q=85' },
  { id: 'heavy', name: 'The Heavy', subtitle: 'Classic fit · Heavyweight cotton', price: 42, category: 'heavyweight', badge: 'BUILT DIFFERENT', image: 'https://images.unsplash.com/photo-1527719327859-c6ce80353573?auto=format&fit=crop&w=700&q=85' },
  { id: 'longline', name: 'The Longline', subtitle: 'Long fit · Easy everyday layer', price: 38, category: 'relaxed', badge: 'A LITTLE EXTRA', image: 'https://images.unsplash.com/photo-1523398002811-999ca8dec234?auto=format&fit=crop&w=700&q=85' }
];
const sizes = ['XS', 'S', 'M', 'L', 'XL'];
const grid = document.querySelector('#product-grid');
const cart = [];
let activeFilter = 'all';
let toastTimer;

function renderProducts() {
  const sort = document.querySelector('#sort-products').value;
  let visible = products.filter(product => activeFilter === 'all' || product.category === activeFilter);
  if (sort === 'low') visible.sort((a, b) => a.price - b.price);
  if (sort === 'high') visible.sort((a, b) => b.price - a.price);
  grid.innerHTML = visible.map(product => `
    <article class="product-card" data-product="${product.id}">
      <div class="product-image-wrap">
        <img class="product-image" src="${product.image}" alt="Black ${product.name.toLowerCase()} t-shirt" loading="lazy">
        <span class="product-badge">${product.badge}</span>
        <button class="quick-add" data-add="${product.id}">ADD TO BAG — $${product.price}</button>
      </div>
      <div class="product-info">
        <div class="product-topline"><h3 class="product-name">${product.name}</h3><span class="product-price">$${product.price}.00</span></div>
        <p class="product-subtitle">${product.subtitle}</p>
        <div class="product-sizes" role="group" aria-label="Choose a size for ${product.name}">${sizes.map((size, index) => `<button class="size-button${index === 2 ? ' selected' : ''}" data-size="${size}" aria-pressed="${index === 2}">${size}</button>`).join('')}</div>
      </div>
    </article>`).join('');
}

function addToCart(productId, size) {
  const product = products.find(item => item.id === productId);
  const existing = cart.find(item => item.id === productId && item.size === size);
  if (existing) existing.quantity += 1;
  else cart.push({ ...product, size, quantity: 1 });
  renderCart();
  showToast(`${product.name} · ${size} added to your bag`);
}

function renderCart() {
  const count = cart.reduce((total, item) => total + item.quantity, 0);
  document.querySelectorAll('.cart-count').forEach(element => element.textContent = count);
  const drawer = document.querySelector('.cart-drawer');
  drawer.classList.toggle('is-empty', count === 0);
  document.querySelector('.cart-items').innerHTML = cart.map((item, index) => `
    <article class="cart-line">
      <img src="${item.image}" alt="">
      <div><h3>${item.name}</h3><p>Size: ${item.size} · $${item.price}.00</p><div class="quantity-control"><button data-quantity="${index}" data-change="-1" aria-label="Remove one ${item.name}">−</button><span>${item.quantity}</span><button data-quantity="${index}" data-change="1" aria-label="Add one ${item.name}">+</button></div></div>
      <div><span class="cart-line-price">$${(item.price * item.quantity).toFixed(2)}</span><br><button class="remove-item" data-remove="${index}" aria-label="Remove ${item.name}">×</button></div>
    </article>`).join('');
  const subtotal = cart.reduce((total, item) => total + item.price * item.quantity, 0);
  document.querySelector('.subtotal strong').textContent = `$${subtotal.toFixed(2)}`;
  const remaining = Math.max(0, 75 - subtotal);
  document.querySelector('.shipping-amount').textContent = remaining ? `$${remaining.toFixed(2)}` : 'there — shipping is on us!';
  document.querySelector('.shipping-note').innerHTML = remaining ? `You’re <strong class="shipping-amount">$${remaining.toFixed(2)}</strong> away from free shipping.` : 'You hit free shipping. Nice one.';
}

function showToast(message) {
  const toast = document.querySelector('.toast');
  toast.textContent = message;
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show'), 2200);
}

function openCart() {
  document.querySelector('.cart-drawer').classList.add('open');
  document.querySelector('.cart-drawer').setAttribute('aria-hidden', 'false');
  document.querySelector('.cart-backdrop').hidden = false;
  document.body.classList.add('cart-open');
  document.querySelector('.cart-close').focus();
}
function closeCart() {
  document.querySelector('.cart-drawer').classList.remove('open');
  document.querySelector('.cart-drawer').setAttribute('aria-hidden', 'true');
  document.querySelector('.cart-backdrop').hidden = true;
  document.body.classList.remove('cart-open');
}

grid.addEventListener('click', event => {
  const sizeButton = event.target.closest('[data-size]');
  if (sizeButton) {
    const group = sizeButton.closest('.product-sizes');
    group.querySelectorAll('.size-button').forEach(button => { button.classList.remove('selected'); button.setAttribute('aria-pressed', 'false'); });
    sizeButton.classList.add('selected');
    sizeButton.setAttribute('aria-pressed', 'true');
  }
  const addButton = event.target.closest('[data-add]');
  if (addButton) {
    const selectedSize = addButton.closest('.product-card').querySelector('.size-button.selected')?.dataset.size || 'M';
    addToCart(addButton.dataset.add, selectedSize);
  }
});

document.querySelectorAll('.filter-button').forEach(button => button.addEventListener('click', () => {
  document.querySelector('.filter-button.active').classList.remove('active');
  button.classList.add('active');
  activeFilter = button.dataset.filter;
  renderProducts();
}));
document.querySelector('#sort-products').addEventListener('change', renderProducts);
document.querySelector('.cart-trigger').addEventListener('click', openCart);
document.querySelector('.cart-close').addEventListener('click', closeCart);
document.querySelector('.cart-backdrop').addEventListener('click', closeCart);
document.querySelector('.cart-items').addEventListener('click', event => {
  if (event.target.matches('[data-remove]')) cart.splice(Number(event.target.dataset.remove), 1);
  if (event.target.matches('[data-quantity]')) {
    const item = cart[Number(event.target.dataset.quantity)];
    item.quantity += Number(event.target.dataset.change);
    if (item.quantity <= 0) cart.splice(Number(event.target.dataset.quantity), 1);
  }
  renderCart();
});
document.querySelector('.checkout-button').addEventListener('click', () => {
  if (!cart.length) return;
  showToast('Thanks for shopping! Checkout is coming soon.');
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

renderProducts();
renderCart();
