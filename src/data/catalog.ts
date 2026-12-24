export type ItemCategory = 'store' | 'mill';
export type PaymentMode = 'cash' | 'upi' | 'credit';

export interface ShopInfo {
  nameEn: string;
  nameTa: string;
  address: string;
  phone: string;
}

export const SHOP_INFO: ShopInfo = {
  nameEn: 'Vijay Store & Nithish Mavu Mill',
  nameTa: 'விஜய் ஸ்டோர் & நித்தீஷ் மாவு மில்',
  address: '161, SH58, Walajabad - 631605',
  phone: '9994915349',
};

export const DEFAULT_CHILLI_RATE = 450;
export const ADMIN_DELETE_PASSWORD = SHOP_INFO.phone;
export const CHILLI_RATE_OPTIONS = [350, 380, 400, 450] as const;

export interface AsafoetidaOption {
  id: 'small' | 'medium' | 'big';
  nameEn: string;
  nameTa: string;
  shortEn: string;
  shortTa: string;
  price: number;
}

export const ASAFOETIDA_OPTIONS: AsafoetidaOption[] = [
  {
    id: 'small',
    nameEn: 'Asafoetida (Small)',
    nameTa: 'பெருங்காயம் (சின்னது)',
    shortEn: 'Small',
    shortTa: 'சின்னது',
    price: 16,
  },
  {
    id: 'medium',
    nameEn: 'Asafoetida',
    nameTa: 'பெருங்காயம்',
    shortEn: 'Medium',
    shortTa: 'நடுத்தரம்',
    price: 42,
  },
  {
    id: 'big',
    nameEn: 'Asafoetida (Big)',
    nameTa: 'பெருங்காயம் (பெரியது)',
    shortEn: 'Big',
    shortTa: 'பெரியது',
    price: 100,
  },
];

export interface KitItemTemplate {
  key: string;
  nameEn: string;
  nameTa: string;
  qtyLabel: string;
  price: number; // Fixed price for non-dynamic items; ignored when isDynamicChilli is true
  category: ItemCategory;
  isDynamicChilli?: boolean;
  chilliWeightKg?: number;
  isAsafoetida?: boolean;
  asafoetidaId?: AsafoetidaOption['id'];
}

export interface MasalaKit {
  id: 'half' | 'one' | 'two';
  titleEn: string;
  titleTa: string;
  shortcut: string;
  chilliWeightKg: number;
  items: KitItemTemplate[];
}

