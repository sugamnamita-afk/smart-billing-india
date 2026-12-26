import type {
  BillingMode,
  BusinessProfile,
  CalculatedLineItem,
  DraftInvoiceItem,
  GstRate,
  IndianState,
  Invoice,
  InvoiceTotals,
  SupplyType,
  TaxBreakdownRow,
} from '../types';

export const INDIAN_STATES: IndianState[] = [
  {name: 'Andhra Pradesh', code: '37'},
  {name: 'Arunachal Pradesh', code: '12'},
  {name: 'Assam', code: '18'},
  {name: 'Bihar', code: '10'},
  {name: 'Chhattisgarh', code: '22'},
  {name: 'Delhi', code: '07'},
  {name: 'Goa', code: '30'},
  {name: 'Gujarat', code: '24'},
  {name: 'Haryana', code: '06'},
  {name: 'Himachal Pradesh', code: '02'},
  {name: 'Jammu & Kashmir', code: '01'},
  {name: 'Jharkhand', code: '20'},
  {name: 'Karnataka', code: '29'},
  {name: 'Kerala', code: '32'},
  {name: 'Madhya Pradesh', code: '23'},
  {name: 'Maharashtra', code: '27'},
  {name: 'Manipur', code: '14'},
  {name: 'Meghalaya', code: '17'},
  {name: 'Mizoram', code: '15'},
  {name: 'Nagaland', code: '13'},
  {name: 'Odisha', code: '21'},
  {name: 'Puducherry', code: '34'},
  {name: 'Punjab', code: '03'},
  {name: 'Rajasthan', code: '08'},
  {name: 'Sikkim', code: '11'},
  {name: 'Tamil Nadu', code: '33'},
  {name: 'Telangana', code: '36'},
  {name: 'Tripura', code: '16'},
  {name: 'Uttar Pradesh', code: '09'},
  {name: 'Uttarakhand', code: '05'},
  {name: 'West Bengal', code: '19'},
];

export const UNIT_OPTIONS = ['Nos', 'Kg', 'Litre', 'Box', 'Packet'];

export function getStateCode(stateName: string): string {
  const match = INDIAN_STATES.find(
    (s) => s.name.toLowerCase() === stateName.trim().toLowerCase(),
  );
  return match?.code ?? '';
}

/**
 * Exact 2-decimal rounding using integer paise scaling to avoid floating-point drift.
 */
export function round2(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.round((value + Math.sign(value) * Number.EPSILON) * 100) / 100;
}

const inrFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const inrWholeFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

export function formatINR(amount: number, showDecimals = true): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  return showDecimals ? inrFormatter.format(round2(safe)) : inrWholeFormatter.format(Math.round(safe));
}

export function formatDateIN(isoDate: string): string {
  if (!isoDate) return '';
  const parts = isoDate.split('-');
  if (parts.length === 3) {
    const year = Number(parts[0]);
    const month = Number(parts[1]) - 1;
    const day = Number(parts[2]);
    const d = new Date(year, month, day);
    if (!Number.isNaN(d.getTime())) {
      return d.toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      });
    }
  }
  const d = new Date(isoDate);
  if (Number.isNaN(d.getTime())) return isoDate;
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function getTodayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function detectSupplyType(businessState: string, customerState: string): SupplyType {
  if (!businessState || !customerState) return 'INTRA_STATE';
  return businessState.trim().toLowerCase() === customerState.trim().toLowerCase()
    ? 'INTRA_STATE'
    : 'INTER_STATE';
}

