const { onRequest } = require('firebase-functions/v2/https');
const { defineSecret, defineString } = require('firebase-functions/params');
const Stripe = require('stripe');

const printifyToken = defineSecret('PRINTIFY_API_TOKEN');
const printifyShopId = defineString('PRINTIFY_SHOP_ID');
const printifyProductId = defineString('PRINTIFY_PRODUCT_ID');
const stripeSecret = defineSecret('STRIPE_SECRET_KEY');

const stripePriceIds = {
  S: 'price_1UjtULRjQU4FTR5hiLXeLbnb',
  M: 'price_1UjtULRjQU4FTR5hRukIWXz2',
  L: 'price_1UjtULRjQU4FTR5hPFeE6kjW',
  XL: 'price_1UjtULRjQU4FTR5hXZwn1Sw3'
};

const shippingCountries = 'AU CK FJ KI NC NR NU NZ PF PG PN SB TK TO TV VU WF WS AE AF AM AZ BD BH BN BT CN CY GE HK ID IL IN IQ JO JP KG KH KR KW KZ LA LB LK MM MN MO MV MY NP OM PH PK QA SA SG TH TJ TL TM TR TW UZ VN YE AO BF BI BJ BW CD CF CG CI CM CV DJ DZ EG ER ET GA GH GM GN GQ GW IO KE KM LR LS MA MG ML MR MU MW MZ NA NE NG RE RW SC SH SL SN SO SS ST SZ TD TF TG TN TZ UG YT ZA ZM ZW AD AL AT AX BA BE BG BY CH CZ DE DK EE ES FI FO FR GB GG GI GR HR HU IE IM IS JE LI LT LU LV MC MD ME MK MT NL NO PL PT RS RU SE SI SK SM UA VA AR BO BR BV CL CO EC FK GF GS GY PE PY SR UY VE AG AI AW BB BL BM BQ BS BZ CR CW DM DO GD GL GP GT HN HT JM KN KY LC MF MQ MS NI PA PM PR SV SX TC TT VC VG CA MX US'.split(' ');

