import { z } from 'zod';
import { uuidSchema } from './commonValidators.js';

export const createPaymentOrderSchema = z.object({
  orderId: uuidSchema,
});
