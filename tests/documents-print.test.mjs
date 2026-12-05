// «Hujjatlar» chop etish sahifasi: summalar, XSS va bo'sh rekvizit.
import assert from "node:assert/strict";
import { test } from "node:test";

import { lineAmount, money, renderDocumentHtml } from "../src/features/documents/print.ts";

const party = { name: "", tin: "", address: "", director: "", bankName: "", bankAccount: "", mfo: "" };
const base = {
  id: 1, number: 7, docDate: "2026-12-06", title: "Talabnoma", text: "", lines: [], period: null, rows: [],
  total: "0", status: "ready", seller: { ...party, name: "YaTT Sinov", tin: "123456789" },
  buyer: { ...party, name: "«UZUM MARKET» MChJ", tin: "309376127" }, didoxDocId: null,
  createdAt: "", updatedAt: "",
};

test("money: minglik bo'shliq, vergul bilan tiyin, manfiy", () => {
  assert.equal(money(4112600), "4 112 600,00");
  assert.equal(money("1500.5"), "1 500,50");
  assert.equal(money(-20727), "−20 727,00");
  assert.equal(money("abc"), "—");
});

test("lineAmount: soni × narx, tiyingacha", () => {
  assert.equal(lineAmount({ title: "a", sku: "", unit: "dona", quantity: "3", price: "0.1" }), 0.3);
});

test("kompensatsiya: qatorlar, jami va tomonlar", () => {
  const html = renderDocumentHtml({
    ...base, kind: "compensation", total: "99500.5",
    lines: [{ title: "Soat", sku: "S-1", unit: "dona", quantity: 2, price: 49000 }, { title: "Qisqich", sku: "", unit: "dona", quantity: 1, price: 1500.5 }],
  });
  assert.match(html, /98 000,00/);
  assert.match(html, /99 500,50/);
  assert.match(html, /309376127/);
  assert.match(html, /№ 7/);
  assert.match(html, /06\.12\.2026/);
});

test("matn HTML sifatida bajarilmaydi, bo'sh rekvizit chiziq bo'ladi", () => {
  const html = renderDocumentHtml({ ...base, kind: "free", text: "<script>alert(1)</script>\nikkinchi qator", seller: party });
  assert.ok(!html.includes("<script>alert"));
  assert.match(html, /&lt;script&gt;/);
  assert.match(html, /<br>ikkinchi qator/);
  assert.match(html, /________________/);
});

test("solishtirish: farq faqat Uzum summasi kiritilganda", () => {
  const html = renderDocumentHtml({ ...base, kind: "reconciliation", period: "2026-11",
    rows: [{ label: "Sotuv", estats: "155100", uzum: "150000" }, { label: "Reklama", estats: "0", uzum: null }] });
  assert.match(html, /2026-yil noyabr/);
  assert.match(html, /5 100,00/);
});
