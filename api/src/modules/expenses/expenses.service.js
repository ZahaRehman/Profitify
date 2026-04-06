import * as expensesRepo from './expenses.repository.js';
import orderCostRepo from '../../db/repositories/order-cost.repository.js';
import ApiError from '../../errors/api-error.js';

const ALLOWED_EXPENSE_CATEGORIES = new Set([
  'ad_spend_facebook',
  'ad_spend_google',
  'ad_spend_tiktok',
  'ad_spend_other',
  'software',
  'va_staff',
  'rent',
  'other'
]);

function assertCategory(category) {
  const c = category != null ? String(category).trim() : '';
  if (!c) throw new ApiError(400, 'Category is required');
  if (!ALLOWED_EXPENSE_CATEGORIES.has(c)) throw new ApiError(400, 'Invalid category');
  return c;
}

function parseAmount(amount) {
  if (amount === '' || amount === null || amount === undefined) return null;
  const n = Number.parseFloat(String(amount));
  if (Number.isNaN(n)) throw new ApiError(400, 'Invalid amount');
  if (n < 0) throw new ApiError(400, 'Amount cannot be negative');
  return n;
}

/**
 * GET expenses for a month.
 */
export async function getExpenses(storeId, month) {
  return expensesRepo.getByMonth(storeId, month);
}

/**
 * POST create expense.
 */
export async function createExpense(storeId, body) {
  const category = assertCategory(body?.category);
  const amt = parseAmount(body?.amount);
  if (amt === null) throw new ApiError(400, 'Amount is required');
  return expensesRepo.create(storeId, { ...body, category, amount: amt });
}

/**
 * PUT update expense.
 */
export async function updateExpense(expenseId, storeId, body) {
  const payload = { ...body };
  if (payload.category !== undefined) payload.category = assertCategory(payload.category);
  if (payload.amount !== undefined) {
    const amt = parseAmount(payload.amount);
    if (amt === null) throw new ApiError(400, 'Invalid amount');
    payload.amount = amt;
  }
  return expensesRepo.update(expenseId, storeId, payload);
}

/**
 * DELETE expense.
 */
export async function deleteExpense(expenseId, storeId) {
  return expensesRepo.remove(expenseId, storeId);
}

/**
 * GET P&L for a month: product profit (from order_costs) - total expenses = net business profit.
 */
export async function getPnl(storeId, monthRef) {
  const month = expensesRepo.monthStart(monthRef);
  if (!month) return null;
  const start = month;
  const [y, m] = month.split('-').map(Number);
  const lastDay = new Date(y, m, 0);
  const end = lastDay.toISOString().slice(0, 10);
  const summary = await orderCostRepo.getSummary(storeId, start, end);
  const expensesAll = await expensesRepo.getByMonth(storeId, month);
  const expenses = expensesAll.filter((e) => parseFloat(e.amount || 0) > 0);
  const totalExpenses = expenses.reduce((s, e) => s + parseFloat(e.amount || 0), 0);
  const productProfit = summary.productProfit ?? 0;
  const netBusinessProfit = productProfit - totalExpenses;
  const netMarginPct = summary.revenue > 0 ? (netBusinessProfit / summary.revenue) * 100 : null;
  let previousMonthProductProfit = null;
  if (m > 1) {
    const prevMonth = `${y}-${String(m - 1).padStart(2, '0')}-01`;
    const prevEnd = new Date(y, m - 1, 0).toISOString().slice(0, 10);
    const prevSummary = await orderCostRepo.getSummary(storeId, prevMonth, prevEnd);
    previousMonthProductProfit = prevSummary.productProfit ?? 0;
  }
  const monthOverMonthPct =
    previousMonthProductProfit != null && previousMonthProductProfit !== 0
      ? ((productProfit - previousMonthProductProfit) / Math.abs(previousMonthProductProfit)) * 100
      : null;
  return {
    month,
    productProfit: summary.productProfit ?? 0,
    revenue: summary.revenue,
    totalCosts: summary.totalCosts,
    costBreakdown: summary.costBreakdown,
    expenses,
    totalExpenses,
    netBusinessProfit,
    netMarginPct,
    monthOverMonthPct
  };
}