export function calculateInvoiceTotals(
  draftItems: DraftInvoiceItem[],
  billingMode: BillingMode,
  supplyType: SupplyType,
  applyRoundOff = true,
): InvoiceTotals {
  let subtotalPaise = 0;
  let cgstPaise = 0;
  let sgstPaise = 0;
  let igstPaise = 0;

  const breakdownMap = new Map<GstRate, TaxBreakdownRow>();

  const items: CalculatedLineItem[] = draftItems.map((item) => {
    const qty = Math.max(0, Number.isFinite(item.quantity) ? item.quantity : 0);
    const price = Math.max(0, Number.isFinite(item.unitPrice) ? item.unitPrice : 0);
    const taxableAmount = round2(qty * price);
    const taxablePaise = Math.round(taxableAmount * 100);

    let cgstRate = 0;
    let sgstRate = 0;
    let igstRate = 0;
    let cgstAmount = 0;
    let sgstAmount = 0;
    let igstAmount = 0;

    if (billingMode === 'GST' && item.gstRate > 0) {
      if (supplyType === 'INTRA_STATE') {
        cgstRate = item.gstRate / 2;
        sgstRate = item.gstRate / 2;
        cgstAmount = round2((taxableAmount * cgstRate) / 100);
        sgstAmount = round2((taxableAmount * sgstRate) / 100);
      } else {
        igstRate = item.gstRate;
        igstAmount = round2((taxableAmount * igstRate) / 100);
      }
    }

    const lineCgstPaise = Math.round(cgstAmount * 100);
    const lineSgstPaise = Math.round(sgstAmount * 100);
    const lineIgstPaise = Math.round(igstAmount * 100);
    const lineTaxPaise = lineCgstPaise + lineSgstPaise + lineIgstPaise;
    const taxAmount = lineTaxPaise / 100;
    const lineTotal = (taxablePaise + lineTaxPaise) / 100;

    subtotalPaise += taxablePaise;
    cgstPaise += lineCgstPaise;
    sgstPaise += lineSgstPaise;
    igstPaise += lineIgstPaise;

    if (billingMode === 'GST') {
      const existing = breakdownMap.get(item.gstRate);
      if (existing) {
        existing.taxableAmount = round2(existing.taxableAmount + taxableAmount);
        existing.cgstAmount = round2(existing.cgstAmount + cgstAmount);
        existing.sgstAmount = round2(existing.sgstAmount + sgstAmount);
        existing.igstAmount = round2(existing.igstAmount + igstAmount);
        existing.totalTax = round2(existing.totalTax + taxAmount);
      } else {
        breakdownMap.set(item.gstRate, {
          gstRate: item.gstRate,
          taxableAmount,
          cgstRate,
          cgstAmount,
          sgstRate,
          sgstAmount,
          igstRate,
          igstAmount,
          totalTax: taxAmount,
        });
      }
    }

    return {
      ...item,
      quantity: qty,
      unitPrice: price,
      taxableAmount,
      cgstRate,
      sgstRate,
      igstRate,
      cgstAmount,
      sgstAmount,
      igstAmount,
      taxAmount,
      lineTotal,
    };
  });

  const taxPaise = cgstPaise + sgstPaise + igstPaise;
  const rawTotalPaise = subtotalPaise + taxPaise;
  const grandTotalPaise = applyRoundOff ? Math.round(rawTotalPaise / 100) * 100 : rawTotalPaise;
  const roundOffPaise = grandTotalPaise - rawTotalPaise;

  const taxBreakdown = Array.from(breakdownMap.values()).sort((a, b) => a.gstRate - b.gstRate);

  return {
    items,
    subtotal: subtotalPaise / 100,
    cgstTotal: cgstPaise / 100,
    sgstTotal: sgstPaise / 100,
    igstTotal: igstPaise / 100,
    taxTotal: taxPaise / 100,
    rawTotal: rawTotalPaise / 100,
    roundOff: roundOffPaise / 100,
    grandTotal: grandTotalPaise / 100,
    taxBreakdown,
  };
}

export function generateNextInvoiceNumber(invoices: Invoice[], prefix = 'SBI'): string {
  const year = new Date().getFullYear();
  const cleanPrefix = (prefix || 'SBI').trim().toUpperCase().replace(/[^A-Z0-9-]/g, '') || 'SBI';
  const regex = new RegExp(`^${cleanPrefix}-${year}-(\\d+)$`);
  let maxSeq = 0;

  for (const inv of invoices) {
    const match = inv.invoiceNumber.match(regex);
    if (match) {
      const seq = Number.parseInt(match[1], 10);
      if (seq > maxSeq) maxSeq = seq;
    }
  }

  return `${cleanPrefix}-${year}-${String(maxSeq + 1).padStart(4, '0')}`;
}

export function getInvoiceBalance(invoice: Invoice): number {
  return round2(Math.max(0, invoice.grandTotal - invoice.paidAmount));
}

