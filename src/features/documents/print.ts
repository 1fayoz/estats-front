/**
 * Hujjatni chop etish / PDF qilish: alohida oynada toza A4 sahifa ochiladi va
 * brauzerning «Chop etish» oynasi chiqadi («PDF sifatida saqlash» shu yerda).
 * Server PDF kutubxonasiz ishlaydi, sahifa sotuvchining o'z brauzerida yasaladi.
 *
 * Sof funksiya `renderDocumentHtml` — sinov uchun alohida (`print.test.ts`).
 */
// Faqat tiplar — sof modul, `node --test` uni boshqa importlarsiz o'qiy olsin.
import type { DocLine, Party, ReconRow, SellerDoc, SellerDocKind } from "./types";

const PRINT_TITLES: Record<SellerDocKind, string> = {
  compensation: "Kompensatsiya talabi",
  reconciliation: "Solishtirish dalolatnomasi",
  free: "Xat",
};

const esc = (value: unknown): string =>
  String(value ?? "").replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch]!);

/** «1234567.5» → «1 234 567,50»: hujjatda tiyin bilan, minglik bo'shliq bilan. */
export function money(value: number | string | null | undefined): string {
  const n = Number(value ?? 0);
  if (!Number.isFinite(n)) return "—";
  const [int, frac] = Math.abs(n).toFixed(2).split(".");
  const spaced = int.replace(/\B(?=(\d{3})+(?!\d))/g, " ");
  return `${n < 0 ? "−" : ""}${spaced},${frac}`;
}

export function lineAmount(line: DocLine): number {
  return Math.round(Number(line.quantity) * Number(line.price) * 100) / 100;
}

const BLANK = "________________";
const or = (v: string) => (v && v.trim() ? esc(v) : BLANK);

function formatDate(iso: string): string {
  const [y, m, d] = iso.slice(0, 10).split("-");
  return d && m && y ? `${d}.${m}.${y}` : esc(iso);
}

function partyBlock(title: string, p: Party): string {
  return `<div class="party"><h3>${esc(title)}</h3>
    <p><b>${or(p.name)}</b></p>
    <p>STIR: ${or(p.tin)}</p>
    <p>Manzil: ${or(p.address)}</p>
    ${p.bankAccount || p.mfo || p.bankName ? `<p>H/r: ${or(p.bankAccount)}, MFO ${or(p.mfo)}${p.bankName ? `, ${esc(p.bankName)}` : ""}</p>` : ""}
  </div>`;
}

function linesTable(lines: DocLine[]): string {
  const total = lines.reduce((s, l) => s + lineAmount(l), 0);
  const rows = lines.map((l, i) => `<tr>
      <td class="c">${i + 1}</td>
      <td>${esc(l.title)}${l.sku ? `<div class="muted">SKU: ${esc(l.sku)}</div>` : ""}</td>
      <td class="c">${esc(l.unit || "dona")}</td>
      <td class="r">${esc(Number(l.quantity))}</td>
      <td class="r">${money(l.price)}</td>
      <td class="r">${money(lineAmount(l))}</td>
    </tr>`).join("");
  return `<table><thead><tr><th>№</th><th>Tovar nomi</th><th>O'lchov</th><th>Soni</th><th>Narxi, so'm</th><th>Summa, so'm</th></tr></thead>
    <tbody>${rows}</tbody>
    <tfoot><tr><td colspan="5" class="r"><b>Jami:</b></td><td class="r"><b>${money(total)}</b></td></tr></tfoot></table>`;
}

function reconTable(rows: ReconRow[]): string {
  const body = rows.map((r) => {
    const has = r.uzum !== null && r.uzum !== undefined && r.uzum !== "";
    const diff = has ? Number(r.estats) - Number(r.uzum) : null;
    return `<tr><td>${esc(r.label)}</td><td class="r">${money(r.estats)}</td>
      <td class="r">${has ? money(r.uzum) : BLANK}</td>
      <td class="r">${diff === null ? "" : money(diff)}</td></tr>`;
  }).join("");
  return `<table><thead><tr><th>Ko'rsatkich</th><th>Sotuvchi hisobi, so'm</th><th>Uzum akti, so'm</th><th>Farq, so'm</th></tr></thead><tbody>${body}</tbody></table>`;
}

function monthName(period: string | null): string {
  if (!period) return "";
  const months = ["yanvar", "fevral", "mart", "aprel", "may", "iyun", "iyul", "avgust", "sentabr", "oktabr", "noyabr", "dekabr"];
  const [y, m] = period.split("-");
  return `${y}-yil ${months[Number(m) - 1] ?? m}`;
}

