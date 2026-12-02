# Printify connection setup for Black Shirts Only

The storefront loads product data from Printify through a Firebase HTTPS Function. The API token is stored in Firebase Secret Manager and is never sent to browser code.

## Before setup

- Revoke the Printify token exposed previously and generate a replacement.
- Keep the replacement in Firebase Secret Manager; never put it in this repository or chat.
- Put the Firebase project on the Blaze plan and install Node.js 20 plus the Firebase CLI:

```sh
npm install -g firebase-tools
firebase login
```

## Configure and deploy

From the repository root:

```sh
firebase use black-tee-bbefc
firebase functions:secrets:set PRINTIFY_API_TOKEN
firebase deploy --only functions
```

When prompted by Firebase, set:

- `PRINTIFY_SHOP_ID`: your Printify shop ID.
- `PRINTIFY_PRODUCT_ID`: the ID of the Black Tee product.
- `STOREFRONT_ORIGIN`: the exact website origin, such as `https://emersondd.github.io`, with no path or trailing slash.

The deployed endpoint will be:

```text
https://us-central1-black-tee-bbefc.cloudfunctions.net/printifyProduct
```

The frontend calls this endpoint for the Printify title, default image, and variants. For size mapping, Printify variant titles should include an exact S, M, L, or XL size segment. Checkout remains disabled until you implement payment verification and a trusted Printify order endpoint.
