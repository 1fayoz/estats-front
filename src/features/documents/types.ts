/** «Hujjatlar» — eStats'da tayyorlanadigan chiquvchi hujjatlar (backend: `src/api/documents`). */

export type SellerDocKind = "compensation" | "reconciliation" | "free";
export type SellerDocStatus = "draft" | "ready" | "sent";

/** Pul qiymatlari backend'dan Decimal — JSON'da satr bo'lib keladi. */
type Money = number | string;

export interface Requisites {
  legalForm: "yatt" | "mchj" | "self";
  name: string;
  tin: string;
  director: string;
  address: string;
  phone: string;
  bankName: string;
  bankAccount: string;
  mfo: string;
  contractNo: string;
  contractDate: string | null;
  saved?: boolean;
  missing?: string[];
}

export interface Party {
  name: string;
  tin: string;
  address: string;
  director: string;
  bankName: string;
  bankAccount: string;
  mfo: string;
}

export interface DocLine {
  title: string;
  sku: string;
  unit: string;
  quantity: Money;
  price: Money;
  warehouseProductId?: number | null;
}

export interface ReconRow {
  label: string;
  estats: Money;
  uzum?: Money | null;
}

export interface SellerDocInput {
  kind: SellerDocKind;
  docDate: string;
  title: string;
  text: string;
  lines: DocLine[];
  period: string | null;
  rows: ReconRow[];
  status: SellerDocStatus;
}

export interface SellerDoc extends SellerDocInput {
  id: number;
  number: number;
  total: Money;
  seller: Party;
  buyer: Party;
  didoxDocId: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ProductPick {
  warehouseProductId: number;
  title: string;
  sku: string;
  price: Money;
  cost: Money;
  stock: number;
}

export interface ReconPrefill {
  period: string;
  rows: ReconRow[];
  feesAvailable: boolean;
}

export const KIND_LABELS: Record<SellerDocKind, string> = {
  compensation: "Kompensatsiya talabi",
  reconciliation: "Solishtirish dalolatnomasi",
  free: "Erkin hujjat (xat)",
};

export const KIND_HINTS: Record<SellerDocKind, string> = {
  compensation: "Uzum omborida yo'qolgan yoki shikastlangan tovar uchun pul talab qilish.",
  reconciliation: "Oy bo'yicha eStats hisobi va Uzum yuborgan akt summalarini yonma-yon qo'yish.",
  free: "Uzum'ga istalgan xat yoki ariza — matnni o'zingiz yozasiz.",
};

export const STATUS_LABELS: Record<SellerDocStatus, string> = {
  draft: "Qoralama",
  ready: "Tayyor",
  sent: "Didox'ga yuborilgan",
};
