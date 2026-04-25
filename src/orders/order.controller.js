import { getOrders, getOrderById } from './order.service.js';

function sendError(res, err) {
  const statusCode = err?.statusCode || 500;
  const message = err?.message || 'Internal Server Error';
  return res.status(statusCode).json({ error: message });
}

export async function listOrders(req, res) {
  try {
    const orders = await getOrders(req.query);
    res.json(orders);
  } catch (err) {
    console.error(err);
    sendError(res, err);
  }
}

export async function getOrder(req, res) {
  try {
    const id = parseInt(req.params.id);
    const order = await getOrderById(id);
    if (!order) return res.status(404).json({ error: 'Order not found' });
    res.json(order);
  } catch (err) {
    console.error(err);
    sendError(res, err);
  }
}