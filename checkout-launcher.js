(() => {
  const checkoutButton = document.querySelector('.checkout-button');
  if (!checkoutButton) return;

  checkoutButton.addEventListener('click', () => {
    const items = [...document.querySelectorAll('.cart-line')].map(line => {
      const description = line.querySelector('p')?.textContent || '';
      const match = description.match(/Size\s+(S|M|L|XL)\b/i);
      const quantity = Number(line.querySelector('.quantity-control span')?.textContent);
      return match && Number.isInteger(quantity) && quantity > 0
        ? { size: match[1].toUpperCase(), quantity }
        : null;
    }).filter(Boolean);

    if (!items.length) return;
    sessionStorage.setItem('stripe-checkout-items', JSON.stringify(items));
    window.location.assign('checkout.html');
  });
})();
