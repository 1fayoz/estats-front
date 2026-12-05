"use client";

import * as React from "react";
import { Loader2, Save } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ApiError, saveRequisites } from "@/lib/api";
import type { Requisites } from "@/features/documents/types";

const FIELDS: { key: keyof Requisites; label: string; placeholder?: string; digits?: number; wide?: boolean }[] = [
  { key: "name", label: "Nomi yoki F.I.Sh.", placeholder: "YaTT Turaqulov Fayoz", wide: true },
  { key: "tin", label: "STIR (9) yoki JShShIR (14)", digits: 14 },
  { key: "director", label: "Rahbar (imzolovchi)" },
  { key: "address", label: "Manzil", wide: true },
  { key: "phone", label: "Telefon" },
  { key: "bankName", label: "Bank" },
  { key: "bankAccount", label: "Hisob raqami", digits: 20 },
  { key: "mfo", label: "MFO", digits: 5 },
  { key: "contractNo", label: "Uzum oferta / shartnoma raqami" },
];

/**
 * Sotuvchi rekvizitlari — har tayyorlangan hujjatning «Kimdan» qismi.
 * Bir marta to'ldiriladi; bo'sh maydon hujjatda «________» bo'lib chiqadi.
 */
export function RequisitesForm({
  value,
  canEdit,
  onSaved,
}: {
  value: Requisites;
  canEdit: boolean;
  onSaved: (r: Requisites) => void;
}) {
  const [form, setForm] = React.useState<Requisites>(value);
  const [saving, setSaving] = React.useState(false);
  React.useEffect(() => setForm(value), [value]);

  const set = (key: keyof Requisites, v: string) => setForm((f) => ({ ...f, [key]: v }));
  const tinOk = form.tin === "" || /^(\d{9}|\d{14})$/.test(form.tin);

  const save = async () => {
    setSaving(true);
    try {
      const saved = await saveRequisites({ ...form, contractDate: form.contractDate || null });
      onSaved(saved);
      toast.success("Rekvizitlar saqlandi");
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : "Saqlab bo'lmadi");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form
      className="space-y-4 rounded-xl border p-4"
      onSubmit={(e) => { e.preventDefault(); void save(); }}
    >
      <div>
        <h3 className="font-medium">Sizning rekvizitlaringiz</h3>
        <p className="text-sm text-muted-foreground">
          Har hujjatning «Kimdan» qismiga shu ma&apos;lumot qo&apos;yiladi. Hujjatni yaratgandan keyin rekvizitni
          o&apos;zgartirsangiz, tayyor hujjatlar eski holicha qoladi.
        </p>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1">
          <Label>Shakli</Label>
          <Select value={form.legalForm} onValueChange={(v) => set("legalForm", v)} disabled={!canEdit}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="yatt">YaTT</SelectItem>
              <SelectItem value="mchj">MChJ</SelectItem>
              <SelectItem value="self">O&apos;zini o&apos;zi band qilgan</SelectItem>
            </SelectContent>
          </Select>
        </div>
        {FIELDS.map((f) => (
          <div key={f.key} className={f.wide ? "space-y-1 sm:col-span-2" : "space-y-1"}>
            <Label htmlFor={`req-${f.key}`}>{f.label}</Label>
            <Input
              id={`req-${f.key}`}
              value={String(form[f.key] ?? "")}
              placeholder={f.placeholder}
              disabled={!canEdit}
              inputMode={f.digits ? "numeric" : undefined}
              maxLength={f.digits}
              aria-invalid={f.key === "tin" ? !tinOk : undefined}
              onChange={(e) => set(f.key, f.digits ? e.target.value.replace(/\D/g, "") : e.target.value)}
            />
            {f.key === "tin" && !tinOk && <p className="text-xs text-[color:var(--bad)]">9 yoki 14 ta raqam bo&apos;lishi kerak.</p>}
          </div>
        ))}
        <div className="space-y-1">
          <Label htmlFor="req-contractDate">Oferta sanasi</Label>
          <Input id="req-contractDate" type="date" value={form.contractDate ?? ""} disabled={!canEdit}
            onChange={(e) => set("contractDate", e.target.value)} />
        </div>
      </div>
      {canEdit && (
        <Button type="submit" disabled={saving || !tinOk}>
          {saving ? <Loader2 className="animate-spin" /> : <Save />}Saqlash
        </Button>
      )}
    </form>
  );
}