export const MASALA_KITS: MasalaKit[] = [
  {
    id: 'half',
    titleEn: '1/2 kg Kit',
    titleTa: '1/2 கிலோ கிட்',
    shortcut: 'Alt+1',
    chilliWeightKg: 0.5,
    items: [
      {
        key: 'red-chilli',
        nameEn: 'Red chilli',
        nameTa: 'மிளகாய்',
        qtyLabel: '1/2 kg',
        price: 0,
        category: 'store',
        isDynamicChilli: true,
        chilliWeightKg: 0.5,
      },
      { key: 'coriander', nameEn: 'Coriander seeds', nameTa: 'தனியா', qtyLabel: '1/2 kg', price: 125, category: 'store' },
      { key: 'turmeric', nameEn: 'Turmeric', nameTa: 'மஞ்சள்', qtyLabel: '100g', price: 50, category: 'store' },
      { key: 'toor-dal', nameEn: 'Toor dal', nameTa: 'து. பருப்பு', qtyLabel: '100g', price: 20, category: 'store' },
      { key: 'chana-dal', nameEn: 'Chana dal', nameTa: 'க. பருப்பு', qtyLabel: '100g', price: 15, category: 'store' },
      { key: 'pepper', nameEn: 'Black pepper', nameTa: 'மிளகு', qtyLabel: '25g', price: 25, category: 'store' },
      { key: 'cumin', nameEn: 'Cumin', nameTa: 'சீரகம்', qtyLabel: '25g', price: 25, category: 'store' },
      { key: 'dry-ginger', nameEn: 'Dry ginger', nameTa: 'சுக்கு', qtyLabel: '25g', price: 20, category: 'store' },
      { key: 'fennel', nameEn: 'Fennel', nameTa: 'சோம்பு', qtyLabel: '25g', price: 15, category: 'store' },
      { key: 'mustard', nameEn: 'Mustard', nameTa: 'கடுகு', qtyLabel: '50g', price: 10, category: 'store' },
      { key: 'fenugreek', nameEn: 'Fenugreek', nameTa: 'வெந்தயம்', qtyLabel: '50g', price: 10, category: 'store' },
      { key: 'asafoetida', nameEn: 'Asafoetida (Small)', nameTa: 'பெருங்காயம் (சின்னது)', qtyLabel: '1 piece', price: 16, category: 'store', isAsafoetida: true, asafoetidaId: 'small' },
      { key: 'curry-masala', nameEn: 'Curry masala spices', nameTa: 'கறிமசாலா', qtyLabel: '1 pkt', price: 10, category: 'store' },
      { key: 'grinding', nameEn: 'Grinding charge', nameTa: 'அரவை கூலி', qtyLabel: '1 kg', price: 50, category: 'mill' },
    ],
  },
  {
    id: 'one',
    titleEn: '1 kg Kit',
    titleTa: '1 கிலோ கிட்',
    shortcut: 'Alt+2',
    chilliWeightKg: 1,
    items: [
      {
        key: 'red-chilli',
        nameEn: 'Red chilli',
        nameTa: 'மிளகாய்',
        qtyLabel: '1 kg',
        price: 0,
        category: 'store',
        isDynamicChilli: true,
        chilliWeightKg: 1,
      },
      { key: 'coriander', nameEn: 'Coriander seeds', nameTa: 'தனியா', qtyLabel: '1 kg', price: 250, category: 'store' },
      { key: 'turmeric', nameEn: 'Turmeric', nameTa: 'மஞ்சள்', qtyLabel: '150g', price: 75, category: 'store' },
      { key: 'toor-dal', nameEn: 'Toor dal', nameTa: 'து. பருப்பு', qtyLabel: '200g', price: 40, category: 'store' },
      { key: 'chana-dal', nameEn: 'Chana dal', nameTa: 'க. பருப்பு', qtyLabel: '100g', price: 15, category: 'store' },
      { key: 'pepper', nameEn: 'Black pepper', nameTa: 'மிளகு', qtyLabel: '50g', price: 50, category: 'store' },
      { key: 'cumin', nameEn: 'Cumin', nameTa: 'சீரகம்', qtyLabel: '50g', price: 45, category: 'store' },
      { key: 'dry-ginger', nameEn: 'Dry ginger', nameTa: 'சுக்கு', qtyLabel: '50g', price: 40, category: 'store' },
      { key: 'fennel', nameEn: 'Fennel', nameTa: 'சோம்பு', qtyLabel: '50g', price: 30, category: 'store' },
      { key: 'mustard', nameEn: 'Mustard', nameTa: 'கடுகு', qtyLabel: '50g', price: 10, category: 'store' },
      { key: 'fenugreek', nameEn: 'Fenugreek', nameTa: 'வெந்தயம்', qtyLabel: '50g', price: 10, category: 'store' },
      { key: 'asafoetida', nameEn: 'Asafoetida', nameTa: 'பெருங்காயம்', qtyLabel: '1 piece', price: 42, category: 'store', isAsafoetida: true, asafoetidaId: 'medium' },
      { key: 'curry-masala', nameEn: 'Curry masala spices', nameTa: 'கறிமசாலா', qtyLabel: '2 pkt', price: 20, category: 'store' },
      { key: 'grinding', nameEn: 'Grinding charge', nameTa: 'அரவை கூலி', qtyLabel: '2 kg', price: 100, category: 'mill' },
    ],
  },
  {
    id: 'two',
    titleEn: '2 kg Kit',
    titleTa: '2 கிலோ கிட்',
    shortcut: 'Alt+3',
    chilliWeightKg: 2,
    items: [
      {
        key: 'red-chilli',
        nameEn: 'Red chilli',
        nameTa: 'மிளகாய்',
        qtyLabel: '2 kg',
        price: 0,
        category: 'store',
        isDynamicChilli: true,
        chilliWeightKg: 2,
      },
      { key: 'coriander', nameEn: 'Coriander seeds', nameTa: 'தனியா', qtyLabel: '2 kg', price: 500, category: 'store' },
      { key: 'turmeric', nameEn: 'Turmeric', nameTa: 'மஞ்சள்', qtyLabel: '300g', price: 150, category: 'store' },
      { key: 'toor-dal', nameEn: 'Toor dal', nameTa: 'து. பருப்பு', qtyLabel: '300g', price: 60, category: 'store' },
      { key: 'chana-dal', nameEn: 'Chana dal', nameTa: 'க. பருப்பு', qtyLabel: '200g', price: 30, category: 'store' },
      { key: 'pepper', nameEn: 'Black pepper', nameTa: 'மிளகு', qtyLabel: '100g', price: 100, category: 'store' },
      { key: 'cumin', nameEn: 'Cumin', nameTa: 'சீரகம்', qtyLabel: '100g', price: 90, category: 'store' },
      { key: 'dry-ginger', nameEn: 'Dry ginger', nameTa: 'சுக்கு', qtyLabel: '100g', price: 80, category: 'store' },
      { key: 'fennel', nameEn: 'Fennel', nameTa: 'சோம்பு', qtyLabel: '100g', price: 60, category: 'store' },
      { key: 'mustard', nameEn: 'Mustard', nameTa: 'கடுகு', qtyLabel: '100g', price: 20, category: 'store' },
      { key: 'fenugreek', nameEn: 'Fenugreek', nameTa: 'வெந்தயம்', qtyLabel: '100g', price: 20, category: 'store' },
      { key: 'asafoetida', nameEn: 'Asafoetida (Big)', nameTa: 'பெருங்காயம் (பெரியது)', qtyLabel: '1 piece', price: 100, category: 'store', isAsafoetida: true, asafoetidaId: 'big' },
      { key: 'curry-masala', nameEn: 'Curry masala spices', nameTa: 'கறிமசாலா', qtyLabel: '2 pkt', price: 20, category: 'store' },
      { key: 'grinding', nameEn: 'Grinding charge', nameTa: 'அரவை கூலி', qtyLabel: '4 kg', price: 200, category: 'mill' },
    ],
  },
];

