import * as orderService from '../services/orderService.js';
import { AppError } from '../utils/errors.js';
import { logger } from '../utils/logger.js';
import { uuidSchema } from '../validators/commonValidators.js';

export const listOrders = async (req, res, next) => {
  try {
    const { status, search, page, limit } = req.query;
    const parsedPage = parseInt(page, 10);
    const parsedLimit = parseInt(limit, 10);
    const safePage = Number.isFinite(parsedPage) ? Math.max(1, parsedPage) : 1;
    const safeLimit = Number.isFinite(parsedLimit) ? Math.min(100, Math.max(1, parsedLimit)) : 20;

    const result = await orderService.getAllOrdersForAdmin({
      status,
      search,
      page: safePage,
      limit: safeLimit,
    });

    res.status(200).json({
      status: 'success',
      data: result,
    });
  } catch (err) {
    next(err);
  }
};

export const getOrder = async (req, res, next) => {
  try {
    const parsedId = uuidSchema.safeParse(req.params.id);
    if (!parsedId.success) {
      throw new AppError('Invalid order ID format', 400);
    }

    const order = await orderService.getOrderByIdForAdmin(parsedId.data);

    res.status(200).json({
      status: 'success',
      data: { order },
    });
  } catch (err) {
    next(err);
  }
};

export const updateOrderStatus = async (req, res, next) => {
  try {
    const parsedId = uuidSchema.safeParse(req.params.id);
    if (!parsedId.success) {
      throw new AppError('Invalid order ID format', 400);
    }
    const id = parsedId.data;
    const { status } = req.body;

    if (!status) {
      throw new AppError('Order status is required in request body', 400);
    }

    const updated = await orderService.updateOrderStatusByAdmin(id, status);

    logger.info(
      { adminUserId: req.user.id, orderId: id, newStatus: status },
      '[ADMIN_ACTION] Order status updated by authenticated admin'
    );

    res.status(200).json({
      status: 'success',
      message: `Order status updated to ${status}`,
      data: { order: updated },
    });
  } catch (err) {
    next(err);
  }
};

export const getKpis = async (req, res, next) => {
  try {
    const kpis = await orderService.getAdminKpis();
    res.status(200).json({
      status: 'success',
      data: { kpis },
    });
  } catch (err) {
    next(err);
  }
};
