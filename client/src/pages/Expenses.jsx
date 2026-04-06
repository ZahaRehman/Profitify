import { useState, useEffect, useMemo, useCallback } from "react";
import { Link } from "react-router-dom";
import shopifyService from "../services/shopify";
import { useToast } from "../hooks/useToast";
import { Button } from "../components/ui/Button";
import { Input } from "../components/ui/Input";
import { Skeleton } from "../components/ui/Skeleton";
import MonthYearSelect from "../components/MonthYearSelect";
import { EXPENSE_CATEGORY_OPTIONS, expenseCategoryLabel } from "../constants/expenseCategories";

const formatCurrency = (amount) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(amount ?? 0);

function previousMonthYm(ym) {
  const [y, m] = ym.split("-").map(Number);
  const d = new Date(y, m - 2, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

function emptyDraft() {
  return { category: "", label: "", amount: "" };
}

function CategorySelect({ value, onChange, className }) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className={className ?? "h-10 w-full min-w-[140px] rounded-md border border-input bg-background px-3 text-sm"}
    >
      <option value="">Category</option>
      {EXPENSE_CATEGORY_OPTIONS.map((c) => (
        <option key={c.value} value={c.value}>
          {c.label}
        </option>
      ))}
    </select>
  );
}

export default function Expenses() {
  const { success, error: showError } = useToast();
  const [shops, setShops] = useState([]);
  const [selectedShop, setSelectedShop] = useState(null);
  const [month, setMonth] = useState(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
  });
  const [expenses, setExpenses] = useState([]);
  const [loadingShops, setLoadingShops] = useState(false);
  const [loading, setLoading] = useState(false);
  const [copying, setCopying] = useState(false);

  const [newDraft, setNewDraft] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [editDraft, setEditDraft] = useState(emptyDraft());

  const totalExpenses = useMemo(
    () => expenses.reduce((s, e) => s + (parseFloat(e.amount) > 0 ? parseFloat(e.amount) : 0), 0),
    [expenses]
  );

  const fetchExpenses = useCallback(() => {
    if (!selectedShop) return Promise.resolve();
    return shopifyService.getExpenses(selectedShop.id, { month }).then((res) => {
      setExpenses(res.data.data || []);
    });
  }, [selectedShop?.id, month]);

  useEffect(() => {
    let cancelled = false;
    setLoadingShops(true);
    shopifyService
      .getShops()
      .then((res) => {
        if (!cancelled) {
          const list = res.data.data.shops || [];
          setShops(list);
          if (list.length > 0) setSelectedShop(list[0]);
        }
      })
      .finally(() => !cancelled && setLoadingShops(false));
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    setNewDraft(null);
    setEditingId(null);
    setEditDraft(emptyDraft());
  }, [month]);

  useEffect(() => {
    if (!selectedShop) return;
    let cancelled = false;
    setLoading(true);
    fetchExpenses()
      .catch((err) => !cancelled && showError(err.response?.data?.message || "Failed to load expenses"))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [selectedShop?.id, month, fetchExpenses, showError]);

  const startAdd = () => {
    setEditingId(null);
    setNewDraft(emptyDraft());
  };

  const cancelAdd = () => setNewDraft(null);

  const saveNew = () => {
    if (!selectedShop || !newDraft) return;
    if (!newDraft.category) {
      showError("Category is required");
      return;
    }
    const amt = parseFloat(newDraft.amount);
    if (!Number.isFinite(amt) || amt <= 0) {
      showError("Amount must be a positive number");
      return;
    }
    shopifyService
      .createExpense(selectedShop.id, {
        month: `${month}-01`,
        category: newDraft.category,
        label: newDraft.label?.trim() || undefined,
        amount: amt
      })
      .then((res) => {
        setExpenses((prev) => [...prev, res.data.data]);
        setNewDraft(null);
        success("Expense added");
      })
      .catch((err) => showError(err.response?.data?.message || "Failed to add expense"));
  };

  const startEdit = (e) => {
    setNewDraft(null);
    setEditingId(e.id);
    const a = parseFloat(e.amount);
    setEditDraft({
      category: e.category || "",
      label: e.label ?? "",
      amount: Number.isFinite(a) && a !== 0 ? String(a) : ""
    });
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditDraft(emptyDraft());
  };

  const saveEdit = () => {
    if (!selectedShop || !editingId) return;
    if (!editDraft.category) {
      showError("Category is required");
      return;
    }
    const amt = parseFloat(editDraft.amount);
    if (!Number.isFinite(amt) || amt <= 0) {
      showError("Amount must be a positive number");
      return;
    }
    shopifyService
      .updateExpense(selectedShop.id, editingId, {
        category: editDraft.category,
        label: editDraft.label?.trim() || null,
        amount: amt
      })
      .then((res) => {
        setExpenses((prev) => prev.map((x) => (x.id === editingId ? res.data.data : x)));
        cancelEdit();
        success("Expense updated");
      })
      .catch((err) => showError(err.response?.data?.message || "Failed to update"));
  };

  const handleDelete = (id) => {
    if (!selectedShop) return;
    shopifyService
      .deleteExpense(selectedShop.id, id)
      .then(() => {
        setExpenses((prev) => prev.filter((e) => e.id !== id));
        if (editingId === id) cancelEdit();
        success("Expense deleted");
      })
      .catch((err) => showError(err.response?.data?.message || "Failed to delete"));
  };

  const copyFromLastMonth = async () => {
    if (!selectedShop) return;
    const prev = previousMonthYm(month);
    setCopying(true);
    try {
      const res = await shopifyService.getExpenses(selectedShop.id, { month: prev });
      const rows = res.data.data || [];
      if (rows.length === 0) {
        showError("No expenses in the previous month to copy");
        return;
      }
      await Promise.all(
        rows.map((row) =>
          shopifyService.createExpense(selectedShop.id, {
            month: `${month}-01`,
            category: row.category,
            label: row.label || undefined,
            amount: 0
          })
        )
      );
      await fetchExpenses();
      success(`Copied ${rows.length} line(s) from last month (enter amounts to include them in totals)`);
    } catch (err) {
      showError(err.response?.data?.message || "Copy failed");
    } finally {
      setCopying(false);
    }
  };

  const baseCell = "px-4 py-3 align-middle";

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Expenses</h1>
        <p className="text-muted-foreground text-sm mt-1">
          Ad spend, software, staffing, and other monthly business costs
        </p>
      </div>

      {loadingShops && <Skeleton className="h-10 w-48" />}
      {!loadingShops && shops.length > 0 && (
        <>
          <div className="flex flex-wrap items-center gap-3">
            <MonthYearSelect value={month} onChange={setMonth} />
            <Button onClick={startAdd}>Add expense</Button>
            <Button type="button" variant="outline" onClick={copyFromLastMonth} disabled={copying}>
              {copying ? "Copying…" : "Copy from last month"}
            </Button>
            <Button variant="outline" asChild>
              <Link to="/monthly">View P&L →</Link>
            </Button>
          </div>

          <div className="rounded-xl border border-border bg-card shadow-card overflow-hidden">
            {loading ? (
              <div className="p-8">
                <Skeleton className="h-32 w-full" />
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-border bg-muted/30">
                      <th className={`${baseCell} text-left text-xs font-semibold uppercase`}>Category</th>
                      <th className={`${baseCell} text-left text-xs font-semibold uppercase`}>Label</th>
                      <th className={`${baseCell} text-left text-xs font-semibold uppercase`}>Amount</th>
                      <th className={`${baseCell} text-left text-xs font-semibold uppercase`}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {newDraft && (
                      <tr className="border-b border-border bg-muted/20">
                        <td className={baseCell}>
                          <CategorySelect value={newDraft.category} onChange={(v) => setNewDraft((d) => ({ ...d, category: v }))} />
                        </td>
                        <td className={baseCell}>
                          <Input
                            placeholder="Optional label"
                            value={newDraft.label}
                            onChange={(e) => setNewDraft((d) => ({ ...d, label: e.target.value }))}
                            className="min-w-[160px]"
                          />
                        </td>
                        <td className={baseCell}>
                          <Input
                            type="number"
                            step="0.01"
                            min="0.01"
                            placeholder="0.00"
                            value={newDraft.amount}
                            onChange={(e) => setNewDraft((d) => ({ ...d, amount: e.target.value }))}
                            className="w-28"
                          />
                        </td>
                        <td className={baseCell}>
                          <div className="flex flex-wrap gap-2">
                            <Button size="sm" onClick={saveNew}>
                              Save
                            </Button>
                            <Button size="sm" variant="ghost" onClick={cancelAdd}>
                              Cancel
                            </Button>
                          </div>
                        </td>
                      </tr>
                    )}
                    {expenses.map((e) =>
                      editingId === e.id ? (
                        <tr key={e.id} className="border-b border-border bg-muted/20">
                          <td className={baseCell}>
                            <CategorySelect
                              value={editDraft.category}
                              onChange={(v) => setEditDraft((d) => ({ ...d, category: v }))}
                            />
                          </td>
                          <td className={baseCell}>
                            <Input
                              placeholder="Optional label"
                              value={editDraft.label}
                              onChange={(ev) => setEditDraft((d) => ({ ...d, label: ev.target.value }))}
                              className="min-w-[160px]"
                            />
                          </td>
                          <td className={baseCell}>
                            <Input
                              type="number"
                              step="0.01"
                              min="0.01"
                              placeholder="0.00"
                              value={editDraft.amount}
                              onChange={(ev) => setEditDraft((d) => ({ ...d, amount: ev.target.value }))}
                              className="w-28"
                            />
                          </td>
                          <td className={baseCell}>
                            <div className="flex flex-wrap gap-2">
                              <Button size="sm" onClick={saveEdit}>
                                Save
                              </Button>
                              <Button size="sm" variant="ghost" onClick={cancelEdit}>
                                Cancel
                              </Button>
                            </div>
                          </td>
                        </tr>
                      ) : (
                        <tr key={e.id} className="border-b border-border">
                          <td className={`${baseCell} text-sm`}>{expenseCategoryLabel(e.category)}</td>
                          <td className={`${baseCell} text-sm`}>{e.label || "—"}</td>
                          <td className={`${baseCell} text-sm`}>
                            {parseFloat(e.amount) > 0 ? formatCurrency(e.amount) : "—"}
                          </td>
                          <td className={baseCell}>
                            <div className="flex flex-wrap gap-1">
                              <Button variant="ghost" size="sm" onClick={() => startEdit(e)}>
                                Edit
                              </Button>
                              <Button variant="ghost" size="sm" onClick={() => handleDelete(e.id)}>
                                Delete
                              </Button>
                            </div>
                          </td>
                        </tr>
                      )
                    )}
                  </tbody>
                </table>
                {expenses.length === 0 && !newDraft && (
                  <p className="px-4 py-8 text-center text-sm text-muted-foreground">
                    No expenses for this month. Add one or copy from last month.
                  </p>
                )}
              </div>
            )}
            <div className="px-4 py-3 border-t border-border font-semibold">
              Total expenses: {formatCurrency(totalExpenses)}
            </div>
          </div>
        </>
      )}
      {!loadingShops && shops.length === 0 && (
        <div className="rounded-xl border border-border bg-card p-12 text-center">
          <p className="text-muted-foreground">Connect a store first.</p>
          <Button variant="outline" className="mt-4" asChild>
            <Link to="/dashboard">Dashboard</Link>
          </Button>
        </div>
      )}
    </div>
  );
}
