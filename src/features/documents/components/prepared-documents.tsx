"use client";

import * as React from "react";
import { AlertTriangle, FileText, Pencil, Printer, Scale, Trash2, Undo2 } from "lucide-react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ApiError, deleteSellerDoc, fetchRequisites, fetchSellerDocs } from "@/lib/api";
import { DocumentEditor } from "@/features/documents/components/document-editor";
import { RequisitesForm } from "@/features/documents/components/requisites-form";
import { money, printDocument } from "@/features/documents/print";
import { KIND_HINTS, KIND_LABELS, STATUS_LABELS, type Requisites, type SellerDoc, type SellerDocKind } from "@/features/documents/types";
import { useCan } from "@/stores/user-store";

const KINDS: { kind: SellerDocKind; icon: typeof FileText }[] = [
  { kind: "compensation", icon: Undo2 },
  { kind: "reconciliation", icon: Scale },
  { kind: "free", icon: FileText },
];

const formatDate = (iso: string) => iso.slice(0, 10).split("-").reverse().join(".");

/**
 * «Tayyorlash» — Didox'siz ishlaydi: hujjat turi tanlanadi, eStats ma'lumoti
 * bilan to'ldiriladi, saqlanadi va chop etiladi / PDF qilinadi. Didox'ga
 * yuborish — keyingi bosqich (hujjat holati «Didox'ga yuborilgan»).
 */
