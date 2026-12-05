"use client";

import * as React from "react";
import { Loader2, Plus, Printer, Save, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { ApiError, createSellerDoc, fetchDocProducts, fetchReconPrefill, updateSellerDoc } from "@/lib/api";
import { lineAmount, money, printDocument } from "@/features/documents/print";
import {
  KIND_HINTS,
  KIND_LABELS,
  type DocLine,
  type ProductPick,
  type ReconRow,
  type SellerDoc,
  type SellerDocInput,
  type SellerDocKind,
} from "@/features/documents/types";

const TITLES: Record<SellerDocKind, string> = {
  compensation: "Yo'qolgan (shikastlangan) tovar uchun kompensatsiya to'lash to'g'risida talabnoma",
  reconciliation: "O'zaro hisob-kitoblarni solishtirish dalolatnomasi",
  free: "Xat",
};

const todayIso = () => new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Tashkent" });
const lastMonth = () => {
  const [y, m] = todayIso().split("-").map(Number);
  const d = new Date(Date.UTC(y, m - 2, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
};

function blank(kind: SellerDocKind): SellerDocInput {
  return { kind, docDate: todayIso(), title: TITLES[kind], text: "", lines: [], period: kind === "reconciliation" ? lastMonth() : null, rows: [], status: "draft" };
}

/** Yangi hujjat yoki qoralamani tahrirlash oynasi. `doc` berilsa — tahrir. */
export function DocumentEditor({
  open,
  kind,
  doc,
  canReconcile,
  onClose,
  onSaved,
}: {
  open: boolean;
  kind: SellerDocKind;
  doc: SellerDoc | null;
  canReconcile: boolean;
  onClose: () => void;
  onSaved: (doc: SellerDoc) => void;
}) {
  const [form, setForm] = React.useState<SellerDocInput>(() => blank(kind));
  const [products, setProducts] = React.useState<ProductPick[] | null>(null);
  const [pick, setPick] = React.useState("");
  const [busy, setBusy] = React.useState<"" | "save" | "print" | "prefill">("");
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (!open) return;
    setError(null);
    setForm(doc ? {
      kind: doc.kind, docDate: doc.docDate, title: doc.title, text: doc.text, lines: doc.lines,
      period: doc.period, rows: doc.rows, status: doc.status,
    } : blank(kind));
  }, [open, doc, kind]);

  React.useEffect(() => {
    if (open && form.kind === "compensation" && products === null) {
      fetchDocProducts().then(setProducts).catch(() => setProducts([]));
    }
  }, [open, form.kind, products]);

  const loadRecon = React.useCallback(async (month: string) => {
    setBusy("prefill");
    setError(null);
    try {
      const r = await fetchReconPrefill(month);
      setForm((f) => ({ ...f, period: month, rows: r.rows.map((row) => ({ ...row, uzum: null })) }));
      if (!r.feesAvailable) setError("Uzum xizmat va jarima summalari olinmadi (token yoki ruxsat yo'q) — o'sha qatorni qo'lda tekshiring.");
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Oy summalarini olib bo'lmadi.");
    } finally {
      setBusy("");
    }
  }, []);

  // Yangi solishtirish ochilganda o'tgan oy summalari darhol keladi.
  React.useEffect(() => {
    if (open && !doc && form.kind === "reconciliation" && form.rows.length === 0 && form.period && canReconcile) {
      void loadRecon(form.period);
    }
    // faqat ochilganda bir marta
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, doc, form.kind, canReconcile]);

  const setLine = (i: number, patch: Partial<DocLine>) =>
    setForm((f) => ({ ...f, lines: f.lines.map((l, j) => (j === i ? { ...l, ...patch } : l)) }));
  const setRow = (i: number, patch: Partial<ReconRow>) =>
    setForm((f) => ({ ...f, rows: f.rows.map((r, j) => (j === i ? { ...r, ...patch } : r)) }));

  const addPicked = (id: string) => {
    const p = products?.find((x) => String(x.warehouseProductId) === id);
    if (!p) return;
    setForm((f) => ({
      ...f,
      lines: [...f.lines, { title: p.title, sku: p.sku, unit: "dona", quantity: 1, price: Number(p.price) || Number(p.cost), warehouseProductId: p.warehouseProductId }],
    }));
    setPick("");
  };

  const total = form.lines.reduce((s, l) => s + (Number(l.quantity) > 0 ? lineAmount(l) : 0), 0);
  const linesOk = form.lines.every((l) => l.title.trim() && Number(l.quantity) > 0 && Number(l.price) >= 0);
  const valid =
    form.kind === "compensation" ? form.lines.length > 0 && linesOk
      : form.kind === "reconciliation" ? Boolean(form.period) && form.rows.length > 0
        : form.text.trim().length > 0;

  const submit = async (print: boolean) => {
    setBusy(print ? "print" : "save");
    setError(null);
    // Oyna BOSISH paytida ochiladi — so'rovdan keyin ochilsa brauzer bloklaydi.
    const win = print ? window.open("", "_blank") : null;
    const payload: SellerDocInput = {
      ...form,
      status: print ? "ready" : form.status === "sent" ? "sent" : form.status,
      lines: form.lines.map((l) => ({ ...l, quantity: Number(l.quantity), price: Number(l.price) })),
      rows: form.rows.map((r) => ({ ...r, uzum: r.uzum === "" || r.uzum === null || r.uzum === undefined ? null : Number(r.uzum) })),
    };
    try {
      const saved = doc ? await updateSellerDoc(doc.id, payload) : await createSellerDoc(payload);
      onSaved(saved);
      if (print && !printDocument(saved, win)) toast.error("Brauzer yangi oynani blokladi — ruxsat bering va «Chop etish»ni qayta bosing.");
      else toast.success(doc ? "Hujjat saqlandi" : `Hujjat №${saved.number} yaratildi`);
    } catch (e) {
      win?.close();
      setError(e instanceof ApiError ? e.message : "Saqlab bo'lmadi.");
    } finally {
      setBusy("");
    }
  };

  return (
    <Dialog open={open} onOpenChange={(v) => { if (!v) onClose(); }}>
      <DialogContent className="max-h-[92vh] w-[calc(100%_-_2rem)] max-w-3xl overflow-y-auto rounded-2xl">
        <DialogHeader>
          <DialogTitle>{doc ? `${KIND_LABELS[form.kind]} №${doc.number}` : `Yangi: ${KIND_LABELS[form.kind]}`}</DialogTitle>
          <DialogDescription>{KIND_HINTS[form.kind]}</DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-[160px_1fr]">
            <div className="space-y-1">
              <Label htmlFor="doc-date">Sana</Label>
              <Input id="doc-date" type="date" value={form.docDate} onChange={(e) => setForm({ ...form, docDate: e.target.value })} />
            </div>
            <div className="space-y-1">
              <Label htmlFor="doc-title">Sarlavha</Label>
              <Input id="doc-title" value={form.title} maxLength={255} onChange={(e) => setForm({ ...form, title: e.target.value })} />
            </div>
          </div>

          {form.kind === "compensation" && (
            <div className="space-y-2">
              <Label>Tovarlar</Label>
              <div className="flex flex-wrap gap-2">
                <Select value={pick} onValueChange={addPicked}>
                  <SelectTrigger className="min-w-0 flex-1"><SelectValue placeholder={products === null ? "Tovarlar yuklanmoqda…" : "Ombordan tovar qo'shish"} /></SelectTrigger>
                  <SelectContent>
                    {(products ?? []).map((p) => (
                      <SelectItem key={p.warehouseProductId} value={String(p.warehouseProductId)}>
                        {p.title}{Number(p.price) ? ` — ${money(p.price)} so'm` : ""}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Button type="button" variant="outline" onClick={() => setForm((f) => ({ ...f, lines: [...f.lines, { title: "", sku: "", unit: "dona", quantity: 1, price: 0 }] }))}>
                  <Plus />Qo&apos;lda qator
                </Button>
              </div>
              {form.lines.length > 0 && (
                <div className="overflow-x-auto rounded-xl border">
                  <table className="w-full min-w-[560px] text-sm">
                    <thead className="bg-muted/50 text-left text-xs text-muted-foreground">
                      <tr><th className="p-2">Tovar</th><th className="w-20 p-2">Soni</th><th className="w-32 p-2">Narxi</th><th className="w-28 p-2 text-right">Summa</th><th className="w-10" /></tr>
                    </thead>
                    <tbody>
                      {form.lines.map((l, i) => (
                        <tr key={i} className="border-t">
                          <td className="p-1.5"><Input aria-label="Tovar nomi" value={l.title} onChange={(e) => setLine(i, { title: e.target.value })} /></td>
                          <td className="p-1.5"><Input aria-label="Soni" type="number" min={1} value={String(l.quantity)} onChange={(e) => setLine(i, { quantity: e.target.value })} /></td>
                          <td className="p-1.5"><Input aria-label="Narxi" type="number" min={0} value={String(l.price)} onChange={(e) => setLine(i, { price: e.target.value })} /></td>
                          <td className="p-1.5 text-right tabular-nums">{money(lineAmount(l))}</td>
                          <td className="p-1.5"><Button type="button" size="icon" variant="ghost" aria-label="Qatorni o'chirish" onClick={() => setForm((f) => ({ ...f, lines: f.lines.filter((_, j) => j !== i) }))}><Trash2 /></Button></td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot><tr className="border-t font-medium"><td className="p-2" colSpan={3}>Jami</td><td className="p-2 text-right tabular-nums">{money(total)}</td><td /></tr></tfoot>
                  </table>
                </div>
              )}
              <p className="text-xs text-muted-foreground">Narx sukut bo&apos;yicha — Uzumdagi sotish narxi. Uzum boshqa narx (masalan tannarx) bilan qoplasa, o&apos;zgartiring.</p>
            </div>
          )}

          {form.kind === "reconciliation" && (
            <div className="space-y-2">
              <div className="flex flex-wrap items-end gap-2">
                <div className="space-y-1">
                  <Label htmlFor="doc-month">Oy</Label>
                  <Input id="doc-month" type="month" value={form.period ?? ""} onChange={(e) => setForm({ ...form, period: e.target.value || null })} />
                </div>
                <Button type="button" variant="outline" disabled={!form.period || !canReconcile || busy === "prefill"} onClick={() => form.period && void loadRecon(form.period)}>
                  {busy === "prefill" && <Loader2 className="animate-spin" />}eStats summalarini olish
                </Button>
              </div>
              {!canReconcile && <p className="text-xs text-[color:var(--warn)]">Summalarni olish uchun «Moliya» ruxsati kerak.</p>}
              {form.rows.length > 0 && (
                <div className="overflow-x-auto rounded-xl border">
                  <table className="w-full min-w-[560px] text-sm">
                    <thead className="bg-muted/50 text-left text-xs text-muted-foreground">
                      <tr><th className="p-2">Ko&apos;rsatkich</th><th className="p-2 text-right">eStats</th><th className="w-40 p-2">Uzum aktida</th><th className="p-2 text-right">Farq</th></tr>
                    </thead>
                    <tbody>
                      {form.rows.map((r, i) => {
                        const has = r.uzum !== null && r.uzum !== undefined && r.uzum !== "";
                        const diff = has ? Number(r.estats) - Number(r.uzum) : null;
                        return (
                          <tr key={i} className="border-t">
                            <td className="p-2">{r.label}</td>
                            <td className="p-2 text-right tabular-nums">{money(r.estats)}</td>
                            <td className="p-1.5"><Input aria-label={`${r.label} — Uzum aktida`} type="number" value={has ? String(r.uzum) : ""} placeholder="—" onChange={(e) => setRow(i, { uzum: e.target.value })} /></td>
                            <td className={`p-2 text-right tabular-nums ${diff && Math.abs(diff) >= 1 ? "text-[color:var(--bad)]" : ""}`}>{diff === null ? "" : money(diff)}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          <div className="space-y-1">
            <Label htmlFor="doc-text">{form.kind === "compensation" ? "Asos va holat (qachon, qaysi ombor, bot/operator javobi)" : form.kind === "free" ? "Hujjat matni" : "Izoh (ixtiyoriy)"}</Label>
            <Textarea id="doc-text" rows={form.kind === "free" ? 10 : 3} maxLength={20000} value={form.text} onChange={(e) => setForm({ ...form, text: e.target.value })} />
          </div>

          {error && <p role="alert" className="rounded-xl border border-[var(--bad)]/30 bg-[var(--bad)]/5 p-3 text-sm">{error}</p>}
        </div>

        <DialogFooter className="gap-2">
          <Button type="button" variant="outline" disabled={!valid || !!busy} onClick={() => void submit(false)}>
            {busy === "save" ? <Loader2 className="animate-spin" /> : <Save />}Qoralama saqlash
          </Button>
          <Button type="button" disabled={!valid || !!busy} onClick={() => void submit(true)}>
            {busy === "print" ? <Loader2 className="animate-spin" /> : <Printer />}Tayyor — chop etish / PDF
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
