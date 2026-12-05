"use client";

import * as React from "react";
import { ChevronDown, ChevronUp, Sparkles } from "lucide-react";

import { TraySection } from "@/components/layout/tray-slot";
import { mediaUrl } from "@/lib/api";
import { cn } from "@/lib/utils";
import type { AiDraftRow } from "@/lib/types";
import { JobLine } from "@/features/products-ai/components/job-progress";

/**
 * O'ng-pastki burchakdagi suzuvchi panel — AI fonda qanday
 * ishlayotganini sahifa qayerga aylantirilmasin ko'rsatib turadi.
 *
 * Ilgari shu ma'lumot (`DraftStrip`) sahifa ICHIDAGI oddiy qator
 * edi — pastga aylantirilsa ko'rinmay qolardi, quvur esa bir necha
 * DAQIQA davom etadi (rasm bosqichi ~6 daqiqa). Foydalanuvchi
 * so'rovi: "burchakda pastda progress bar bilan ko'rsatib tursin".
 * `fixed` bo'lgani uchun endi doim ko'rinadi; yig'ilganda kichik
 * chiziqqa tushadi, band qilib turmaslik uchun.
 */
const TRAY_COLLAPSED_KEY = "estats:ai-tray:collapsed";

export function AiGenerationTray({
  rows,
  onOpen,
}: {
  rows: AiDraftRow[];
  onOpen: (id: number) => void;
}) {
  // Sotuvchining o'z tanlovi (yig'di / ochdi) — sahifalar orasida eslab qolinadi.
  // Tanlov bo'lmasa: AI ishlayotganda ochiq, hammasi tugagan bo'lsa yig'iq —
  // aks holda tayyor/xato kartochkalar ro'yxati jadvalning o'ng ustunlarini
  // (qoldiq, zaxira qiymati) har sahifada yopib turardi.
  const [choice, setChoice] = React.useState<boolean | null>(null);
  React.useEffect(() => {
    const saved = window.localStorage.getItem(TRAY_COLLAPSED_KEY);
    if (saved !== null) setChoice(saved === "1");
  }, []);

  if (!rows.length) return null;

  const running = rows.filter((row) => row.progress < 100 && !row.error);
  const collapsed = choice ?? running.length === 0;
  const setCollapsed = (next: boolean) => {
    setChoice(next);
    window.localStorage.setItem(TRAY_COLLAPSED_KEY, next ? "1" : "0");
  };
  const attention = rows.filter((row) => row.progress === 100 || row.error);
  // E'tibor talab qilgani (tayyor yoki xato) yuqorida, "hali
  // ishlayotgani" pastda — sotuvchi avval hal qilinishi kerak
  // bo'lganini ko'rsin.
  const ordered = [...attention, ...running];
  // Tirik Uzum tovarini tahrirlash (`productId` bor) — YANGI qoralama
  // EMAS: «ko'rib chiqishni kutmoqda» emas, «Uzum'da yangilanishni
  // kutmoqda». Foydalanuvchi: «tahrirlashni bosib qilingan, lekin yangidek
  // ko'rsatyapti» (§9.66).
  const liveWaiting = attention.filter((row) => row.productId && !row.error).length;
  // Avtomatik yangilash to'xtatilgan (`lib/uzum-publish.ts`) — «Uzum'da yangilanadi»
  // deb va'da berilmaydi: o'zgarish kabinetga qo'lda ko'chiriladi.
  const idleLabel = liveWaiting === attention.length && attention.length > 0
    ? `${attention.length} ta kartochka o'zgarishi Uzum'ga ko'chirilmagan`
    : `${rows.length} ta kartochka tayyor`;

  return (
    // Burchakdagi YAGONA panelga karta bo'lib qo'shiladi (`TraySection`) — o'z
    // `fixed` joyi yo'q, aks holda fon ishlari paneli bilan ustma-ust tushardi.
    <TraySection>
      <div>
        <button
          type="button"
          onClick={() => setCollapsed(!collapsed)}
          aria-expanded={!collapsed}
          className="flex min-h-11 w-full items-center gap-2.5 px-3 py-2.5 text-left text-xs font-medium transition-colors hover:bg-accent/40"
        >
          {running.length > 0 ? (
            <span className="relative flex h-4 w-4 shrink-0">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-primary/50" />
              <span className="relative inline-flex h-4 w-4 items-center justify-center rounded-full bg-primary">
                <Sparkles className="h-2.5 w-2.5 text-primary-foreground" />
              </span>
            </span>
          ) : (
            <Sparkles className="h-4 w-4 shrink-0 text-muted-foreground" />
          )}
          <span className="min-w-0 flex-1 truncate">
            {running.length > 0
              ? `AI ${running.length} ta qoralamani tayyorlamoqda`
              : idleLabel}
          </span>
          {collapsed ? (
            <ChevronUp className="h-4 w-4 shrink-0 text-muted-foreground" />
          ) : (
            <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground" />
          )}
        </button>

        {!collapsed && (
          <div className="max-h-[60vh] space-y-1.5 overflow-y-auto border-t p-2">
            {ordered.map((row) => {
              const isRunning = row.progress < 100 && !row.error;
              // Tirik Uzum tovari tahriri (yakunlangan) — o'zgarish kabinetga ko'chirilmagan.
              const liveEdit = Boolean(row.productId) && !isRunning && !row.error;
              return (
                <button
                  key={row.id}
                  type="button"
                  onClick={() => onOpen(row.id)}
                  className={cn(
                    "flex w-full items-center gap-2.5 rounded-xl p-2 text-left transition hover:bg-muted/60",
                    row.error && "bg-destructive/5",
                  )}
                >
                  {row.cover ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={mediaUrl(row.cover)}
                      alt=""
                      className={cn(
                        "h-10 w-10 shrink-0 rounded-lg border object-cover",
                        isRunning && "ring-2 ring-primary/50",
                      )}
                    />
                  ) : (
                    <div
                      className={cn(
                        "flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border bg-muted",
                        isRunning && "ring-2 ring-primary/50",
                      )}
                    >
                      <Sparkles className="h-4 w-4 text-muted-foreground" />
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-xs font-medium">{row.titleUz || "(nomsiz)"}</div>
                    <div
                      className={cn(
                        "mt-0.5 truncate text-[11px]",
                        // `--bad`/`--warn` — yuzaga qarab almashadigan tokenlar
                        // (globals.css): sayt rangidagi (to'q) panelda qattiq
                        // yozilgan qizil/sariq deyarli o'qilmasdi.
                        row.error ? "text-[color:var(--bad)]" : "text-muted-foreground",
                      )}
                    >
                      {row.error ?? (isRunning
                        ? <JobLine draftId={row.id} fallback={row.stageLabel} />
                        : liveEdit
                          ? `Uzum'da · ${row.productId} — o'zgarishni kabinetga qo'lda ko'chiring`
                          : row.stageLabel)}
                    </div>
                    {isRunning && (
                      <div className="mt-1.5 h-1 w-full overflow-hidden rounded-full bg-muted">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-primary/70 via-primary to-primary/70 bg-[length:200%_100%] animate-shimmer"
                          style={{ width: `${row.progress}%` }}
                        />
                      </div>
                    )}
                  </div>
                  <span
                    className={cn(
                      "shrink-0 text-[11px] font-semibold tabular-nums",
                      row.error ? "text-[color:var(--bad)]"
                        : isRunning ? "text-primary"
                          : liveEdit ? "text-[color:var(--warn)]"
                            : "text-[color:var(--ok)]",
                    )}
                  >
                    {row.error ? "Xato" : isRunning ? `${row.progress}%` : liveEdit ? "Qo'lda" : "Tayyor"}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </TraySection>
  );
}