export function renderDocumentHtml(doc: SellerDoc): string {
  const seller = doc.seller;
  const buyer = doc.buyer;
  const text = esc(doc.text).replace(/\n/g, "<br>");
  let body = "";
  if (doc.kind === "compensation") {
    body = `<p>Uzum Market platformasidagi ommaviy oferta asosida komissiyaga topshirilgan quyidagi tovarlar
      Uzum (komissioner) javobgarligida bo'lgan vaqtda yo'qolgan (shikastlangan). Ularning qiymatini
      to'lab berishingizni so'rayman.</p>
      ${text ? `<p><b>Asos va holat:</b> ${text}</p>` : ""}
      ${linesTable(doc.lines)}
      <p>Jami talab qilinayotgan summa: <b>${money(doc.total)} so'm</b>.</p>`;
  } else if (doc.kind === "reconciliation") {
    body = `<p>${esc(monthName(doc.period))} uchun Uzum Market bilan o'zaro hisob-kitoblar solishtirildi.
      «Sotuvchi hisobi» — eStats'da buyurtmalar bo'yicha hisoblangan summalar; «Uzum akti» — Uzum
      yuborgan hisob-faktura va dalolatnomalardagi summalar.</p>
      ${reconTable(doc.rows)}
      ${text ? `<p>${text}</p>` : ""}`;
  } else {
    body = `<p>${text}</p>`;
  }

  return `<!DOCTYPE html><html lang="uz"><head><meta charset="utf-8">
<title>${esc(PRINT_TITLES[doc.kind])} №${doc.number}</title>
<style>
  @page { size: A4; margin: 18mm 16mm; }
  * { box-sizing: border-box; }
  body { font: 12px/1.5 "Times New Roman", serif; color: #000; margin: 0; }
  h1 { font-size: 15px; text-align: center; margin: 18px 0 4px; text-transform: uppercase; }
  .sub { text-align: center; margin: 0 0 16px; }
  .meta { display: flex; justify-content: space-between; margin-bottom: 14px; }
  .parties { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-bottom: 14px; }
  .party h3 { font-size: 12px; margin: 0 0 4px; text-transform: uppercase; }
  .party p { margin: 0; }
  table { width: 100%; border-collapse: collapse; margin: 10px 0; }
  th, td { border: 1px solid #000; padding: 4px 6px; vertical-align: top; }
  th { background: #f2f2f2; }
  .r { text-align: right; white-space: nowrap; }
  .c { text-align: center; }
  .muted { color: #555; font-size: 10px; }
  .sign { display: grid; grid-template-columns: 1fr 1fr; gap: 24px; margin-top: 36px; }
  .sign p { margin: 0 0 22px; }
  .bar { position: sticky; top: 0; background: #fff; padding: 8px 0; border-bottom: 1px solid #ddd; margin-bottom: 8px; }
  @media screen {
    html { background: #e9e9ee; }
    body { max-width: 210mm; min-height: 297mm; margin: 16px auto; padding: 14mm 16mm; background: #fff; box-shadow: 0 2px 16px rgba(0,0,0,.12); }
  }
  @media print { .bar { display: none; } }
</style></head><body>
<div class="bar"><button onclick="window.print()">Chop etish / PDF</button></div>
<div class="meta"><span>№ ${doc.number}</span><span>${formatDate(doc.docDate)}</span></div>
${doc.kind === "free" ? "" : `<div class="parties">${partyBlock("Kimdan (komitent)", seller)}${partyBlock("Kimga (komissioner)", buyer)}</div>`}
<h1>${esc(doc.title)}</h1>
${doc.kind === "free" ? `<p class="sub">Kimga: ${esc(buyer.name)} (STIR ${esc(buyer.tin)}) · Kimdan: ${or(seller.name)} (STIR ${or(seller.tin)})</p>` : ""}
${body}
<div class="sign">
  <div><p><b>Komitent:</b> ${or(seller.name)}</p><p>Rahbar: ${or(seller.director)} &nbsp; _____________ (imzo)</p><p>M.O'.</p></div>
  ${doc.kind === "reconciliation" ? `<div><p><b>Komissioner:</b> ${esc(buyer.name)}</p><p>_____________ (imzo)</p><p>M.O'.</p></div>` : "<div></div>"}
</div>
</body></html>`;
}

/**
 * Yangi oynada ochib, chop etish oynasini chaqiradi. Oyna bloklansa — `false`.
 * `target` — bosish paytida OLDINDAN ochilgan oyna: saqlash so'rovidan keyin
 * ochilsa brauzer uni qalqib chiquvchi oyna deb bloklashi mumkin.
 */
export function printDocument(doc: SellerDoc, target?: Window | null): boolean {
  const win = target ?? window.open("", "_blank");
  if (!win) return false;
  win.document.open();
  win.document.write(renderDocumentHtml(doc));
  win.document.close();
  win.focus();
  setTimeout(() => win.print(), 300);
  return true;
}
