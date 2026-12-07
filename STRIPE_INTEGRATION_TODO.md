## Values to Replace

There are no placeholder Checkout Session values remaining in the checked-in integration. The live publishable key and S/M/L/XL Price IDs are configured in the client and server files. Confirm the Firebase Secret Manager value is the matching live Stripe secret key (`sk_live_...`); the secret itself is intentionally not stored in this repository.

## Configured Parameters

The Checkout Studio parameters are configured in [functions/index.js](functions/index.js):

| Parameter | Value |
|-----------|-------|
| `ui_mode` | `form` |
| `mode` | `payment` (one-time payment) |
| `billing_address_collection` | `required` |
| `phone_number_collection` | `{ enabled: false }` |
| `automatic_tax` | `{ enabled: true }` |
| `submit_type` | `auto` |
| `shipping_address_collection` | The configured country list from Checkout Studio; specified in the Session call in `functions/index.js`. |
| `name_collection` | `{ individual: { enabled: true } }` |
| `integration_identifier` | `custom_embedded_web_0001` |
| `return_url` | `https://www.blackt-shirtsonly.com/checkout-complete.html?session_id={CHECKOUT_SESSION_ID}` |
| `line_items` | Real live Stripe Price IDs mapped to sizes S, M, L, and XL; cart quantities are validated server-side. |

`payment_method_collection` is omitted because this integration uses one-time `payment` mode; it is only included for subscription mode per the integration requirements.

## Setup and next steps

1. Verify `STRIPE_SECRET_KEY` in Firebase Secret Manager is the live secret key matching the live publishable key and Price IDs. Keep this secret out of source control and chat.
2. Automatic tax is enabled in the Checkout Session. In Stripe Dashboard, configure tax registrations for the jurisdictions where you are obligated to collect tax, and verify product tax settings and shipping tax treatment. Enabling the API parameter alone does not configure tax registrations.
3. Deploy the function from the repository root:

   ```sh
   firebase deploy --only functions:createCheckoutSession --project black-tee-bbefc
   ```

4. Test with Stripe test mode using matching test publishable/secret keys and test-mode Price IDs; a test card such as `4242 4242 4242 4242`, any future expiry date, and any CVC can be used. Do not use real card details in test mode. The production storefront currently uses live configuration.
5. Verify the return page, shipping destinations, tax calculation, payment confirmation, and order email behavior before relying on live checkout.
6. This integration creates Checkout Sessions but does not yet create Printify orders or fulfill purchases. Add verified Stripe webhook handling, fulfillment, inventory/order tracking, and refunds before treating the store as production-ready. A return to the completion page is not proof of payment.

## Project structure

- [functions/index.js](functions/index.js) — Firebase HTTPS functions, live size-to-Price mapping, and Checkout Session creation.
- [checkout-launcher.js](checkout-launcher.js) — captures the storefront bag and opens the embedded checkout page.
- [checkout.html](checkout.html) and [checkout.js](checkout.js) — load Stripe.js from Stripe's Dahlia URL and mount/confirm the embedded Checkout Form.
- [checkout-complete.html](checkout-complete.html) — Stripe return destination.

## How it works

The storefront stores selected sizes and quantities in session storage and opens `checkout.html`. The browser posts the cart to the Firebase function. The server validates sizes and quantities, maps each size to a live Stripe Price ID, creates a Checkout Session with automatic tax enabled, and returns its client secret. Stripe.js renders the embedded form and handles confirmation in Stripe-hosted UI.

## Resources

- [Stripe Support](https://support.stripe.com)
- [Stripe documentation](https://docs.stripe.com/mcp)
