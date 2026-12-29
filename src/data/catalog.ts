export type ItemCategory = 'store' | 'mill';
export type PaymentMode = 'cash' | 'upi' | 'credit';

export interface ShopInfo {
  nameEn: string;
  nameTa: string;
  address: string;
  phone: string;
  email: string;
  googleDriveUrl: string;
}

export const SHOP_INFO: ShopInfo = {
  nameEn: 'Vijay Store & Nithish Mavu Mill',
  nameTa: 'விஜய் ஸ்டோர் & நித்தீஷ் மாவு மில்',
  address: '161, SH58, Walajabad - 631605',
  phone: '9994915349',
  email: 'vijaystorewalajabad@gmail.com',
  googleDriveUrl: 'https://drive.google.com/drive/my-drive',
};

export const DEFAULT_CHILLI_RATE = 450;
export const ADMIN_DELETE_PASSWORD = '9944836332';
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

export interface MillSubItem {
  id: string;
  nameTa: string;
  nameEn: string;
}

export interface MillRateOption {
  id: 'chilli-powder' | 'seeyakai' | 'mavu' | 'mavu-special';
  nameEn: string;
  nameTa: string;
  ratePerKg: number;
  descTa: string;
  subItems?: MillSubItem[];
}

export const MILL_RATES: MillRateOption[] = [
  { id: 'chilli-powder', nameEn: 'Chilli powder', nameTa: 'மிளகாய் தூள்', ratePerKg: 50, descTa: 'மிளகாய் / மசாலா அரவை' },
  { id: 'seeyakai', nameEn: 'Seeyakai', nameTa: 'சீயக்காய்', ratePerKg: 125, descTa: 'சீயக்காய் அரவை' },
  {
    id: 'mavu',
    nameEn: 'Mavu / Flour',
    nameTa: 'மாவு (₹20)',
    ratePerKg: 20,
    descTa: 'அரிசி / கோதுமை / கேழ்வரகு / கம்பு / சோளம் / கடலை',
    subItems: [
      { id: 'arisi', nameTa: 'அரிசி மாவு', nameEn: 'Rice flour' },
      { id: 'kothumai', nameTa: 'கோதுமை மாவு', nameEn: 'Wheat flour' },
      { id: 'kelvaragu', nameTa: 'கேழ்வரகு மாவு', nameEn: 'Ragi flour' },
      { id: 'kambu', nameTa: 'கம்பு மாவு', nameEn: 'Kambu (Millet) flour' },
      { id: 'cholam', nameTa: 'சோள மாவு', nameEn: 'Cholam (Corn) flour' },
      { id: 'kadalai', nameTa: 'கடலை மாவு', nameEn: 'Kadalai (Gram) flour' },
    ],
  },
  {
    id: 'mavu-special',
    nameEn: 'Sathu / Eera Mavu',
    nameTa: 'சத்து / ஈர மாவு',
    ratePerKg: 25,
    descTa: 'சத்து மாவு / ஈர அரிசி மாவு',
    subItems: [
      { id: 'sathu', nameTa: 'சத்து மாவு', nameEn: 'Sathu mavu' },
      { id: 'eera-arisi', nameTa: 'ஈர அரிசி மாவு', nameEn: 'Eera rice flour' },
    ],
  },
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

export const SEEYAKAI_KITS: SeeyakaiKit[] = [
  {
    id: 's250',
    titleEn: '250g Seeyakai Kit',
    titleTa: '250 கி சியக்காய் கிட்',
    shortcut: 'Alt+4',
    items: [
      { key: 'seeyakai', nameEn: 'Seeyakai (Shikakai)', nameTa: 'சியக்காய்', qtyLabel: '250 g', price: 50, category: 'store' },
      { key: 'green-gram', nameEn: 'Green gram', nameTa: 'பச்சைபயறு', qtyLabel: '100 g', price: 20, category: 'store' },
      { key: 'fenugreek', nameEn: 'Fenugreek', nameTa: 'வெந்தயம்', qtyLabel: '100 g', price: 20, category: 'store' },
      { key: 'amla', nameEn: 'Dried Amla (Gooseberry)', nameTa: 'நெல்லிக்காய்', qtyLabel: '50 g', price: 15, category: 'store' },
      { key: 'soapnut', nameEn: 'Soapnut (Poovandikottai / Reetha)', nameTa: 'சோம்புகாய்', qtyLabel: '100 g', price: 30, category: 'store' },
      { key: 'avaram-poo', nameEn: "Tanner's Cassia Flower", nameTa: 'ஆவாரம்பூ', qtyLabel: '100 g', price: 30, category: 'store' },
      { key: 'hibiscus', nameEn: 'Hibiscus Flower', nameTa: 'செம்பருத்தி பூ', qtyLabel: '50 g', price: 35, category: 'store' },
      { key: 'arappu', nameEn: 'Usilampatti / Albizia Leaves (Arappu)', nameTa: 'அரப்பு இலை', qtyLabel: '100 g', price: 20, category: 'store' },
      { key: 'poolankilangu', nameEn: 'White Turmeric / Zedoary Root', nameTa: 'பூலான்கிழங்கு', qtyLabel: '50 g', price: 30, category: 'store' },
      { key: 'magilam-poo', nameEn: 'Bakula / Spanish Cherry Flower', nameTa: 'மகிழம்பூ', qtyLabel: '50 g', price: 20, category: 'store' },
      { key: 'henna', nameEn: 'Henna Leaves', nameTa: 'மருதாணி இலை', qtyLabel: '50 g', price: 35, category: 'store' },
      { key: 'orange-peel', nameEn: 'Dried Orange Peel', nameTa: 'ஆரஞ்சு தோல்', qtyLabel: '100 g', price: 15, category: 'store' },
      { key: 'marikolundhu', nameEn: 'Marjoram / Davana Herb', nameTa: 'மரிக்கொழுந்து', qtyLabel: '50 g', price: 20, category: 'store' },
      { key: 'vasambu', nameEn: 'Sweet Flag (Acorus calamus)', nameTa: 'வசம்பு', qtyLabel: '20 g', price: 20, category: 'store' },
      { key: 'korakilangu', nameEn: 'Nut Grass Root (Cyperus rotundus)', nameTa: 'கோரகிழங்கு', qtyLabel: '100 g', price: 15, category: 'store' },
      { key: 'karboga-arisi', nameEn: 'Babchi Seeds (Bakuchi)', nameTa: 'கார்போக அரிசி', qtyLabel: '100 g', price: 50, category: 'store' },
      { key: 'vetiver', nameEn: 'Vetiver Root', nameTa: 'வெட்டிவேர்', qtyLabel: '20 g', price: 20, category: 'store' },
      { key: 'grinding', nameEn: 'Grinding Charge', nameTa: 'அரவை கூலி', qtyLabel: '1 kg', price: 125, category: 'mill' },
    ],
  },
  {
    id: 's500',
    titleEn: '1/2 kg Seeyakai Kit',
    titleTa: '1/2 கிலோ சியக்காய் கிட்',
    shortcut: 'Alt+5',
    items: [
      { key: 'seeyakai', nameEn: 'Seeyakai (Shikakai)', nameTa: 'சியக்காய்', qtyLabel: '1/2 kg', price: 100, category: 'store' },
      { key: 'green-gram', nameEn: 'Green gram', nameTa: 'பச்சைபயறு', qtyLabel: '100 g', price: 20, category: 'store' },
      { key: 'fenugreek', nameEn: 'Fenugreek', nameTa: 'வெந்தயம்', qtyLabel: '100 g', price: 20, category: 'store' },
      { key: 'amla', nameEn: 'Dried Amla (Gooseberry)', nameTa: 'நெல்லிக்காய்', qtyLabel: '50 g', price: 15, category: 'store' },
      { key: 'soapnut', nameEn: 'Soapnut (Poovandikottai / Reetha)', nameTa: 'சோம்புகாய்', qtyLabel: '100 g', price: 30, category: 'store' },
      { key: 'avaram-poo', nameEn: "Tanner's Cassia Flower", nameTa: 'ஆவாரம்பூ', qtyLabel: '100 g', price: 30, category: 'store' },
      { key: 'hibiscus', nameEn: 'Hibiscus Flower', nameTa: 'செம்பருத்தி பூ', qtyLabel: '50 g', price: 35, category: 'store' },
      { key: 'arappu', nameEn: 'Usilampatti / Albizia Leaves (Arappu)', nameTa: 'அரப்பு இலை', qtyLabel: '100 g', price: 20, category: 'store' },
      { key: 'poolankilangu', nameEn: 'White Turmeric / Zedoary Root', nameTa: 'பூலான்கிழங்கு', qtyLabel: '50 g', price: 30, category: 'store' },
      { key: 'magilam-poo', nameEn: 'Bakula / Spanish Cherry Flower', nameTa: 'மகிழம்பூ', qtyLabel: '50 g', price: 20, category: 'store' },
      { key: 'henna', nameEn: 'Henna Leaves', nameTa: 'மருதாணி இலை', qtyLabel: '50 g', price: 35, category: 'store' },
      { key: 'orange-peel', nameEn: 'Dried Orange Peel', nameTa: 'ஆரஞ்சு தோல்', qtyLabel: '100 g', price: 15, category: 'store' },
      { key: 'marikolundhu', nameEn: 'Marjoram / Davana Herb', nameTa: 'மரிக்கொழுந்து', qtyLabel: '50 g', price: 20, category: 'store' },
      { key: 'vasambu', nameEn: 'Sweet Flag (Acorus calamus)', nameTa: 'வசம்பு', qtyLabel: '20 g', price: 20, category: 'store' },
      { key: 'korakilangu', nameEn: 'Nut Grass Root (Cyperus rotundus)', nameTa: 'கோரகிழங்கு', qtyLabel: '100 g', price: 15, category: 'store' },
      { key: 'karboga-arisi', nameEn: 'Babchi Seeds (Bakuchi)', nameTa: 'கார்போக அரிசி', qtyLabel: '100 g', price: 50, category: 'store' },
      { key: 'vetiver', nameEn: 'Vetiver Root', nameTa: 'வெட்டிவேர்', qtyLabel: '20 g', price: 20, category: 'store' },
      { key: 'grinding', nameEn: 'Grinding Charge', nameTa: 'அரவை கூலி', qtyLabel: '1 kg', price: 125, category: 'mill' },
    ],
  },
  {
    id: 's1000',
    titleEn: '1 kg Seeyakai Kit',
    titleTa: '1 கிலோ சியக்காய் கிட்',
    shortcut: 'Alt+6',
    items: [
      { key: 'seeyakai', nameEn: 'Seeyakai (Shikakai)', nameTa: 'சியக்காய்', qtyLabel: '1 kg', price: 200, category: 'store' },
      { key: 'green-gram', nameEn: 'Green gram', nameTa: 'பச்சைபயறு', qtyLabel: '200 g', price: 40, category: 'store' },
      { key: 'fenugreek', nameEn: 'Fenugreek', nameTa: 'வெந்தயம்', qtyLabel: '200 g', price: 40, category: 'store' },
      { key: 'amla', nameEn: 'Dried Amla (Gooseberry)', nameTa: 'நெல்லிக்காய்', qtyLabel: '100 g', price: 30, category: 'store' },
      { key: 'soapnut', nameEn: 'Soapnut (Poovandikottai / Reetha)', nameTa: 'சோம்புகாய்', qtyLabel: '200 g', price: 60, category: 'store' },
      { key: 'avaram-poo', nameEn: "Tanner's Cassia Flower", nameTa: 'ஆவாரம்பூ', qtyLabel: '200 g', price: 60, category: 'store' },
      { key: 'hibiscus', nameEn: 'Hibiscus Flower', nameTa: 'செம்பருத்தி பூ', qtyLabel: '100 g', price: 70, category: 'store' },
      { key: 'arappu', nameEn: 'Usilampatti / Albizia Leaves (Arappu)', nameTa: 'அரப்பு இலை', qtyLabel: '200 g', price: 40, category: 'store' },
      { key: 'poolankilangu', nameEn: 'White Turmeric / Zedoary Root', nameTa: 'பூலான்கிழங்கு', qtyLabel: '100 g', price: 30, category: 'store' },
      { key: 'magilam-poo', nameEn: 'Bakula / Spanish Cherry Flower', nameTa: 'மகிழம்பூ', qtyLabel: '100 g', price: 50, category: 'store' },
      { key: 'henna', nameEn: 'Henna Leaves', nameTa: 'மருதாணி இலை', qtyLabel: '100 g', price: 70, category: 'store' },
      { key: 'orange-peel', nameEn: 'Dried Orange Peel', nameTa: 'ஆரஞ்சு தோல்', qtyLabel: '100 g', price: 15, category: 'store' },
      { key: 'marikolundhu', nameEn: 'Marjoram / Davana Herb', nameTa: 'மரிக்கொழுந்து', qtyLabel: '50 g', price: 20, category: 'store' },
      { key: 'vasambu', nameEn: 'Sweet Flag (Acorus calamus)', nameTa: 'வசம்பு', qtyLabel: '20 g', price: 20, category: 'store' },
      { key: 'korakilangu', nameEn: 'Nut Grass Root (Cyperus rotundus)', nameTa: 'கோரகிழங்கு', qtyLabel: '100 g', price: 15, category: 'store' },
      { key: 'karboga-arisi', nameEn: 'Babchi Seeds (Bakuchi)', nameTa: 'கார்போக அரிசி', qtyLabel: '100 g', price: 50, category: 'store' },
      { key: 'vetiver', nameEn: 'Vetiver Root', nameTa: 'வெட்டிவேர்', qtyLabel: '20 g', price: 20, category: 'store' },
      { key: 'grinding', nameEn: 'Grinding Charge', nameTa: 'அரவை கூலி', qtyLabel: '2 kg', price: 240, category: 'mill' },
    ],
  },
];

export interface SeeyakaiKit {
  id: 's250' | 's500' | 's1000';
  titleEn: string;
  titleTa: string;
  shortcut: string;
  items: KitItemTemplate[];
}

export function computeSimpleKitTotals(kit: { items: KitItemTemplate[] }) {
  let storeTotal = 0;
  let millTotal = 0;
  for (const item of kit.items) {
    if (item.category === 'mill') {
      millTotal += item.price;
    } else {
      storeTotal += item.price;
    }
  }
  return {
    storeTotal,
    millTotal,
    grandTotal: storeTotal + millTotal,
  };
}

export interface ChilliPowderOption {
  id: 'p250' | 'p500' | 'p1000';
  nameEn: string;
  nameTa: string;
  qtyLabel: string;
  price: number;
}

export const CHILLI_POWDER_OPTIONS: ChilliPowderOption[] = [
  { id: 'p250', nameEn: 'Chilli Masala Powder', nameTa: 'மிளகாய் மசாலா தூள்', qtyLabel: '250 g', price: 75 },
  { id: 'p500', nameEn: 'Chilli Masala Powder', nameTa: 'மிளகாய் மசாலா தூள்', qtyLabel: '1/2 kg', price: 150 },
  { id: 'p1000', nameEn: 'Chilli Masala Powder', nameTa: 'மிளகாய் மசாலா தூள்', qtyLabel: '1 kg', price: 300 },
];

export interface CatalogPriceOverrides {
  kits?: Partial<Record<MasalaKit['id'], Record<string, number>>>;
  seeyakaiKits?: Partial<Record<SeeyakaiKit['id'], Record<string, number>>>;
  chilliPowder?: Partial<Record<ChilliPowderOption['id'], number>>;
  millRates?: Partial<Record<MillRateOption['id'], number>>;
  asafoetida?: Partial<Record<AsafoetidaOption['id'], number>>;
  chilliRateOptions?: number[];
}

export interface ResolvedCatalog {
  kits: MasalaKit[];
  seeyakaiKits: SeeyakaiKit[];
  chilliPowderOptions: ChilliPowderOption[];
  millRates: MillRateOption[];
  asafoetidaOptions: AsafoetidaOption[];
  chilliRateOptions: number[];
}

export function resolveCatalog(overrides: CatalogPriceOverrides | null): ResolvedCatalog {
  if (!overrides) {
    return {
      kits: MASALA_KITS,
      seeyakaiKits: SEEYAKAI_KITS,
      chilliPowderOptions: CHILLI_POWDER_OPTIONS,
      millRates: MILL_RATES,
      asafoetidaOptions: ASAFOETIDA_OPTIONS,
      chilliRateOptions: [...CHILLI_RATE_OPTIONS],
    };
  }

  const asafoetidaOptions = ASAFOETIDA_OPTIONS.map((opt) => {
    const custom = overrides.asafoetida?.[opt.id];
    return typeof custom === 'number' && Number.isFinite(custom) && custom >= 0
      ? { ...opt, price: Math.round(custom * 100) / 100 }
      : opt;
  });

  const kits = MASALA_KITS.map((kit) => {
    const kitOverrides = overrides.kits?.[kit.id];
    return {
      ...kit,
      items: kit.items.map((item) => {
        if (item.isDynamicChilli) return item;
        const custom = kitOverrides?.[item.key];
        if (typeof custom === 'number' && Number.isFinite(custom) && custom >= 0) {
          return { ...item, price: Math.round(custom * 100) / 100 };
        }
        if (item.isAsafoetida && item.asafoetidaId) {
          const matched = asafoetidaOptions.find((o) => o.id === item.asafoetidaId);
          if (matched) return { ...item, price: matched.price };
        }
        return item;
      }),
    };
  });

  const seeyakaiKits = SEEYAKAI_KITS.map((kit) => {
    const kitOverrides = overrides.seeyakaiKits?.[kit.id];
    if (!kitOverrides) return kit;
    return {
      ...kit,
      items: kit.items.map((item) => {
        const custom = kitOverrides[item.key];
        return typeof custom === 'number' && Number.isFinite(custom) && custom >= 0
          ? { ...item, price: Math.round(custom * 100) / 100 }
          : item;
      }),
    };
  });

  const millRates = MILL_RATES.map((rate) => {
    const custom = overrides.millRates?.[rate.id];
    return typeof custom === 'number' && Number.isFinite(custom) && custom >= 0
      ? { ...rate, ratePerKg: Math.round(custom * 100) / 100 }
      : rate;
  });

  const chilliPowderOptions = CHILLI_POWDER_OPTIONS.map((opt) => {
    const custom = overrides.chilliPowder?.[opt.id];
    return typeof custom === 'number' && Number.isFinite(custom) && custom >= 0
      ? { ...opt, price: Math.round(custom * 100) / 100 }
      : opt;
  });

  const rawChilli = overrides.chilliRateOptions;
  const cleanChilli =
    Array.isArray(rawChilli) && rawChilli.length > 0
      ? rawChilli.filter((n) => typeof n === 'number' && Number.isFinite(n) && n > 0).map((n) => Math.round(n))
      : [...CHILLI_RATE_OPTIONS];

  return {
    kits,
    seeyakaiKits,
    chilliPowderOptions,
    millRates,
    asafoetidaOptions,
    chilliRateOptions: cleanChilli.length > 0 ? cleanChilli : [...CHILLI_RATE_OPTIONS],
  };
}
