const PRODUCT = {
  name: '',
  price: null,
  image: '',
  variantsBySize: {}
};
const cart = [];
let selectedSize = null;
let toastTimer;
let galleryImages = [];
let activeGalleryIndex = 0;

const status = document.querySelector('.selection-status');
const addButton = document.querySelector('.add-button');
const printifyStatus = document.querySelector('.printify-status');
const productPhoto = document.querySelector('.product-photo');
const displayedPrice = document.querySelector('.price-row .price');
const addPrice = addButton.querySelector(':scope > span:last-child');
const productHeading = document.querySelector('.product-info h1');

if (productHeading) productHeading.textContent = '';
if (productPhoto) {
  productPhoto.removeAttribute('src');
  productPhoto.style.backgroundColor = '#fff';
  productPhoto.style.objectFit = 'contain';
}
showPrice(null);
addButton.disabled = true;

const galleryStyle = document.createElement('style');
galleryStyle.textContent = `
  .product-gallery {
    display: flex;
    flex-direction: column;
  }
  .product-image-stage {
    position: relative;
    width: 100%;
  }
  .product-image-stage .product-photo {
    display: block;
    width: 100%;
    height: min(62vh, 620px);
    max-height: 620px;
    object-fit: contain;
  }
  .gallery-arrow {
    position: absolute;
    z-index: 2;
    top: 50%;
    display: grid;
    width: 44px;
    height: 44px;
    place-items: center;
    transform: translateY(-50%);
    border: 1px solid rgba(23, 23, 19, .2);
    border-radius: 50%;
    background: rgba(255, 254, 250, .94);
    color: #171713;
    font: 28px/1 sans-serif;
    cursor: pointer;
    box-shadow: 0 2px 10px rgba(0, 0, 0, .12);
  }
  .gallery-arrow:hover { background: #d9ed78; }
  .gallery-arrow:focus-visible { outline: 3px solid #171713; outline-offset: 3px; }
  .gallery-arrow:disabled { display: none; }
  .gallery-arrow--previous { left: 14px; }
  .gallery-arrow--next { right: 14px; }
  .product-thumbnails {
    display: flex;
    gap: 8px;
    overflow-x: auto;
    overflow-y: hidden;
    width: 100%;
    min-height: 96px;
    padding: 8px 8px 10px;
    background: #fff;
    border-top: 1px solid #d8d5cb;
  }
  .product-thumbnail {
    flex: 0 0 76px;
    width: 76px;
    height: 86px;
    padding: 3px;
    border: 2px solid #d8d5cb;
    background: #fff;
    cursor: pointer;
  }
  .product-thumbnail[aria-current="true"] { border: 3px solid #171713; }
  .product-thumbnail img {
    display: block;
    width: 100%;
    height: 100%;
    object-fit: cover;
  }
  @media (max-width: 680px) {
    .product-image-stage .product-photo { height: min(52vh, 480px); }
    .gallery-arrow { width: 40px; height: 40px; }
    .gallery-arrow--previous { left: 10px; }
    .gallery-arrow--next { right: 10px; }
  }
`;
document.head.append(galleryStyle);

function showPrice(price) {
  const value = Number.isFinite(price) && price >= 0 ? `$${price.toFixed(2)}` : '';
  if (displayedPrice) displayedPrice.textContent = value;
  if (addPrice) addPrice.textContent = value;
}

function formatPrice(price) {
  return `$${Number(price).toFixed(2)}`;
}

