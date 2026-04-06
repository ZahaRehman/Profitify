/** Rolling list of calendar months for P&L and Expenses (same behavior everywhere). */
export function getMonthYearOptions(count = 12) {
  return Array.from({ length: count }, (_, i) => {
    const d = new Date();
    d.setMonth(d.getMonth() - i);
    return {
      value: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`,
      label: d.toLocaleString("default", { month: "long", year: "numeric" })
    };
  });
}

export default function MonthYearSelect({ value, onChange, className, id }) {
  const months = getMonthYearOptions(12);
  return (
    <select
      id={id}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className={className ?? "h-10 rounded-md border border-input bg-background px-3 text-sm"}
    >
      {months.map((m) => (
        <option key={m.value} value={m.value}>
          {m.label}
        </option>
      ))}
    </select>
  );
}
