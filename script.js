const PRODUCT = {
  name: '',
  price: null,
  image: '',
  variantsBySize: {}
};
const cart = [];
let selectedSize = null;
let toastTimer;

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
  .product-gallery { display: flex; flex-direction: column; }
  .product-image-stage { position: relative; width: 100%; }
  .product-image-stage .product-photo { display: block; width: 100%; height: min(62vh, 620px); max-height: 620px; object-fit: contain; }
  .gallery-arrow { position: absolute; z-index: 2; top: 50%; display: grid; width: 44px; height: 44px; place-items: center; transform: translateY(-50%); border: 1px solid rgba(23,23,19,.2); border-radius: 50%; background: rgba(255,254,250,.94); color: #171713; font: 28px/1 sans-serif; cursor: pointer; box-shadow: 0 2px 10px rgba(0,0,0,.12); }
  .gallery-arrow:hover { background: #d9ed78; }
  .gallery-arrow:focus-visible { outline: 3px solid #171713; outline-offset: 3px; }
  .gallery-arrow:disabled { display: none; }
  .gallery-arrow--previous { left: 14px; }
  .gallery-arrow--next { right: 14px; }
  .product-thumbnails { display: flex; gap: 8px; overflow-x: auto; overflow-y: hidden; width: 100%; min-height: 96px; padding: 8px 8px 10px; background: #fff; border-top: 1px solid #d8d5cb; }
  .product-thumbnail { flex: 0 0 76px; width: 76px; height: 86px; padding: 3px; border: 2px solid #d8d5cb; background: #fff; cursor: pointer; }
  .product-thumbnail[aria-current="true"] { border: 3px solid #171713; }
  .product-thumbnail img { display: block; width: 100%; height: 100%; object-fit: cover; }
  .policy-dialog { width: min(720px, calc(100% - 32px)); max-height: 82vh; border: 0; padding: 0; background: #fffefa; color: #171713; }
  .policy-dialog::backdrop { background: rgba(23,23,19,.55); }
  .policy-dialog-content { padding: 28px; }
  .policy-dialog h2 { margin: 8px 0 18px; font-family: 'Syne', sans-serif; }
  .policy-dialog h3 { margin: 20px 0 6px; }
  .policy-dialog p, .policy-dialog li { line-height: 1.65; }
  .policy-dialog .dialog-close { position: sticky; top: 0; float: right; }
  .site-footer .footer-policies { display: flex; flex-wrap: wrap; gap: 12px 18px; }
  .footer-policies button { border: 0; padding: 0; background: none; color: inherit; font: inherit; text-decoration: underline; cursor: pointer; }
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
  document.querySelectorAll('.cart-count').forEach(element => element.textContent = String(count));

  const drawer = document.querySelector('.cart-drawer');
  drawer.classList.toggle('is-empty', count === 0);
  document.querySelector('.cart-items').innerHTML = cart.map((item, index) => `
    <article class="cart-line">
      ${PRODUCT.image ? `<img src="${PRODUCT.image}" alt="">` : ''}
      <div><h3>${PRODUCT.name}</h3><p>Black / Size ${item.size}</p><p>${formatPrice(item.price)}</p>
        <div class="quantity-control"><button type="button" data-quantity="${index}" data-change="-1" aria-label="Decrease quantity">−</button><span>${item.quantity}</span><button type="button" data-quantity="${index}" data-change="1" aria-label="Increase quantity">+</button></div>
      </div><button type="button" data-remove="${index}" aria-label="Remove item">REMOVE</button>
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

let galleryImages = [];
let activeGalleryIndex = 0;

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
      const matches = variants.filter(variant => new RegExp(`(^|[^A-Z0-9])${size}(?=$|[^A-Z0-9])`, 'i').test(variant.title));
      if (matches.length === 1 && Number.isFinite(matches[0].price)) PRODUCT.variantsBySize[size] = { id: matches[0].id, price: matches[0].price };
    }

    if (printifyStatus) printifyStatus.textContent = photos.length > 1 ? `Product connected · ${photos.length} photos` : photos.length === 1 ? 'Product connected · 1 photo' : 'Product connected';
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

const policies = {
  shipping: `<h2>Shipping Policy</h2><p>BSO currently ships to the United States. Shipping is free on all orders.</p><p>Orders typically ship within 7 business days. Delivery times begin after processing and may vary by carrier and destination.</p><p>For tracking or delivery questions, email <a href="mailto:emersond745@gmail.com">emersond745@gmail.com</a>.</p>`,
  returns: `<h2>Returns & Refunds</h2><p>Eligible items may be returned within 30 days of delivery. Items must be unused, unwashed, and in original condition.</p><p>The customer is responsible for the return shipping label fee. Refunds are issued to the original payment method after the returned item is received and inspected.</p><p>Mail returns to:</p><address>BSO<br>3460 Richmond Rd<br>Lincoln, NE 68504</address><p>Contact <a href="mailto:emersond745@gmail.com">emersond745@gmail.com</a> before sending a return.</p>`,
  privacy: `<h2>Privacy Policy</h2><p>BSO collects information you provide when placing an order or contacting us, including name, email, shipping address, and payment-related details.</p><h3>How information is used</h3><p>We use information to process orders, provide customer support, prevent fraud, comply with legal obligations, and improve the store.</p><h3>Sharing</h3><p>Order and payment information may be shared with Printify and the payment, fulfillment, shipping, and store providers needed to complete transactions. We do not sell your personal information.</p><h3>Cookies</h3><p>Our providers may use cookies or similar technologies for essential site operation, analytics, fraud prevention, and marketing. Where required, consent tools or browser settings apply.</p><h3>Your rights</h3><p>California and certain other residents may request access, correction, deletion, or opt-out of certain data uses. Contact <a href="mailto:emersond745@gmail.com">emersond745@gmail.com</a>.</p><h3>Contact</h3><address>BSO<br>3460 Richmond Rd<br>Lincoln, NE 68504</address>`,
  terms: `<h2>Terms & Conditions</h2><p>By using this website or placing an order, you agree to these terms.</p><h3>Products and orders</h3><p>We aim to display accurate products, prices, availability, and descriptions. We may cancel or refuse an order when there is a pricing, inventory, fraud, or fulfillment issue.</p><h3>Payments</h3><p>Payment must be authorized before an order is accepted. Applicable sales tax is shown at checkout.</p><h3>Shipping and returns</h3><p>Shipping is free within the United States and typically takes up to 7 business days to process and ship. Returns follow the 30-day Returns & Refunds policy.</p><h3>Intellectual property</h3><p>Website content, branding, and designs belong to BSO or their respective owners and may not be reused without permission.</p><h3>Limitation of liability</h3><p>To the maximum extent allowed by law, BSO is not liable for indirect or consequential losses arising from use of the website or products.</p><h3>Contact</h3><p><a href="mailto:emersond745@gmail.com">emersond745@gmail.com</a></p>`,
  product: `<h2>Product Information</h2><p><strong>Fiber content:</strong> 100% cotton</p><p><strong>Country of origin:</strong> Made in Bangladesh</p><p>Follow the care label attached to the garment. Printify or the garment manufacturer may supply the physical permanent textile label and RN/business identity required by applicable law.</p>`,
  accessibility: `<h2>Accessibility</h2><p>BSO is working to provide a website that is usable by people with disabilities. If you encounter an accessibility barrier, email <a href="mailto:emersond745@gmail.com">emersond745@gmail.com</a> with the page and issue.</p>`,
  taxes: `<h2>Sales Tax</h2><p>Applicable sales tax is calculated and displayed at checkout based on the shipping address and current law. BSO does not collect taxes outside of states or jurisdictions where we have a collection obligation.</p>`
};

function openPolicy(key) {
  let dialog = document.querySelector('.policy-dialog');
  if (!dialog) {
    dialog = document.createElement('dialog');
    dialog.className = 'policy-dialog';
    dialog.innerHTML = `<button type="button" class="dialog-close" aria-label="Close policy">×</button><div class="policy-dialog-content"></div>`;
    document.body.append(dialog);
    dialog.querySelector('.dialog-close').addEventListener('click', () => dialog.close());
    dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });
  }
  dialog.querySelector('.policy-dialog-content').innerHTML = policies[key] || '';
  dialog.showModal();
}

function installPolicyFooterLinks() {
  const footer = document.querySelector('.site-footer');
  if (!footer) return;
  let links = footer.querySelector('.footer-policies');
  if (!links) {
    links = document.createElement('div');
    links.className = 'footer-policies';
    footer.append(links);
  }
  const entries = [['shipping','Shipping'],['returns','Returns & Refunds'],['privacy','Privacy'],['terms','Terms'],['taxes','Sales Tax'],['product','Product Labeling'],['accessibility','Accessibility']];
  links.innerHTML = entries.map(([key, label]) => `<button type="button" data-policy="${key}">${label}</button>`).join('');
  links.addEventListener('click', event => {
    const button = event.target.closest('[data-policy]');
    if (button) openPolicy(button.dataset.policy);
  });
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
document.querySelector('.size-guide').addEventListener('click', () => document.querySelector('.size-dialog').showModal());
document.querySelector('.dialog-close').addEventListener('click', () => document.querySelector('.size-dialog').close());
document.querySelector('.size-dialog').addEventListener('click', event => { if (event.target === event.currentTarget) event.currentTarget.close(); });
document.addEventListener('keydown', event => { if (event.key === 'Escape') closeCart(); });

installPolicyFooterLinks();
renderCart();
loadPrintifyProduct();