function renderCart() {
  const count = cart.reduce((total, item) => total + item.quantity, 0);
  document.querySelectorAll('.cart-count').forEach(element => {
    element.textContent = String(count);
  });

  const drawer = document.querySelector('.cart-drawer');
  drawer.classList.toggle('is-empty', count === 0);
  document.querySelector('.cart-items').innerHTML = cart.map((item, index) => `
    <article class="cart-line">
      ${PRODUCT.image ? `<img src="${PRODUCT.image}" alt="">` : ''}
      <div>
        <h3>${PRODUCT.name}</h3>
        <p>Black / Size ${item.size}</p>
        <p>${formatPrice(item.price)}</p>
        <div class="quantity-control">
          <button type="button" data-quantity="${index}" data-change="-1" aria-label="Decrease quantity">−</button>
          <span>${item.quantity}</span>
          <button type="button" data-quantity="${index}" data-change="1" aria-label="Increase quantity">+</button>
        </div>
      </div>
      <button type="button" data-remove="${index}" aria-label="Remove item">REMOVE</button>
    </article>`).join('');

  const subtotal = cart.reduce((total, item) => total + item.price * item.quantity, 0);
  document.querySelector('.subtotal strong').textContent = formatPrice(subtotal);
  const remaining = Math.max(0, 75 - subtotal);
  document.querySelector('.shipping-note').innerHTML = remaining
    ? `You're <strong>${formatPrice(remaining)}</strong> away from free shipping.`
    : 'You’ve unlocked free shipping.';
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

function showPrintifyGallery(images, title) {
  if (!productPhoto || images.length === 0) return;

  galleryImages = images;
  activeGalleryIndex = 0;
  let stage = productPhoto.closest('.product-image-stage');
  if (!stage) {
    stage = document.createElement('div');
    stage.className = 'product-image-stage';
    productPhoto.parentElement.insertBefore(stage, productPhoto);
    stage.append(productPhoto);
  }

  let previous = stage.querySelector('.gallery-arrow--previous');
  let next = stage.querySelector('.gallery-arrow--next');
  if (!previous) {
    previous = document.createElement('button');
    previous.type = 'button';
    previous.className = 'gallery-arrow gallery-arrow--previous';
    previous.setAttribute('aria-label', 'Show previous product image');
    previous.textContent = '‹';
    previous.addEventListener('click', () => selectGalleryIndex(activeGalleryIndex - 1, title));
    stage.append(previous);
  }
  if (!next) {
    next = document.createElement('button');
    next.type = 'button';
    next.className = 'gallery-arrow gallery-arrow--next';
    next.setAttribute('aria-label', 'Show next product image');
    next.textContent = '›';
    next.addEventListener('click', () => selectGalleryIndex(activeGalleryIndex + 1, title));
    stage.append(next);
  }
  previous.disabled = images.length < 2;
  next.disabled = images.length < 2;

  let thumbnails = productPhoto.parentElement.parentElement.querySelector('.product-thumbnails');
  if (!thumbnails) {
    thumbnails = document.createElement('div');
    thumbnails.className = 'product-thumbnails';
    thumbnails.setAttribute('aria-label', 'Product photos');
    stage.insertAdjacentElement('afterend', thumbnails);
  }

  thumbnails.replaceChildren();
  images.forEach((photo, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'product-thumbnail';
    button.setAttribute('aria-label', `Show product photo ${index + 1}`);
    button.setAttribute('aria-current', String(index === 0));

    const thumbnailImage = document.createElement('img');
    thumbnailImage.src = photo.src;
    thumbnailImage.alt = '';
    thumbnailImage.loading = 'lazy';
    button.append(thumbnailImage);
    button.addEventListener('click', () => selectGalleryIndex(index, title));
    thumbnails.append(button);
  });

  selectGalleryIndex(0, title);
}

function selectGalleryIndex(index, title) {
  if (!galleryImages.length) return;
  activeGalleryIndex = (index + galleryImages.length) % galleryImages.length;
  const photo = galleryImages[activeGalleryIndex];
  const preload = new Image();
  preload.onload = () => {
    productPhoto.src = photo.src;
    productPhoto.alt = title || 'Printify product';
    PRODUCT.image = photo.src;
    document.querySelectorAll('.product-thumbnail').forEach((button, buttonIndex) => {
      button.setAttribute('aria-current', String(buttonIndex === activeGalleryIndex));
      if (buttonIndex === activeGalleryIndex) button.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    });
  };
  preload.onerror = () => console.warn('Could not load Printify product photo:', photo.src);
  preload.src = photo.src;
}

function refreshSelectedPrice() {
  const variant = selectedSize ? PRODUCT.variantsBySize[selectedSize] : null;
  const price = variant && Number.isFinite(variant.price) ? variant.price : null;
  PRODUCT.price = price;
  showPrice(price);
  addButton.disabled = !PRODUCT.name || !variant || !Number.isFinite(variant.price);
}

async function loadPrintifyProduct() {
  try {
    const { PRINTIFY_PRODUCT_ENDPOINT } = await import('./printify-config.js');
    const response = await fetch(PRINTIFY_PRODUCT_ENDPOINT, { headers: { Accept: 'application/json' } });
    if (!response.ok) throw new Error(`Product endpoint returned ${response.status}`);
    const product = await response.json();

    if (typeof product.title === 'string' && product.title.trim()) {
      PRODUCT.name = product.title.trim();
      if (productHeading) productHeading.textContent = PRODUCT.name;
    }

    const photos = Array.isArray(product.images)
      ? product.images.filter(photo => photo && typeof photo.src === 'string' && photo.src)
      : (product.image ? [{ src: product.image, is_default: true }] : []);
    photos.sort((a, b) => Number(Boolean(b.is_default)) - Number(Boolean(a.is_default)));
    showPrintifyGallery(photos, PRODUCT.name);

    const variants = Array.isArray(product.variants) ? product.variants.filter(item => item.available) : [];
    for (const size of ['S', 'M', 'L', 'XL']) {
      const matches = variants.filter(variant =>
        new RegExp(`(^|[^A-Z0-9])${size}(?=$|[^A-Z0-9])`, 'i').test(variant.title)
      );
      if (matches.length === 1 && Number.isFinite(matches[0].price)) {
        PRODUCT.variantsBySize[size] = { id: matches[0].id, price: matches[0].price };
      }
    }

    if (printifyStatus) {
      printifyStatus.textContent = photos.length > 1
        ? `Product connected · ${photos.length} photos`
        : photos.length === 1
          ? 'Product connected · 1 photo'
          : 'Product connected';
    }

    if (selectedSize) refreshSelectedPrice();
    else {
      const smallVariant = PRODUCT.variantsBySize.S;
      PRODUCT.price = smallVariant ? smallVariant.price : null;
      showPrice(PRODUCT.price);
    }
  } catch (error) {
    if (printifyStatus) printifyStatus.textContent = 'Printify product photos are unavailable right now.';
    if (productHeading) productHeading.textContent = '';
    showPrice(null);
    addButton.disabled = true;
    console.info('Printify product is not connected:', error.message);
  }
}

document.querySelector('.size-options').addEventListener('click', event => {
  const button = event.target.closest('[data-size]');
  if (!button) return;
  selectedSize = button.dataset.size;
  document.querySelectorAll('.size-button').forEach(item => {
    const selected = item === button;
    item.classList.toggle('selected', selected);
    item.setAttribute('aria-pressed', String(selected));
  });
  if (status) status.textContent = `Size ${selectedSize} selected`;
  refreshSelectedPrice();
});

addButton.addEventListener('click', () => {
  if (!selectedSize) return;
  const variant = PRODUCT.variantsBySize[selectedSize];
  if (!variant || !Number.isFinite(variant.price) || !PRODUCT.name) return;
  const existing = cart.find(item => item.size === selectedSize);
  if (existing) existing.quantity += 1;
  else cart.push({ size: selectedSize, quantity: 1, price: variant.price, printifyVariantId: variant.id });
  renderCart();
  showToast(`${PRODUCT.name} / ${selectedSize} added to your bag`);
});

document.querySelector('.cart-trigger').addEventListener('click', openCart);
document.querySelector('.cart-close').addEventListener('click', closeCart);
document.querySelector('.cart-backdrop').addEventListener('click', closeCart);
document.querySelector('.cart-items').addEventListener('click', event => {
  const removeButton = event.target.closest('[data-remove]');
  if (removeButton) cart.splice(Number(removeButton.dataset.remove), 1);
  const quantityButton = event.target.closest('[data-quantity]');
  if (quantityButton) {
    const index = Number(quantityButton.dataset.quantity);
    cart[index].quantity += Number(quantityButton.dataset.change);
    if (cart[index].quantity <= 0) cart.splice(index, 1);
  }
  renderCart();
});
document.querySelector('.checkout-button').addEventListener('click', () => {
  if (cart.length) showToast('Checkout is coming soon');
});
document.querySelector('.size-guide').addEventListener('click', () => {
  document.querySelector('.size-dialog').showModal();
});
document.querySelector('.dialog-close').addEventListener('click', () => {
  document.querySelector('.size-dialog').close();
});
document.querySelector('.size-dialog').addEventListener('click', event => {
  if (event.target === event.currentTarget) event.currentTarget.close();
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape') closeCart();
});

renderCart();
loadPrintifyProduct();
