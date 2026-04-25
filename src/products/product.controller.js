import { getProducts, getProductById } from './product.service.js';

function sendError(res, err) {
  const statusCode = err?.statusCode || 500;
  const message = err?.message || 'Internal Server Error';
  return res.status(statusCode).json({ error: message });
}

export async function listProducts(req, res) {
  try {
    const result = await getProducts(req.query);
    res.json(result);
  } catch (err) {
    console.error(err);
    sendError(res, err);
  }
}

export async function getProduct(req, res) {
  try {
    const id = parseInt(req.params.id);
    const product = await getProductById(id);
    if (!product) return res.status(404).json({ error: 'Product not found' });
    res.json(product);
  } catch (err) {
    console.error(err);
    sendError(res, err);
  }
}