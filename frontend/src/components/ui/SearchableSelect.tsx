import { useMemo, useState } from "react";
import { ChevronDown, Search, Check } from "lucide-react";

type Option = {
  value: string;
  label: string;
  subLabel?: string;
};

export function SearchableSelect({
  value,
  onChange,
  options,
  placeholder = "Select option",
}: {
  value: string;
  onChange: (value: string) => void;
  options: Option[];
  placeholder?: string;
}) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");

  const selected = options.find((o) => o.value === value);

  const filtered = useMemo(() => {
    const query = q.toLowerCase().trim();

    if (!query) return options;

    return options.filter(
      (o) =>
        o.label.toLowerCase().includes(query) ||
        o.subLabel?.toLowerCase().includes(query)
    );
  }, [q, options]);

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => {
          setOpen((p) => !p);
          setQ("");
        }}
        className="flex h-11 w-full items-center justify-between rounded-xl border border-slate-200 bg-white px-3 text-left text-sm shadow-sm outline-none transition focus:border-amber-400 focus:ring-2 focus:ring-amber-400/20"
      >
        <span className={selected ? "text-slate-900" : "text-slate-400"}>
          {selected ? selected.label : placeholder}
        </span>
        <ChevronDown className="h-4 w-4 text-slate-400" />
      </button>

      {open && (
        <div className="absolute z-50 mt-2 w-full overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
          <div className="flex items-center gap-2 border-b px-3 py-2">
            <Search className="h-4 w-4 text-slate-400" />
            <input
              autoFocus
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search..."
              className="h-9 w-full bg-transparent text-sm outline-none placeholder:text-slate-400"
            />
          </div>

          <div className="max-h-64 overflow-y-auto p-1">
            {filtered.length === 0 ? (
              <div className="px-3 py-3 text-sm text-slate-500">
                No result found
              </div>
            ) : (
              filtered.map((o) => {
                const active = o.value === value;

                return (
                  <button
                    key={o.value}
                    type="button"
                    onClick={() => {
                      onChange(o.value);
                      setOpen(false);
                      setQ("");
                    }}
                    className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-sm transition ${
                      active
                        ? "bg-amber-400 text-slate-950"
                        : "text-slate-700 hover:bg-amber-50"
                    }`}
                  >
                    <span>
                      <span className="font-medium">{o.label}</span>
                      {o.subLabel && (
                        <span className="block text-xs opacity-70">
                          {o.subLabel}
                        </span>
                      )}
                    </span>

                    {active && <Check className="h-4 w-4" />}
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}