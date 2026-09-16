const axios = require('axios');

const API_URL = 'https://www.melhorenvio.com.br/api/v2/me/shipment/calculate';
const USER_AGENT = 'Artesão Conectado/1.0 (suporte@Artesão Conectado.com.br)'; // Boa prática para a API

/**
 * Calculate shipping using Melhor Envio API
 * @param {string} token - Bearer token
 * @param {string} originCep - Origin postal code
 * @param {string} destinationCep - Destination postal code
 * @param {Array} items - Array of items { id, width, height, length (depth), weight, price, quantity }
 */
async function calculateShipping(token, originCep, destinationCep, items) {
  if (!token || !originCep || !destinationCep || !items || items.length === 0) {
    console.warn('Melhor Envio: Missing required parameters');
    return [];
  }

  // Format products for API
  const products = items.map(item => ({
    id: String(item.id),
    width: Math.max(parseFloat(item.width) || 11, 11), // Min dimensions usually required
    height: Math.max(parseFloat(item.height) || 2, 2),
    length: Math.max(parseFloat(item.depth) || 16, 16), // 'depth' mapped to 'length'
    weight: Math.max(parseFloat(item.weight) || 0.1, 0.1),
    insurance_value: parseFloat(item.price) || 0,
    quantity: parseInt(item.quantity) || 1
  }));

  try {
    const payload = {
      from: { postal_code: originCep.replace(/\D/g, '') },
      to: { postal_code: destinationCep.replace(/\D/g, '') },
      products: products,
      options: {
        receipt: false,
        own_hand: false
      }
    };

    console.log('Melhor Envio Payload:', JSON.stringify(payload, null, 2));

    const response = await axios.post(API_URL, payload, {
      headers: {
        'Accept': 'application/json',
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
        'User-Agent': USER_AGENT
      },
      timeout: 10000 // 10s timeout
    });

    // Response is an array of quotes per carrier
    // Or if multiple items, structure might differ, but usually it calculates for the package
    return response.data;

  } catch (error) {
    if (error.response) {
      console.error('Melhor Envio API Error:', error.response.status, error.response.data);
    } else {
      console.error('Melhor Envio Network Error:', error.message);
    }
    throw error;
  }
}

module.exports = { calculateShipping };
