import * as expensesService from './expenses.service.js';
import asyncHandler from '../../utils/async-handler.js';
import ApiError from '../../errors/api-error.js';

/**
 * GET /api/shopify/:shopId/expenses?month=YYYY-MM
 */
export const getExpenses = asyncHandler(async (req, res) => {
  const storeId = req.shop?.id || req.params.shopId;
  const { month } = req.query;
  const data = await expensesService.getExpenses(storeId, month);
  res.json({ success: true, data });
});

/**
 * POST /api/shopify/:shopId/expenses
 * Body: { month, category, label?, amount, currency? }
 */
export const createExpense = asyncHandler(async (req, res) => {
  const storeId = req.shop?.id || req.params.shopId;
  const data = await expensesService.createExpense(storeId, req.body);
  res.status(201).json({ success: true, data });
});

/**
 * PUT /api/shopify/:shopId/expenses/:id
 */
export const updateExpense = asyncHandler(async (req, res) => {
  const storeId = req.shop?.id || req.params.shopId;
  const { id } = req.params;
  const data = await expensesService.updateExpense(id, storeId, req.body);
  if (!data) throw new ApiError(404, 'Expense not found');
  res.json({ success: true, data });
});

/**
 * DELETE /api/shopify/:shopId/expenses/:id
 */
export const deleteExpense = asyncHandler(async (req, res) => {
  const storeId = req.shop?.id || req.params.shopId;
  const { id } = req.params;
  const deleted = await expensesService.deleteExpense(id, storeId);
  if (!deleted) throw new ApiError(404, 'Expense not found');
  res.status(204).send();
});

/**
 * GET /api/shopify/:shopId/pnl/:month (e.g. 2026-02)
 */
export const getPnl = asyncHandler(async (req, res) => {
  const storeId = req.shop?.id || req.params.shopId;
  const { month } = req.params;
  const data = await expensesService.getPnl(storeId, month);
  if (!data) throw new ApiError(400, 'Invalid month');
  res.json({ success: true, data });
});
