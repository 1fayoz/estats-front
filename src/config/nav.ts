import type { Route } from "next";
import { BarChart3, FileSignature, FileSpreadsheet, ListChecks, Boxes, Building2, FileText, LayoutDashboard, PackagePlus, Wallet, Calculator, Megaphone, Rocket, Plug, Receipt, SearchCheck, Share2, Store, Target, Settings, Users, type LucideIcon } from "lucide-react";

export interface NavItem {
  label: string;
  href: Route;
  icon: LucideIcon;
  description?: string;
  badge?: string;
  /**
   * Shu sahifani ochadigan ruxsat kodi.
   *
   * Berilmasa — hammaga ochiq (Sozlamalar: odam o'z raqami va
   * ko'rinishini har doim boshqara oladi). Kodlar backend
   * katalogidan (`src/api/team/permissions.py`) olinadi va
   * ikkalasi bir xil bo'lishi shart: front'da ko'rinib turgan,
   * lekin API 403 beradigan sahifa — eng bezovta qiladigan holat.
   */
  action?: string;
  /**
   * Ichma-ich bo'limlar — «Bozor» menyusi tashqi hisobotdagi
   * tuzilishda: guruh bosilganda ochiladi/yopiladi, o'zi sahifa emas.
   */
  children?: NavItem[];
}

export interface NavGroup {
  title: string;
  items: NavItem[];
}

export const NAV_GROUPS: NavGroup[] = [
  {
    title: "Asosiy",
    items: [
      {
        label: "Bugun",
        // Tavsiyalarda foyda raqamlari bor — P&L ruxsati bilan (backend `page("pnl")`).
        action: "pnl.view",
        href: "/today" as Route,
        icon: ListChecks,
        description: "Nima qilish kerak — pul ta'siri bilan",
      },
    ],
  },
  {
    title: "Ombor",
    items: [
      {
        label: "Tovarlar",
        action: "warehouse.view",
        href: "/warehouse" as Route,
        icon: Boxes,
        description: "Uzum katalogi va tan narx",
      },
      {
        label: "Kirimlar",
        action: "intakes.view",
        href: "/intakes" as Route,
        icon: PackagePlus,
        description: "Nechtadan, qanchadan keldi",
      },
    ],
  },
  {
    title: "Hisob-kitob",
    items: [
      {
        label: "Reja",
        action: "plan.view",
        href: "/plan" as Route,
        icon: Target,
        description: "Balans, prognoz va maqsadlar",
      },
      {
        label: "Doimiy to'lovlar",
        action: "expenses.view",
        href: "/expenses" as Route,
        icon: Receipt,
        description: "Soliq, arenda — to'landimi yo'qmi",
      },
      {
        label: "Foyda va zarar",
        action: "pnl.view",
        href: "/pnl" as Route,
        icon: Calculator,
        description: "FIFO bo'yicha tovar kesimida",
        badge: "FIFO",
      },
      {
        label: "Hisobotlar",
        // Tannarx va sof foyda bor — backend `page("pnl")`.
        action: "pnl.view",
        href: "/reports" as Route,
        icon: FileSpreadsheet,
        description: "Oylik yopish, aylanma soliq, komissioner hisoboti",
        badge: "Yangi",
      },
      {
        label: "Moliya",
        action: "finance.view",
        href: "/finance" as Route,
        icon: Wallet,
        description: "Uzum komissiya va to'lovlari",
      },
      {
        label: "Hujjatlar",
        action: "didox.view",
        href: "/documents" as Route,
        icon: FileSignature,
        description: "Kompensatsiya, solishtirish dalolatnomasi, xat — tayyorlash va Didox",
        badge: "Yangi",
      },
    ],
  },
  {
    title: "Sotuv",
    items: [
      {
        label: "Marketing",
        action: "marketing.view",
        href: "/marketing" as Route,
        icon: Megaphone,
        description: "Nima ishlayapti va nimaga kuch sarflash kerak",
        badge: "Yangi",
      },
      {
        label: "Reklama",
        action: "pnl.view",
        href: "/ads" as Route,
        icon: BarChart3,
        description: "Xarajat, DRR, ROAS, TACoS va reklamadan keyingi foyda",
        badge: "Yangi",
      },
      {
        label: "Bust TOP",
        action: "pnl.view",
        href: "/bust" as Route,
        icon: Rocket,
        description: "Reklama: qaysi tovar foydali, kampaniyalar va avto-rejim",
      },
      {
        label: "SEO audit",
        action: "seo.view",
        href: "/seo" as Route,
        icon: SearchCheck,
        description: "Kartochka qidiruvda topiladimi",
        badge: "Yangi",
      },
      {
        label: "Ijtimoiy tarmoqlar",
        action: "socials.view",
        href: "/socials" as Route,
        icon: Share2,
        description: "E'lonlar, obunachilar, bog'lash va joylash",
      },
    ],
  },
  {
    title: "Bozor",
    items: [
      {
        label: "Uzum bozori",
        action: "market.view",
        href: "/market" as Route,
        icon: Store,
        description: "Butun Uzum bozori bir qarashda",
      },
      {
        label: "Kategoriya va qatlamlar",
        action: "market.categories",
        href: "/market/categories" as Route,
        icon: LayoutDashboard,
        children: [
          { label: "Kategoriyalar", action: "market.categories", href: "/market/categories" as Route, icon: Boxes },
          { label: "Dinamikasi", action: "market.dynamics", href: "/market/dynamics" as Route, icon: Boxes },
          { label: "Qatlamlari", action: "market.niches", href: "/market/niches" as Route, icon: Boxes },
          { label: "Byudjetga mos nishalar", action: "market.niches", href: "/market/portfolio" as Route, icon: Boxes },
          { label: "Narx asosida tahlil", action: "market.prices", href: "/market/prices" as Route, icon: Boxes },
          { label: "Raqobat / assortiment", action: "market.competition", href: "/market/competition" as Route, icon: Boxes },
        ],
      },
      {
        label: "Mahsulot tanlash",
        action: "market.products",
        href: "/market/products" as Route,
        icon: BarChart3,
        children: [
          { label: "Kartochka asosida", action: "market.products", href: "/market/products" as Route, icon: Boxes },
          { label: "SKU asosida", action: "market.skus", href: "/market/skus" as Route, icon: Boxes },
          { label: "Mahsulot kartochkasi", action: "market.card", href: "/market/card" as Route, icon: Boxes },
          { label: "Kartochkalar jadvali", action: "market.card_table", href: "/market/card-table" as Route, icon: Boxes },
        ],
      },
      {
        label: "SEO | Joylashuv",
        action: "market.seo",
        href: "/market/seo" as Route,
        icon: FileText,
        children: [
          { label: "Mahsulot kalitlari", action: "market.seo", href: "/market/seo" as Route, icon: Boxes },
          { label: "Kalit soʻz tahlili", action: "market.seo_keyword", href: "/market/seo/keyword" as Route, icon: Boxes },
          { label: "Raqobatchilar va pozitsiyalar", action: "market.seo_competitors",
            href: "/market/seo/competitors" as Route, icon: Boxes },
        ],
      },
      {
        label: "Sotuvchi va do\u2019konlar",
        action: "market.shops",
        href: "/market/shops" as Route,
        icon: Building2,
        children: [
          { label: "Do\u2019konlar reytingi", action: "market.shops", href: "/market/shops" as Route, icon: Boxes },
          { label: "Do\u2019kon tahlili", action: "market.shop", href: "/market/shop" as Route, icon: Boxes },
          { label: "Sotuvchining SKUlari", action: "market.seller_skus", href: "/market/seller-skus" as Route, icon: Boxes },
          { label: "Sotuvchilar", action: "market.sellers", href: "/market/sellers" as Route, icon: Boxes },
        ],
      },
    ],
  },
  {
    title: "Boshqaruv",
    items: [
      {
        label: "Integratsiyalar",
        action: "integrations.view",
        href: "/integrations" as Route,
        icon: Plug,
        description: "Uzum va tarmoqlarga ulanish",
      },
      {
        label: "Jamoa",
        href: "/team" as Route,
        icon: Users,
        description: "Kim ulangan va nimaga ruxsati bor",
        action: "team.view",
      },
      {
        label: "Sozlamalar",
        action: "settings.view",
        href: "/settings" as Route,
        icon: Settings,
      },
    ],
  },
];

