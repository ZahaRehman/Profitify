import MonthlyExpense from '../../db/models/monthly-expense-model.js';
import { Op } from 'sequelize';

/**
 * Get first day of month string (YYYY-MM-DD) for a given month ref (YYYY-MM or date).
 */
export function monthStart(monthRef) {
  if (!monthRef) return null;
  const s = String(monthRef).trim();
  if (/^\d{4}-\d{2}$/.test(s)) return `${s}-01`;
  const d = new Date(s);
  if (Number.isNaN(d.getTime())) return null;
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}-01`;
}

export async function getByMonth(storeId, monthRef) {
  const month = monthStart(monthRef);
  if (!month) return [];
  const rows = await MonthlyExpense.findAll({
    where: { store_id: storeId, month },
    order: [['created_at', 'ASC']],
    raw: true
  });
  return rows;
}

export async function getTotalByMonth(storeId, monthRef) {
  const month = monthStart(monthRef);
  if (!month) return 0;
  const result = await MonthlyExpense.findOne({
    where: { store_id: storeId, month },
    attributes: [[MonthlyExpense.sequelize.fn('SUM', MonthlyExpense.sequelize.col('amount')), 'total']],
    raw: true
  });
  return parseFloat(result?.total) || 0;
}

export async function create(storeId, { month, category, label, amount, currency = 'USD' }) {
  const monthVal = monthStart(month);
  if (!monthVal) throw new Error('Invalid month');
  const row = await MonthlyExpense.create({
    store_id: storeId,
    month: monthVal,
    category: String(category),
    label: label || null,
    amount: parseFloat(amount) || 0,
    currency
  });
  return row.toJSON();
}

export async function update(id, storeId, fields) {
  const row = await MonthlyExpense.findOne({ where: { id, store_id: storeId } });
  if (!row) return null;
  if (fields.month !== undefined) row.month = monthStart(fields.month) || row.month;
  if (fields.category !== undefined) row.category = fields.category;
  if (fields.label !== undefined) row.label = fields.label;
  if (fields.amount !== undefined) row.amount = parseFloat(fields.amount) || 0;
  if (fields.currency !== undefined) row.currency = fields.currency;
  await row.save();
  return row.toJSON();
}

export async function remove(id, storeId) {
  const deleted = await MonthlyExpense.destroy({
    where: { id, store_id: storeId }
  });
  return deleted > 0;
}
