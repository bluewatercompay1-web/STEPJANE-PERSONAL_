export type SellerName = 'Stephany Ortiz' | 'Janeth Bejarano';

export type PartnerEmail =
  | 'stephanyortizcantos68@gmail.com'
  | 'janethbejarano210@gmail.com';

export type ProductCategory = 'Producto' | 'Combo';

export type PendingStatus = 'pending' | 'paid';

export type AppView =
  | 'dashboard'
  | 'receipts'
  | 'new-receipt'
  | 'pending'
  | 'products';

export const PARTNERS: ReadonlyArray<{
  name: SellerName;
  shortName: string;
  email: PartnerEmail;
  color: string;
  softBg: string;
  borderColor: string;
  textColor: string;
}> = [
  {
    name: 'Stephany Ortiz',
    shortName: 'Stephany',
    email: 'stephanyortizcantos68@gmail.com',
    color: '#BE123C',
    softBg: '#FFF1F2',
    borderColor: '#FECDD3',
    textColor: '#9F1239',
  },
  {
    name: 'Janeth Bejarano',
    shortName: 'Janeth',
    email: 'janethbejarano210@gmail.com',
    color: '#0F766E',
    softBg: '#F0FDFA',
    borderColor: '#99F6E4',
    textColor: '#115E59',
  },
] as const;

export const AUTHORIZED_EMAILS: ReadonlyArray<PartnerEmail> = [
  'stephanyortizcantos68@gmail.com',
  'janethbejarano210@gmail.com',
];

export const PAYMENT_METHODS: ReadonlyArray<string> = [
  'Banco Pichincha',
  'Banco Guayaquil',
  'Produbanco',
  'Banco Pacífico',
  'DeUna',
  'PayPhone',
  'Efectivo',
  'Otro banco / transferencia',
];

export const LIMITS = {
  NAME_MAX: 120,
  RECEIPT_NUMBER_MAX: 80,
  BANK_MAX: 100,
  CUSTOMER_NAME_MAX: 140,
  CEDULA_MAX: 30,
  URL_MAX: 500,
  NOTES_MAX: 400,
  ITEMS_MAX: 30,
  IMAGE_DATA_URL_MAX: 260000,
  PRICE_MAX: 100000,
  EXTRA_FEE_VALUE: 2,
} as const;

export interface OrderLineItem {
  productId: string;
  productName: string;
  category: ProductCategory;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
}

export interface Product {
  id: string;
  name: string;
  category: ProductCategory;
  price: number;
  active: boolean;
  createdByUid: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Receipt {
  id: string;
  receiptNumber: string;
  transferDate: string; // YYYY-MM-DD
  transferAmount: number;
  seller: SellerName;
  accountEmail: PartnerEmail;
  bankMethod: string;
  customerName: string;
  customerCedula: string;
  items: OrderLineItem[];
  subtotal: number;
  hasExtraFee: boolean;
  extraFee: number;
  totalAmount: number;
  proofUrl: string;
  hasProofImage: boolean;
  sourcePendingId: string;
  notes: string;
  createdByUid: string;
  createdByEmail: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ReceiptImage {
  id: string;
  dataUrl: string;
  mimeType: 'image/jpeg' | 'image/png' | 'image/webp';
  createdByUid: string;
  createdAt?: unknown;
}

export interface PendingPayment {
  id: string;
  orderDate: string; // YYYY-MM-DD
  seller: SellerName;
  customerName: string;
  customerCedula: string;
  items: OrderLineItem[];
  subtotal: number;
  hasExtraFee: boolean;
  extraFee: number;
  pendingAmount: number;
  status: PendingStatus;
  transferredReceiptId: string;
  notes: string;
  createdByUid: string;
  createdByEmail: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}