/** Guruh ichidagi hamma OCHILADIGAN sahifa — bolalari bo'lsa bolalari, bo'lmasa o'zi. */
export function leafItems(items: NavItem[]): NavItem[] {
  return items.flatMap((item) => (item.children?.length ? item.children : [item]));
}

export const ALL_NAV_ITEMS: NavItem[] = NAV_GROUPS.flatMap((g) => leafItems(g.items));

/**
 * Ruxsat bo'yicha filtrlangan menyu.
 *
 * Butunlay bo'shab qolgan guruh chiqarib tashlanadi — sarlavhasi
 * bor, ichi bo'sh bo'lim "nimadir yo'qolgan" degan taassurot
 * qoldiradi.
 */
export function visibleNav(actions: string[] | undefined): NavGroup[] {
  // `undefined` — backend ruxsat yubormayapti (eski versiya):
  // hammasi ochiq. Bo'sh RO'YXAT esa boshqa gap — hech nima ochiq
  // emas. Ikkalasini aralashtirish front backend'dan oldin
  // joylangan paytda menyuni hammaga bo'shatib qo'yardi.
  if (actions === undefined) return NAV_GROUPS;
  const allowed = new Set(actions);
  return NAV_GROUPS.map((group) => ({
    ...group,
    items: group.items
      .filter((item) => !item.action || allowed.has(item.action))
      .map((item) => (item.children
        ? { ...item, children: item.children.filter((c) => !c.action || allowed.has(c.action)) }
        : item))
      .filter((item) => !item.children || item.children.length > 0),
  })).filter((group) => group.items.length > 0);
}

/**
 * Ruxsat bo'yicha birinchi ochiq sahifa yoki `null`.
 *
 * `null` — bu hisobda HECH QAYSI bo'lim ochiq emas (masalan, egasi a'zoni
 * birorta ruxsat belgilamasdan taklif qilgan yoki oxirgi ruxsatini olib
 * tashlagan). Ilgari bu holda "/market" qaytarilardi — u esa o'zi
 * `market.view` talab qiladi, ya'ni AuthGuard odamni yopiq sahifaga
 * yo'naltirib, cheksiz "Sessiya tekshirilmoqda..." ekranida qoldirardi.
 */
export function firstAllowedPath(actions: string[] | undefined): string | null {
  const first = visibleNav(actions)[0]?.items[0];
  return first?.children?.[0]?.href ?? first?.href ?? null;
}