const ONES = [
  '',
  'One',
  'Two',
  'Three',
  'Four',
  'Five',
  'Six',
  'Seven',
  'Eight',
  'Nine',
  'Ten',
  'Eleven',
  'Twelve',
  'Thirteen',
  'Fourteen',
  'Fifteen',
  'Sixteen',
  'Seventeen',
  'Eighteen',
  'Nineteen',
];

const TENS = [
  '',
  '',
  'Twenty',
  'Thirty',
  'Forty',
  'Fifty',
  'Sixty',
  'Seventy',
  'Eighty',
  'Ninety',
];

function twoDigitsToWords(n: number): string {
  if (n < 20) return ONES[n];
  const t = Math.floor(n / 10);
  const o = n % 10;
  return o > 0 ? `${TENS[t]} ${ONES[o]}` : TENS[t];
}

function threeDigitsToWords(n: number): string {
  const h = Math.floor(n / 100);
  const rem = n % 100;
  const parts: string[] = [];
  if (h > 0) parts.push(`${ONES[h]} Hundred`);
  if (rem > 0) parts.push(twoDigitsToWords(rem));
  return parts.join(' ');
}

function integerToIndianWords(num: number): string {
  if (num === 0) return 'Zero';
  const parts: string[] = [];
  const crore = Math.floor(num / 10000000);
  const lakh = Math.floor((num % 10000000) / 100000);
  const thousand = Math.floor((num % 100000) / 1000);
  const rest = num % 1000;

  if (crore > 0) parts.push(`${integerToIndianWords(crore)} Crore`);
  if (lakh > 0) parts.push(`${twoDigitsToWords(lakh)} Lakh`);
  if (thousand > 0) parts.push(`${twoDigitsToWords(thousand)} Thousand`);
  if (rest > 0) parts.push(threeDigitsToWords(rest));

  return parts.join(' ');
}

export function amountInWordsINR(amount: number): string {
  const safe = round2(Math.max(0, Number.isFinite(amount) ? amount : 0));
  const totalPaise = Math.round(safe * 100);
  const rupees = Math.floor(totalPaise / 100);
  const paise = totalPaise % 100;

  const rupeeText = `${integerToIndianWords(rupees)} ${rupees === 1 ? 'Rupee' : 'Rupees'}`;
  if (paise > 0) {
    return `${rupeeText} and ${twoDigitsToWords(paise)} Paise Only`;
  }
  return `${rupeeText} Only`;
}

export function buildInvoiceShareText(invoice: Invoice, business: BusinessProfile): string {
  const modeLabel =
    invoice.billingMode === 'NON_GST'
      ? 'Non-GST Bill'
      : invoice.supplyType === 'INTRA_STATE'
        ? 'GST Invoice (Intra-State: CGST + SGST)'
        : 'GST Invoice (Inter-State: IGST)';

  const lines: string[] = [
    `*${business.name}*`,
    `Invoice: ${invoice.invoiceNumber}`,
    `Date: ${formatDateIN(invoice.date)}`,
    `Type: ${modeLabel}`,
    `Customer: ${invoice.customer.name}`,
    '',
    'Items:',
    ...invoice.items.map(
      (item, idx) =>
        `${idx + 1}. ${item.name} (${item.quantity} ${item.unit} x ${formatINR(item.unitPrice)}) = ${formatINR(item.lineTotal)}`,
    ),
    '',
    `Subtotal: ${formatINR(invoice.subtotal)}`,
  ];

  if (invoice.billingMode === 'GST') {
    if (invoice.supplyType === 'INTRA_STATE') {
      lines.push(`CGST: ${formatINR(invoice.cgstTotal)}`);
      lines.push(`SGST: ${formatINR(invoice.sgstTotal)}`);
    } else {
      lines.push(`IGST: ${formatINR(invoice.igstTotal)}`);
    }
  }

  if (invoice.roundOff !== 0) {
    lines.push(`Round Off: ${invoice.roundOff > 0 ? '+' : ''}${formatINR(invoice.roundOff)}`);
  }

  const balance = getInvoiceBalance(invoice);
  lines.push(`Grand Total: ${formatINR(invoice.grandTotal)}`);
  lines.push(`Paid: ${formatINR(invoice.paidAmount)} | Balance Due: ${formatINR(balance)}`);
  lines.push(`Status: ${invoice.paymentStatus}`);
  lines.push('', 'Note: Demo invoice created with Smart Billing India prototype.');

  return lines.join('\n');
}

export function createId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}
