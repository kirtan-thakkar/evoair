import * as paymentService from '../services/paymentService.js';
import { createPaymentOrderSchema } from '../validators/paymentValidators.js';
import { ValidationError } from '../utils/errors.js';

const validate = (schema, data) => {
  const result = schema.safeParse(data);
  if (!result.success) {
    const issues = result.error.issues ?? result.error.errors ?? [];
    const formatted = issues.map((e) => ({
      field: e.path.join('.'),
      message: e.message,
    }));
    throw new ValidationError('Validation failed', formatted);
  }
  return result.data;
};

const asyncHandler = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);

export const initiatePayuPayment = asyncHandler(async (req, res) => {
  const { orderId } = validate(createPaymentOrderSchema, req.body);
  const result = await paymentService.initiatePayuPayment(req.user.id, orderId);

  res.status(200).json({
    status: 'success',
    data: result,
  });
});

export const handlePayuCallback = asyncHandler(async (req, res) => {
  const payload = req.method === 'GET' ? req.query || {} : req.body || {};
  const result = await paymentService.handlePayuCallback(payload);

  if (result.redirectUrl) {
    return res.redirect(302, result.redirectUrl);
  }

  res.status(200).json({
    status: 'success',
    data: result,
  });
});

export const handlePayuWebhook = asyncHandler(async (req, res) => {
  const payload = req.body || {};
  const result = await paymentService.processPayuWebhook(payload);

  res.status(200).json({
    status: 'success',
    data: result,
  });
});
