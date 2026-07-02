import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import { showError } from "@/lib/api";

export type FieldType =
  | "text"
  | "password"
  | "email"
  | "number"
  | "date"
  | "textarea"
  | "select";

export interface Field {
  name: string;
  label: string;
  type?: FieldType;
  required?: boolean;
  placeholder?: string;
  options?: { value: string; label: string }[];
  defaultValue?: string | number;
  helper?: string;
  min?: number;
  max?: number;
  step?: number;
}

export function ResourceForm({
  fields,
  onSubmit,
  submitLabel = "Save",
  successMessage = "Saved successfully",
  resetOnSuccess = true,
}: {
  fields: Field[];
  onSubmit: (values: Record<string, string | number>) => Promise<unknown>;
  submitLabel?: string;
  successMessage?: string;
  resetOnSuccess?: boolean;
}) {
  const initial: Record<string, string> = {};
  fields.forEach((f) => (initial[f.name] = f.defaultValue?.toString() ?? ""));
  const [values, setValues] = useState<Record<string, string>>(initial);
  const [loading, setLoading] = useState(false);

  const set = (n: string, v: string) => setValues((p) => ({ ...p, [n]: v }));

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    for (const f of fields) {
      if (f.required && !values[f.name]) {
        toast.error(`${f.label} is required`);
        return;
      }
      if (f.type === "email" && values[f.name] && !/.+@.+\..+/.test(values[f.name])) {
        toast.error(`${f.label} must be a valid email`);
        return;
      }
    }
    setLoading(true);
    try {
      const out: Record<string, string | number> = {};
      for (const f of fields) {
        const raw = values[f.name];
        if (raw === "" || raw === undefined) continue;
        out[f.name] = f.type === "number" ? Number(raw) : raw;
      }
      await onSubmit(out);
      toast.success(successMessage);
      if (resetOnSuccess) setValues(initial);
    } catch (err) {
      showError(err);
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="grid gap-4 md:grid-cols-2">
      {fields.map((f) => (
        <div key={f.name} className={f.type === "textarea" ? "md:col-span-2" : ""}>
          <Label htmlFor={f.name} className="mb-1.5 block">
            {f.label} {f.required && <span className="text-destructive">*</span>}
          </Label>
          {f.type === "textarea" ? (
            <Textarea
              id={f.name}
              value={values[f.name]}
              onChange={(e) => set(f.name, e.target.value)}
              placeholder={f.placeholder}
            />
          ) : f.type === "select" ? (
            <Select value={values[f.name]} onValueChange={(v) => set(f.name, v)}>
              <SelectTrigger id={f.name}>
                <SelectValue placeholder={f.placeholder ?? "Select"} />
              </SelectTrigger>
              <SelectContent>
                {f.options?.map((o) => (
                  <SelectItem key={o.value} value={o.value}>
                    {o.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          ) : (
            <Input
              id={f.name}
              type={f.type ?? "text"}
              value={values[f.name]}
              onChange={(e) => set(f.name, e.target.value)}
              placeholder={f.placeholder}
              min={f.min}
              max={f.max}
              step={f.step}
            />
          )}
          {f.helper && <p className="text-xs text-muted-foreground mt-1">{f.helper}</p>}
        </div>
      ))}
      <div className="md:col-span-2">
        <Button type="submit" disabled={loading} className="w-full md:w-auto">
          {loading ? "Saving..." : submitLabel}
        </Button>
      </div>
    </form>
  );
}