export function PreparedDocuments() {
  const canControl = useCan("didox.control");
  const canReconcile = useCan("finance.view");
  const [docs, setDocs] = React.useState<SellerDoc[] | null>(null);
  const [req, setReq] = React.useState<Requisites | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [showReq, setShowReq] = React.useState(false);
  const [editor, setEditor] = React.useState<{ kind: SellerDocKind; doc: SellerDoc | null } | null>(null);

  React.useEffect(() => {
    Promise.all([fetchSellerDocs(), fetchRequisites()])
      .then(([list, r]) => { setDocs(list.items); setReq(r); setShowReq(!r.saved); })
      .catch((e) => setError(e instanceof ApiError ? e.message : "Hujjatlarni yuklab bo'lmadi."));
  }, []);

  const upsert = (doc: SellerDoc) => {
    setDocs((list) => {
      const rest = (list ?? []).filter((d) => d.id !== doc.id);
      return [doc, ...rest].sort((a, b) => b.docDate.localeCompare(a.docDate) || b.id - a.id);
    });
    setEditor(null);
  };

  const remove = async (doc: SellerDoc) => {
    try {
      await deleteSellerDoc(doc.id);
      setDocs((list) => (list ?? []).filter((d) => d.id !== doc.id));
      toast.success("Hujjat o'chirildi");
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : "O'chirib bo'lmadi");
    }
  };

  if (error) return <p role="alert" className="rounded-xl border border-[var(--bad)]/30 bg-[var(--bad)]/5 p-4 text-sm">{error}</p>;
  if (!docs || !req) return <Skeleton className="h-72 rounded-2xl" />;

  const missing = req.missing ?? [];

  return (
    <div className="space-y-4">
      {canControl && (
        <div className="grid gap-3 md:grid-cols-3">
          {KINDS.map(({ kind, icon: Icon }) => (
            <button
              key={kind}
              type="button"
              onClick={() => setEditor({ kind, doc: null })}
              className="rounded-xl border p-4 text-left transition-colors hover:border-primary/50 hover:bg-accent/30"
            >
              <span className="flex items-center gap-2 font-medium"><Icon className="size-4 text-primary" />{KIND_LABELS[kind]}</span>
              <span className="mt-1 block text-sm text-muted-foreground">{KIND_HINTS[kind]}</span>
            </button>
          ))}
        </div>
      )}

      {missing.length > 0 && !showReq && (
        <button type="button" onClick={() => setShowReq(true)}
          className="flex w-full items-start gap-2 rounded-xl border border-[var(--warn)]/30 bg-[var(--warn)]/5 p-3 text-left text-sm">
          <AlertTriangle className="mt-0.5 size-4 shrink-0 text-[color:var(--warn)]" />
          <span>Rekvizitlar to&apos;liq emas ({missing.join(", ")}) — hujjatda bo&apos;sh joy qoladi. <u>To&apos;ldirish</u></span>
        </button>
      )}

      {showReq ? (
        <div className="space-y-2">
          <RequisitesForm value={req} canEdit={canControl} onSaved={(r) => { setReq(r); setShowReq(false); }} />
          {req.saved && <Button variant="ghost" size="sm" onClick={() => setShowReq(false)}>Yopish</Button>}
        </div>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
          <span className="text-muted-foreground">
            Kimdan: <b className="text-foreground">{req.name || "—"}</b>{req.tin ? ` · STIR ${req.tin}` : ""}
          </span>
          <Button variant="outline" size="sm" onClick={() => setShowReq(true)}><Pencil />Rekvizitlar</Button>
        </div>
      )}

      <div className="overflow-x-auto rounded-xl border">
        <table className="w-full min-w-[680px] text-sm">
          <thead className="bg-muted/50 text-left text-xs text-muted-foreground">
            <tr>
              <th className="p-2.5">Hujjat</th>
              <th className="p-2.5">Sana</th>
              <th className="p-2.5 text-right">Summa</th>
              <th className="p-2.5">Holati</th>
              <th className="p-2.5 text-right">Amal</th>
            </tr>
          </thead>
          <tbody>
            {docs.length === 0 && (
              <tr><td colSpan={5} className="p-6 text-center text-muted-foreground">
                Hali hujjat yo&apos;q. Yuqoridan turini tanlang — tovarlar va summalar eStats ma&apos;lumotidan to&apos;ldiriladi.
              </td></tr>
            )}
            {docs.map((d) => (
              <tr key={d.id} className="border-t hover:bg-muted/30">
                <td className="p-2.5">
                  <span className="font-medium">{KIND_LABELS[d.kind]} №{d.number}</span>
                  <span className="block max-w-[360px] truncate text-xs text-muted-foreground" title={d.title}>
                    {d.kind === "reconciliation" && d.period ? `${d.period} · ` : ""}{d.title}
                  </span>
                </td>
                <td className="p-2.5 tabular-nums">{formatDate(d.docDate)}</td>
                <td className="p-2.5 text-right tabular-nums">{Number(d.total) ? `${money(d.total)} so'm` : "—"}</td>
                <td className="p-2.5">
                  <Badge variant={d.status === "sent" ? "success" : d.status === "ready" ? "info" : "secondary"}>{STATUS_LABELS[d.status]}</Badge>
                </td>
                <td className="p-2.5">
                  <div className="flex justify-end gap-1">
                    <Button size="sm" variant="outline" onClick={() => { if (!printDocument(d)) toast.error("Brauzer yangi oynani blokladi — ruxsat bering."); }}>
                      <Printer />PDF
                    </Button>
                    {canControl && d.status !== "sent" && (
                      <>
                        <Button size="sm" variant="ghost" onClick={() => setEditor({ kind: d.kind, doc: d })}><Pencil />Tahrir</Button>
                        <Button size="icon" variant="ghost" aria-label="O'chirish" onClick={() => void remove(d)}><Trash2 /></Button>
                      </>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <p className="text-xs text-muted-foreground">
        «PDF» tugmasi hujjatni A4 ko&apos;rinishida ochadi: chop eting yoki «PDF sifatida saqlash»ni tanlang. Didox&apos;ga
        to&apos;g&apos;ridan-to&apos;g&apos;ri yuborish keyingi bosqichda qo&apos;shiladi — hozircha PDF&apos;ni Didox&apos;da «Erkin shakldagi
        hujjat» sifatida yuklashingiz mumkin.
      </p>

      <DocumentEditor
        open={editor !== null}
        kind={editor?.kind ?? "compensation"}
        doc={editor?.doc ?? null}
        canReconcile={canReconcile}
        onClose={() => setEditor(null)}
        onSaved={upsert}
      />
    </div>
  );
}
