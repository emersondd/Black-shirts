const STRIPE_PUBLISHABLE_KEY = 'pk_live_51Ujt9XRjQU4FTR5h5kxgVzIjwDO58wYUfLlyd8Dv9D9CD5opfMN20ScaLv45sGBnpmjjZC3SRAYzwJ4D4XGKWLJF00GZUvDy3O';
const CREATE_CHECKOUT_SESSION_URL = 'https://us-central1-black-tee-bbefc.cloudfunctions.net/createCheckoutSession';
const appearance = {
  theme: 'stripe',
  labels: 'auto',
  inputs: 'spaced',
  variables: {
    borderRadius: '4px',
    colorBackground: '#ffffff',
    colorDanger: '#df1b41',
    colorPrimary: '#0570de',
    colorSuccess: '#00c853',
    colorText: '#30313d',
    fontFamily: 'default',
    fontSizeBase: '16px',
    spacingUnit: '4px'
  }
};

async function startEmbeddedCheckout() {
  const status = document.querySelector('#checkout-status');
  try {
    if (!window.Stripe) throw new Error('Stripe.js did not load. Refresh the page and try again.');
    if (STRIPE_PUBLISHABLE_KEY.includes('...')) throw new Error('Set your Stripe publishable key in checkout.js before testing.');

    const items = JSON.parse(sessionStorage.getItem('stripe-checkout-items') || '[]');
    if (!Array.isArray(items) || !items.length) {
      throw new Error('Your cart is empty. Return to the store and add a shirt first.');
    }

    const stripe = Stripe(STRIPE_PUBLISHABLE_KEY);
    const response = await fetch(CREATE_CHECKOUT_SESSION_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ items })
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || `Unable to start checkout (HTTP ${response.status}).`);
    if (!result.client_secret) throw new Error('Checkout did not return a client secret.');

    const checkout = stripe.initCheckoutFormSdk({ clientSecret: result.client_secret, appearance });
    const form = checkout.createForm({ layout: 'expanded' });
    form.mount('#checkout-form');

    const loadActionsResult = await checkout.loadActions();
    if (loadActionsResult.type !== 'success') {
      console.error('Stripe Checkout form load failed:', loadActionsResult);
      const loadError = loadActionsResult.error;
      const detail = typeof loadError === 'string'
        ? loadError
        : loadError?.message || loadError?.type || 'Stripe returned an unspecified loading error.';
      throw new Error(`Could not load the payment form: ${detail}`);
    }

    form.on('confirm', async event => {
      status.textContent = 'Confirming your payment…';
      try {
        await loadActionsResult.actions.confirm({ formConfirmEvent: event });
      } catch (error) {
        status.textContent = error.message || 'Payment confirmation failed. Please try again.';
        console.error('Stripe payment confirmation error:', error);
      }
    });
    status.textContent = '';
  } catch (error) {
    status.textContent = error.message || 'Unable to load checkout.';
    console.error('Embedded Stripe Checkout setup failed:', error);
  }
}

startEmbeddedCheckout();
