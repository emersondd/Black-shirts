## Values to Replace

The checkout contains placeholders and must be configured before testing payments or going live.

**Files containing placeholders:**
- [checkout.js](checkout.js)
- [functions/index.js](functions/index.js)

| Field | Current Value | What to Set |
|-------|--------------|-------------|
| `STRIPE_PUBLISHABLE_KEY` | `pk_test_...` | Your Stripe test publishable key from the Stripe Dashboard. Use a live publishable key only when ready for production. |
| `line_items` price for size S | `price_...` | The Stripe Price ID for the S-size black tee. |
| `line_items` price for size M | `price_...` | The Stripe Price ID for the M-size black tee. |
| `line_items` price for size L | `price_...` | The Stripe Price ID for the L-size black tee. |
| `line_items` price for size XL | `price_...` | The Stripe Price ID for the XL-size black tee. |

## Configured Parameters

These Checkout Session parameters are configured in [functions/index.js](functions/index.js):

| Parameter | Value |
|-----------|-------|
| `ui_mode` | `form` |
| `mode` | `payment` (one-time payment) |
| `billing_address_collection` | `required` |
| `phone_number_collection` | `{ enabled: false }` |
| `automatic_tax` | `{ enabled: false }` |
| `submit_type` | `auto` |
| `shipping_address_collection` | The full allowed-country list specified in the integration request; see `shippingCountries` in `functions/index.js`. |
| `name_collection` | `{ individual: { enabled: true } }` |
| `saved_payment_method_options` | `{ payment_method_save: "enabled" }` |
| `integration_identifier` | `custom_embedded_web_0001` |
| `return_url` | `https://www.blackt-shirtsonly.com/checkout-complete.html?session_id={CHECKOUT_SESSION_ID}` |
| `line_items` | One configured Stripe Price ID per selected size, with cart quantity |

`payment_method_collection` is omitted because this is a one-time `payment` session; the requested rule only includes it for subscriptions.

## Setup and next steps

1. In Stripe Dashboard, create a product and four one-time prices for the black tee (one for each size). Replace the four `price_...` values in `functions/index.js` with those Price IDs.
2. Replace `pk_test_...` in `checkout.js` with your Stripe test publishable key.
3. Set the server-only secret using Firebase Secret Manager from the repository root:

   ```sh
   firebase functions:secrets:set STRIPE_SECRET_KEY
   ```

   Enter your Stripe **test secret key** at the prompt. Never put it in browser code or commit it. The Firebase function reads the same `STRIPE_SECRET_KEY` secret.
4. Install/update function dependencies if needed (`stripe` is already listed in `functions/package.json`), then deploy from the repository root:

   ```sh
   firebase deploy --only functions
   ```

5. Publish the static files to the site's host. Keep Firebase CORS origins aligned with the actual storefront origin.
6. Use Stripe test mode and a test card such as `4242 4242 4242 4242`, any future expiry date, and any CVC. Test declines and authentication flows with Stripe's documented test cards. Do not use real card details in test mode.
7. Before going live, switch to live Stripe keys and live Price IDs, confirm shipping/tax and legal settings, and test a real low-value transaction.
8. This integration creates Checkout Sessions but does not yet create Printify orders or fulfill purchases. Add verified Stripe webhook handling, fulfillment, inventory/order tracking, and refunds before treating the store as production-ready. Checkout completion URLs are not proof of payment.

## Project structure

- `functions/index.js` — Firebase HTTPS functions for product data and Stripe Checkout Session creation.
- `checkout-launcher.js` — captures the storefront bag and opens the embedded checkout page.
- `checkout.html` / `checkout.js` — loads Stripe.js and mounts the embedded Checkout Form.
- `checkout-complete.html` — Stripe return destination; currently a simple status page.

## How it works

The bag button serializes the selected sizes and quantities to same-origin session storage, then opens `checkout.html`. That page posts the cart choices to the Firebase function. The server maps each validated size to a configured Stripe Price ID, creates a Checkout Session, and returns its client secret; Stripe.js renders the form and handles confirmation in its hosted iframe.

## Resources

- [Stripe Support](https://support.stripe.com)
- [Stripe documentation](https://docs.stripe.com/mcp)
