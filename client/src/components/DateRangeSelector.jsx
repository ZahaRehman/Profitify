import { useMemo } from "react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "./ui/select";
import { Input } from "./ui/Input";
import { Label } from "./ui/label";

const PRESETS = [
  { value: "today", label: "Today" },
  { value: "7", label: "7 days" },
  { value: "30", label: "30 days" },
  { value: "90", label: "90 days" },
  { value: "this_month", label: "This month" },
  { value: "last_month", label: "Last month" },
  { value: "custom", label: "Custom range" },
];

function getRange(preset) {
  const now = new Date();
  const today = now.toISOString().slice(0, 10);
  let start = today;
  let end = today;
  if (preset === "today") {
    start = end = today;
  } else if (preset === "7" || preset === "30" || preset === "90") {
    const d = new Date(now);
    d.setDate(d.getDate() - parseInt(preset, 10));
    start = d.toISOString().slice(0, 10);
    end = today;
  } else if (preset === "this_month") {
    start = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-01`;
    end = today;
  } else if (preset === "last_month") {
    const y = now.getMonth() === 0 ? now.getFullYear() - 1 : now.getFullYear();
    const m = now.getMonth() === 0 ? 12 : now.getMonth();
    start = `${y}-${String(m).padStart(2, "0")}-01`;
    const lastDay = new Date(y, m, 0);
    end = lastDay.toISOString().slice(0, 10);
  }
  return { start, end, label: PRESETS.find((p) => p.value === preset)?.label || preset };
}

export function useDateRange(defaultPreset = "30") {
  return useMemo(() => {
    return getRange(defaultPreset);
  }, [defaultPreset]);
}

export function DateRangeSelector({
  value = "30",
  onChange,
  className,
  customStart,
  customEnd,
}) {
  const handleChange = (v) => {
    if (v === "custom") {
      const r = getRange("30");
      onChange?.({ preset: "custom", start: customStart || r.start, end: customEnd || r.end });
    } else {
      const r = getRange(v);
      onChange?.({ preset: v, start: r.start, end: r.end });
    }
  };

  const handleCustomStartChange = (e) => {
    const start = e.target.value;
    if (start) onChange?.({ preset: "custom", start, end: customEnd || start });
  };

  const handleCustomEndChange = (e) => {
    const end = e.target.value;
    if (end) onChange?.({ preset: "custom", start: customStart || end, end });
  };

  return (
    <div className={className}>
      <div className="flex flex-wrap items-end gap-3">
        <Select value={value} onValueChange={handleChange}>
          <SelectTrigger className="w-[160px]">
            <SelectValue placeholder="Date range" />
          </SelectTrigger>
          <SelectContent>
            {PRESETS.map((p) => (
              <SelectItem key={p.value} value={p.value}>
                {p.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {value === "custom" && (
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex flex-col gap-1">
              <Label className="text-xs text-muted-foreground">From</Label>
              <Input
                type="date"
                value={customStart ?? ""}
                onChange={handleCustomStartChange}
                className="h-9 w-[140px]"
              />
            </div>
            <div className="flex flex-col gap-1">
              <Label className="text-xs text-muted-foreground">To</Label>
              <Input
                type="date"
                value={customEnd ?? ""}
                onChange={handleCustomEndChange}
                className="h-9 w-[140px]"
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export { getRange };