exports.printifyProduct = onRequest({
  region: 'us-central1',
  secrets: [printifyToken],
  cors: ['https://blackt-shirtsonly.com', 'https://www.blackt-shirtsonly.com']
}, async (req, res) => {
  if (req.method !== 'GET') {
    res.set('Allow', 'GET');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const shopId = printifyShopId.value().trim();
  const productId = printifyProductId.value().trim();
  if (!shopId || !productId) {
    return res.status(503).json({ error: 'Printify shop and product IDs are not configured.' });
  }

  try {
    const response = await fetch(
      `https://api.printify.com/v1/shops/${encodeURIComponent(shopId)}/products/${encodeURIComponent(productId)}.json`,
      {
        headers: {
          Authorization: `Bearer ${printifyToken.value()}`,
          Accept: 'application/json'
        },
        signal: AbortSignal.timeout(10000)
      }
    );

    if (!response.ok) {
      console.error('Printify product request failed with status', response.status);
      return res.status(502).json({ error: 'Could not load the connected Printify product.' });
    }

    const product = await response.json();
    const images = Array.isArray(product.images) ? product.images : [];
    const variants = Array.isArray(product.variants) ? product.variants : [];
    const photos = images
      .filter(image => image && typeof image.src === 'string' && image.src)
      .map(image => ({
        src: String(image.src),
        is_default: Boolean(image.is_default),
        variant_ids: Array.isArray(image.variant_ids) ? image.variant_ids.map(String) : []
      }));
    const defaultImage = photos.find(image => image.is_default) || photos[0];

    return res.json({
      id: String(product.id || productId),
      title: String(product.title || 'The Black Tee'),
      description: String(product.description || ''),
      image: defaultImage ? defaultImage.src : '',
      images: photos,
      variants: variants.map(variant => {
        const cents = Number(variant.price);
        return {
          id: String(variant.id),
          title: String(variant.title || ''),
          price: Number.isFinite(cents) ? cents / 100 : null,
          available: variant.is_enabled !== false && variant.is_available !== false
        };
      })
    });
  } catch (error) {
    console.error('Printify product connection error:', error.name || 'unknown error');
    return res.status(502).json({ error: 'Could not connect to Printify right now.' });
  }
});

exports.createCheckoutSession = onRequest({
  region: 'us-central1',
  secrets: [stripeSecret],
  cors: ['https://www.blackt-shirtsonly.com', 'https://blackt-shirtsonly.com']
}, async (req, res) => {
  if (req.method !== 'POST') {
    res.set('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const items = req.body && req.body.items;
  if (!Array.isArray(items) || items.length < 1 || items.length > 10) {
    return res.status(400).json({ error: 'Provide between 1 and 10 cart items.' });
  }

  const lineItems = [];
  for (const item of items) {
    const size = String(item && item.size || '').toUpperCase();
    const quantity = Number(item && item.quantity);
    if (!Object.hasOwn(stripePriceIds, size) || !Number.isInteger(quantity) || quantity < 1 || quantity > 10) {
      return res.status(400).json({ error: 'Cart contains an invalid size or quantity.' });
    }
    lineItems.push({ price: stripePriceIds[size], quantity });
  }

  try {
    const stripe = new Stripe(stripeSecret.value(), { apiVersion: '2026-03-25.dahlia' });
    const session = await stripe.checkout.sessions.create({
      ui_mode: 'form',
      mode: 'payment',
      billing_address_collection: 'required',
      phone_number_collection: { enabled: false },
      automatic_tax: { enabled: true },
      submit_type: 'auto',
      shipping_address_collection: { allowed_countries: ['AU', 'CK', 'FJ', 'GU', 'KI', 'NC', 'NR', 'NU', 'NZ', 'PF', 'PG', 'PN', 'SB', 'TK', 'TO', 'TV', 'VU', 'WF', 'WS', 'AE', 'AF', 'AM', 'AZ', 'BD', 'BH', 'BN', 'BT', 'CN', 'CY', 'GE', 'HK', 'ID', 'IL', 'IN', 'IQ', 'JO', 'JP', 'KG', 'KH', 'KR', 'KW', 'KZ', 'LA', 'LB', 'LK', 'MM', 'MN', 'MO', 'MV', 'MY', 'NP', 'OM', 'PH', 'PK', 'QA', 'SA', 'SG', 'TH', 'TJ', 'TL', 'TM', 'TR', 'TW', 'UZ', 'VN', 'YE', 'AO', 'BF', 'BI', 'BJ', 'BW', 'CD', 'CF', 'CG', 'CI', 'CM', 'CV', 'DJ', 'DZ', 'EG', 'ER', 'ET', 'GA', 'GH', 'GM', 'GN', 'GQ', 'GW', 'IO', 'KE', 'KM', 'LR', 'LS', 'MA', 'MG', 'ML', 'MR', 'MU', 'MW', 'MZ', 'NA', 'NE', 'NG', 'RE', 'RW', 'SC', 'SH', 'SL', 'SN', 'SO', 'SS', 'ST', 'SZ', 'TD', 'TF', 'TG', 'TN', 'TZ', 'UG', 'YT', 'ZA', 'ZM', 'ZW', 'AD', 'AL', 'AT', 'AX', 'BA', 'BE', 'BG', 'BY', 'CH', 'CZ', 'DE', 'DK', 'EE', 'ES', 'FI', 'FO', 'FR', 'GB', 'GG', 'GI', 'GR', 'HR', 'HU', 'IE', 'IM', 'IS', 'JE', 'LI', 'LT', 'LU', 'LV', 'MC', 'MD', 'ME', 'MK', 'MT', 'NL', 'NO', 'PL', 'PT', 'RS', 'RU', 'SE', 'SI', 'SK', 'SM', 'UA', 'VA', 'AR', 'BO', 'BR', 'BV', 'CL', 'CO', 'EC', 'FK', 'GF', 'GS', 'GY', 'PE', 'PY', 'SR', 'UY', 'VE', 'AG', 'AI', 'AW', 'BB', 'BL', 'BM', 'BQ', 'BS', 'BZ', 'CR', 'CW', 'DM', 'DO', 'GD', 'GL', 'GP', 'GT', 'HN', 'HT', 'JM', 'KN', 'KY', 'LC', 'MF', 'MQ', 'MS', 'NI', 'PA', 'PM', 'PR', 'SV', 'SX', 'TC', 'TT', 'VC', 'VG', 'CA', 'MX', 'US'] },
      name_collection: { individual: { enabled: true } },
      integration_identifier: 'custom_embedded_web_0001',
      return_url: 'https://www.blackt-shirtsonly.com/checkout-complete.html?session_id={CHECKOUT_SESSION_ID}',
      line_items: lineItems
    });

    return res.json({ client_secret: session.client_secret });
  } catch (error) {
    console.error('Stripe Checkout session creation failed:', error.message);
    return res.status(502).json({ error: 'Could not start checkout right now.' });
  }
});
