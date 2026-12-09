/**
 * Fictional sample catalog for "Pamukkale Home Textiles" (Denizli).
 * Names, prices and specs are illustrative only.
 */

export interface Product {
  id: string;
  sku: string;
  nameTr: string;
  nameEn: string;
  materialTr: string;
  materialEn: string;
  gsm: number;
  sizeCm: string;
  moq: number;
  unitTr: string;
  unitEn: "pcs" | "sets";
  exwUsd: number;
  unitsPerCarton: number;
  cartonCm: [number, number, number];
  cartonKg: number;
  leadTimeDays: number;
  colorsTr: string;
  primaryKeyword: string;
  /** Main keyword for Arabic listings. */
  primaryKeywordAr: string;
}

export const COMPANY = {
  name: "Pamukkale Home Textiles",
  legalName: "Pamukkale Home Textiles (sample company)",
  address: "Organize Sanayi Bölgesi, Denizli, Türkiye",
  addressAscii: "Organized Industrial Zone, Denizli, Turkiye",
  email: "export@example.com",
  phone: "+90 258 000 00 00",
  port: "Izmir (Alsancak) / Aliaga",
};

export const CATALOG: Product[] = [
  {
    id: "jacquard-bath",
    sku: "PHT-BT-550",
    nameTr: "Jakarlı Banyo Havlusu",
    nameEn: "Jacquard Bath Towel",
    materialTr: "%100 pamuk, penye iplik",
    materialEn: "100% combed cotton",
    gsm: 550,
    sizeCm: "70 x 140",
    moq: 500,
    unitTr: "adet",
    unitEn: "pcs",
    exwUsd: 4.8,
    unitsPerCarton: 24,
    cartonCm: [60, 40, 40],
    cartonKg: 18,
    leadTimeDays: 30,
    colorsTr: "Beyaz, krem, antrasit, adaçayı yeşili (Pantone ile özel renk)",
    primaryKeyword: "cotton bath towel",
    primaryKeywordAr: "منشفة حمام قطنية",
  },
  {
    id: "peshtemal",
    sku: "PHT-PS-200",
    nameTr: "Peştemal (Hamam Havlusu)",
    nameEn: "Peshtemal Turkish Towel",
    materialTr: "%100 pamuk, düz dokuma, saçaklı",
    materialEn: "100% cotton, flat weave, hand-tied fringe",
    gsm: 200,
    sizeCm: "90 x 180",
    moq: 300,
    unitTr: "adet",
    unitEn: "pcs",
    exwUsd: 3.9,
    unitsPerCarton: 40,
    cartonCm: [55, 40, 35],
    cartonKg: 14,
    leadTimeDays: 25,
    colorsTr: "12 çizgili desen, özel renk mümkün",
    primaryKeyword: "turkish towel",
    primaryKeywordAr: "منشفة تركية",
  },
  {
    id: "shawl-robe",
    sku: "PHT-BR-400",
    nameTr: "Şal Yaka Bornoz",
    nameEn: "Shawl Collar Bathrobe",
    materialTr: "%100 pamuk havlu kumaş",
    materialEn: "100% cotton terry",
    gsm: 400,
    sizeCm: "S / M / L / XL",
    moq: 200,
    unitTr: "adet",
    unitEn: "pcs",
    exwUsd: 11.5,
    unitsPerCarton: 10,
    cartonCm: [60, 40, 45],
    cartonKg: 15,
    leadTimeDays: 35,
    colorsTr: "Beyaz, gri, lacivert; logo nakışı mümkün",
    primaryKeyword: "cotton bathrobe",
    primaryKeywordAr: "روب حمام قطني",
  },
  {
    id: "hotel-set",
    sku: "PHT-HS-500",
    nameTr: "Otel Tipi Beyaz Havlu Seti (3'lü)",
    nameEn: "Hotel Towel Set (3 pcs)",
    materialTr: "%100 pamuk, çift katlı kenar",
    materialEn: "100% cotton, double-stitched hem",
    gsm: 500,
    sizeCm: "30 x 50 + 50 x 90 + 70 x 140",
    moq: 300,
    unitTr: "set",
    unitEn: "sets",
    exwUsd: 7.2,
    unitsPerCarton: 12,
    cartonCm: [60, 40, 40],
    cartonKg: 17,
    leadTimeDays: 30,
    colorsTr: "Beyaz (ağartılmış, endüstriyel yıkamaya uygun)",
    primaryKeyword: "hotel towel set",
    primaryKeywordAr: "طقم مناشف فندقية",
  },
  {
    id: "waffle-robe",
    sku: "PHT-WR-280",
    nameTr: "Waffle Pike Bornoz",
    nameEn: "Waffle Weave Bathrobe",
    materialTr: "%100 pamuk waffle pike",
    materialEn: "100% cotton waffle weave",
    gsm: 280,
    sizeCm: "S / M / L / XL",
    moq: 200,
    unitTr: "adet",
    unitEn: "pcs",
    exwUsd: 9.4,
    unitsPerCarton: 12,
    cartonCm: [60, 40, 40],
    cartonKg: 13,
    leadTimeDays: 35,
    colorsTr: "Beyaz, bej, açık gri",
    primaryKeyword: "waffle bathrobe",
    primaryKeywordAr: "روب وافل",
  },
  {
    id: "baby-hooded",
    sku: "PHT-BB-450",
    nameTr: "Kapüşonlu Bebek Havlusu",
    nameEn: "Hooded Baby Towel",
    materialTr: "%100 pamuk, yumuşak havlu",
    materialEn: "100% soft cotton terry",
    gsm: 450,
    sizeCm: "75 x 75",
    moq: 500,
    unitTr: "adet",
    unitEn: "pcs",
    exwUsd: 3.2,
    unitsPerCarton: 30,
    cartonCm: [50, 40, 35],
    cartonKg: 11,
    leadTimeDays: 30,
    colorsTr: "Beyaz, pudra, mint; kapüşona nakış mümkün",
    primaryKeyword: "hooded baby towel",
    primaryKeywordAr: "منشفة أطفال بغطاء رأس",
  },
];

export function getProduct(id: string): Product {
  const p = CATALOG.find((x) => x.id === id);
  if (!p) throw new Error(`Unknown product: ${id}`);
  return p;
}

/** Turkish product brief, the way a factory would write it. Input for Showroom & Listing. */
export function productBriefTr(p: Product): string {
  return [
    `Ürün: ${p.nameTr}`,
    `Malzeme: ${p.materialTr}, ${p.gsm} gr/m²`,
    `Ölçü: ${p.sizeCm} cm`,
    `Renk: ${p.colorsTr}`,
    `MOQ: ${p.moq} ${p.unitTr}`,
    `EXW fiyat: ${p.exwUsd.toFixed(2)} USD / ${p.unitTr}`,
    `Paketleme: koli başına ${p.unitsPerCarton} ${p.unitTr}, koli ${p.cartonCm.join("x")} cm, ${p.cartonKg} kg`,
    `Üretim süresi: ${p.leadTimeDays} gün`,
    `Menşei: Denizli, Türkiye`,
  ].join("\n");
}
