export type GstRate = 0 | 5 | 12 | 18 | 28;

export const GST_RATES: GstRate[] = [0, 5, 12, 18, 28];

export type BillingMode = 'GST' | 'NON_GST';

export type SupplyType = 'INTRA_STATE' | 'INTER_STATE';

export type PaymentStatus = 'PAID' | 'PENDING' | 'PARTIAL';

export type ActiveTab =
  | 'dashboard'
  | 'invoices'
  | 'create'
  | 'payments'
  | 'customers'
  | 'products'
  | 'reports';

export type PaymentMethod = 'Cash' | 'UPI' | 'Bank Transfer' | 'Cheque';

export interface PaymentRecord {
  id: string;
  invoiceId: string;
  invoiceNumber: string;
  customerId: string;
  customerName: string;
  date: string;
  amount: number;
  method: PaymentMethod;
  referenceNumber?: string;
  notes?: string;
  createdAt: string;
}

export interface IndianState {
  name: string;
  code: string;
}

export interface BusinessProfile {
  name: string;
  ownerName: string;
  mobile: string;
  email: string;
  address: string;
  city: string;
  state: string;
  stateCode: string;
  gstin: string;
  invoicePrefix: string;
}

export type CustomerType = 'GST' | 'NON_GST';

export interface Customer {
  id: string;
  name: string;
  mobile: string;
  businessName?: string;
  address: string;
  state: string;
  gstin?: string;
  customerType: CustomerType;
  createdAt: string;
}

export interface Product {
  id: string;
  name: string;
  code: string;
  hsnCode?: string;
  price: number;
  purchasePrice?: number;
  gstRate: GstRate;
  stock: number;
  minStockLevel: number;
  unit: string;
  createdAt: string;
}

export interface DraftInvoiceItem {
  id: string;
  productId?: string;
  name: string;
  code: string;
  unit: string;
  quantity: number;
  unitPrice: number;
  gstRate: GstRate;
}

export interface CalculatedLineItem extends DraftInvoiceItem {
  taxableAmount: number;
  cgstRate: number;
  sgstRate: number;
  igstRate: number;
  cgstAmount: number;
  sgstAmount: number;
  igstAmount: number;
  taxAmount: number;
  lineTotal: number;
}

export interface TaxBreakdownRow {
  gstRate: GstRate;
  taxableAmount: number;
  cgstRate: number;
  cgstAmount: number;
  sgstRate: number;
  sgstAmount: number;
  igstRate: number;
  igstAmount: number;
  totalTax: number;
}

export interface InvoiceTotals {
  items: CalculatedLineItem[];
  subtotal: number;
  cgstTotal: number;
  sgstTotal: number;
  igstTotal: number;
  taxTotal: number;
  rawTotal: number;
  roundOff: number;
  grandTotal: number;
  taxBreakdown: TaxBreakdownRow[];
}

export interface CustomerSnapshot {
  id: string;
  name: string;
  mobile: string;
  address: string;
  state: string;
  gstin?: string;
}

export interface Invoice {
  id: string;
  invoiceNumber: string;
  date: string;
  customer: CustomerSnapshot;
  billingMode: BillingMode;
  supplyType: SupplyType;
  items: CalculatedLineItem[];
  subtotal: number;
  cgstTotal: number;
  sgstTotal: number;
  igstTotal: number;
  taxTotal: number;
  rawTotal: number;
  roundOff: number;
  grandTotal: number;
  applyRoundOff: boolean;
  taxBreakdown: TaxBreakdownRow[];
  paymentStatus: PaymentStatus;
  paidAmount: number;
  notes?: string;
  createdAt: string;
}