export interface MillRateOption {
  id: 'chilli-powder' | 'seeyakai' | 'mavu';
  nameEn: string;
  nameTa: string;
  ratePerKg: number;
  descTa: string;
}

export const MILL_RATES: MillRateOption[] = [
  { id: 'chilli-powder', nameEn: 'Chilli powder', nameTa: 'மிளகாய் தூள்', ratePerKg: 50, descTa: 'மிளகாய் / மசாலா அரவை' },
  { id: 'seeyakai', nameEn: 'Seeyakai', nameTa: 'சீயக்காய்', ratePerKg: 125, descTa: 'சீயக்காய் அரவை' },
  { id: 'mavu', nameEn: 'Mavu / Flour', nameTa: 'மாவு', ratePerKg: 20, descTa: 'அரிசி / கோதுமை / ராகி' },
];

export interface QuickExtraItem {
  id: string;
  nameEn: string;
  nameTa: string;
  qtyLabel: string;
  price: number;
  category: ItemCategory;
  isAsafoetida?: boolean;
  asafoetidaId?: AsafoetidaOption['id'];
}

export const QUICK_EXTRAS: QuickExtraItem[] = [
  { id: 'coriander-1kg', nameEn: 'Coriander seeds', nameTa: 'தனியா', qtyLabel: '1 kg', price: 250, category: 'store' },
  { id: 'turmeric-100', nameEn: 'Turmeric', nameTa: 'மஞ்சள்', qtyLabel: '100g', price: 50, category: 'store' },
  { id: 'asafoetida-sm', nameEn: 'Asafoetida (Small)', nameTa: 'பெருங்காயம் (சின்னது)', qtyLabel: '1 piece', price: 16, category: 'store', isAsafoetida: true, asafoetidaId: 'small' },
  { id: 'curry-masala-1', nameEn: 'Curry masala spices', nameTa: 'கறிமசாலா', qtyLabel: '1 pkt', price: 10, category: 'store' },
  { id: 'pepper-50', nameEn: 'Black pepper', nameTa: 'மிளகு', qtyLabel: '50g', price: 50, category: 'store' },
  { id: 'cumin-50', nameEn: 'Cumin', nameTa: 'சீரகம்', qtyLabel: '50g', price: 45, category: 'store' },
];

export const MILL_WEIGHT_PRESETS = [0.5, 1, 1.5, 2, 2.5, 3, 5];

export function computeKitTotals(kit: MasalaKit, chilliRatePerKg: number) {
  let storeTotal = 0;
  let millTotal = 0;
  for (const item of kit.items) {
    const amount = item.isDynamicChilli
      ? Math.round((item.chilliWeightKg ?? 0) * chilliRatePerKg)
      : item.price;
    if (item.category === 'mill') {
      millTotal += amount;
    } else {
      storeTotal += amount;
    }
  }
  return {
    storeTotal,
    millTotal,
    grandTotal: storeTotal + millTotal,
  };
}

export const PAYMENT_MODE_LABELS: Record<PaymentMode, { en: string; ta: string }> = {
  cash: { en: 'Cash', ta: 'ரொக்கம்' },
  upi: { en: 'UPI / GPay', ta: 'யுபிஐ / ஜிபே' },
  credit: { en: 'Credit', ta: 'பற்று' },
};
