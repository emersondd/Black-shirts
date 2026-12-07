const { onRequest } = require('firebase-functions/v2/https');
const { defineSecret, defineString } = require('firebase-functions/params');

const printifyToken = defineSecret('PRINTIFY_API_TOKEN');
const printifyShopId = defineString('PRINTIFY_SHOP_ID');
const printifyProductId = defineString('PRINTIFY_PRODUCT_ID');
const storefrontOrigin = defineString('STOREFRONT_ORIGIN');

exports.printifyProduct = onRequest({
  region: 'us-central1',
  secrets: [printifyToken],
  cors: [storefrontOrigin.value()] 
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
    const defaultImage = images.find(image => image && image.is_default && image.src)
      || images.find(image => image && image.src);

    return res.json({
      id: String(product.id || productId),
      title: String(product.title || 'The Black Tee'),
      description: String(product.description || ''),
      image: defaultImage ? String(defaultImage.src) : '',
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
