import {useEffect, useMemo, useRef, useState} from 'react';
import {Minus, Plus, Search, Trash2, UserPlus, Check} from 'lucide-react';
import {
  GST_RATES,
  type BillingMode,
  type BusinessProfile,
  type Customer,
  type DraftInvoiceItem,
  type GstRate,
  type Invoice,
  type PaymentStatus,
  type Product,
  type SupplyType,
} from '../types';
import {
  amountInWordsINR,
  calculateInvoiceTotals,
  createId,
  detectSupplyType,
  formatINR,
  generateNextInvoiceNumber,
  getTodayISO,
  round2,
} from '../utils/billing';
import {ModalSheet} from './ModalSheet';

interface CreateInvoiceViewProps {
  business: BusinessProfile;
  customers: Customer[];
  products: Product[];
  invoices: Invoice[];
  onQuickAddCustomer: () => void;
  onSaveInvoice: (invoice: Invoice) => void;
  latestCreatedCustomerId?: string | null;
}

export function CreateInvoiceView({
  business,
  customers,
  products,
  invoices,
  onQuickAddCustomer,
  onSaveInvoice,
  latestCreatedCustomerId,
}: CreateInvoiceViewProps) {
  const defaultInvoiceNumber = useMemo(
    () => generateNextInvoiceNumber(invoices, business.invoicePrefix),
    [invoices, business.invoicePrefix],
  );

  const [invoiceNumber, setInvoiceNumber] = useState(defaultInvoiceNumber);
  const [date, setDate] = useState(getTodayISO());
  const [billingMode, setBillingMode] = useState<BillingMode>('GST');
  const [selectedCustomerId, setSelectedCustomerId] = useState<string>(
    latestCreatedCustomerId || customers[0]?.id || '',
  );
  const [supplyTypeOverride, setSupplyTypeOverride] = useState<SupplyType | null>(null);
  const [items, setItems] = useState<DraftInvoiceItem[]>([]);
  const [applyRoundOff, setApplyRoundOff] = useState(true);
  const [paymentStatus, setPaymentStatus] = useState<PaymentStatus>('PAID');
  const [partialPaid, setPartialPaid] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');

  // Product picker modal
  const [pickerOpen, setPickerOpen] = useState(false);
  const [pickerQuery, setPickerQuery] = useState('');

  // Custom item inline modal
  const [customOpen, setCustomOpen] = useState(false);
  const [customName, setCustomName] = useState('');
  const [customPrice, setCustomPrice] = useState('');
  const [customQty, setCustomQty] = useState('1');
  const [customUnit, setCustomUnit] = useState('pcs');
  const [customGst, setCustomGst] = useState<GstRate>(18);

  const prevLatestCustRef = useRef<string | null>(latestCreatedCustomerId ?? null);

  useEffect(() => {
    if (
      latestCreatedCustomerId &&
      latestCreatedCustomerId !== prevLatestCustRef.current &&
      customers.some((c) => c.id === latestCreatedCustomerId)
    ) {
      prevLatestCustRef.current = latestCreatedCustomerId;
      setSelectedCustomerId(latestCreatedCustomerId);
      setSupplyTypeOverride(null);
    }
  }, [latestCreatedCustomerId, customers]);

  const effectiveCustomerId = useMemo(() => {
    if (selectedCustomerId && customers.some((c) => c.id === selectedCustomerId)) {
      return selectedCustomerId;
    }
    if (latestCreatedCustomerId && customers.some((c) => c.id === latestCreatedCustomerId)) {
      return latestCreatedCustomerId;
    }
    return customers[0]?.id ?? '';
  }, [selectedCustomerId, latestCreatedCustomerId, customers]);

  const selectedCustomer = customers.find((c) => c.id === effectiveCustomerId) ?? null;

  const autoSupplyType: SupplyType = selectedCustomer
    ? detectSupplyType(business.state, selectedCustomer.state)
    : 'INTRA_STATE';

  const supplyType: SupplyType = supplyTypeOverride ?? autoSupplyType;

  const totals = useMemo(
    () => calculateInvoiceTotals(items, billingMode, supplyType, applyRoundOff),
    [items, billingMode, supplyType, applyRoundOff],
  );

  const filteredProducts = useMemo(() => {
    const q = pickerQuery.trim().toLowerCase();
    if (!q) return products;
    return products.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.code.toLowerCase().includes(q) ||
        String(p.gstRate).includes(q),
    );
  }, [products, pickerQuery]);

  const handleCustomerChange = (newId: string) => {
    setSelectedCustomerId(newId);
    setSupplyTypeOverride(null); // reset to auto-detect for new customer's state
    setError('');
  };

  const handleAddProduct = (product: Product) => {
    setItems((prev) => {
      const existing = prev.find((line) => line.productId === product.id);
      if (existing) {
        return prev.map((line) =>
          line.productId === product.id ? {...line, quantity: line.quantity + 1} : line,
        );
      }
      return [
        ...prev,
        {
          id: createId('line'),
          productId: product.id,
          name: product.name,
          code: product.code,
          unit: product.unit,
          quantity: 1,
          unitPrice: product.price,
          gstRate: product.gstRate,
        },
      ];
    });
    setError('');
  };

  const handleAddCustomItem = () => {
    const name = customName.trim();
    const price = Number.parseFloat(customPrice);
    const qty = Number.parseFloat(customQty);
    if (!name || !Number.isFinite(price) || price < 0 || !Number.isFinite(qty) || qty <= 0) {
      return;
    }
    setItems((prev) => [
      ...prev,
      {
        id: createId('custom'),
        name,
        code: 'CUSTOM',
        unit: customUnit.trim() || 'pcs',
        quantity: qty,
        unitPrice: round2(price),
        gstRate: customGst,
      },
    ]);
    setCustomName('');
    setCustomPrice('');
    setCustomQty('1');
    setCustomUnit('pcs');
    setCustomGst(18);
    setCustomOpen(false);
    setError('');
  };

  const updateLineQuantity = (lineId: string, nextQty: number) => {
    const safeQty = Math.max(0.01, Math.min(99999, round2(nextQty)));
    setItems((prev) => prev.map((line) => (line.id === lineId ? {...line, quantity: safeQty} : line)));
  };

  const updateLinePrice = (lineId: string, nextPrice: number) => {
    const safePrice = Math.max(0, round2(Number.isFinite(nextPrice) ? nextPrice : 0));
    setItems((prev) => prev.map((line) => (line.id === lineId ? {...line, unitPrice: safePrice} : line)));
  };

  const updateLineGst = (lineId: string, rate: GstRate) => {
    setItems((prev) => prev.map((line) => (line.id === lineId ? {...line, gstRate: rate} : line)));
  };

  const removeLine = (lineId: string) => {
    setItems((prev) => prev.filter((line) => line.id !== lineId));
  };

  const handleSubmit = () => {
    if (!selectedCustomer) {
      setError('Please select or add a customer before saving the invoice.');
      return;
    }
    if (items.length === 0) {
      setError('Please add at least one product to the invoice.');
      return;
    }
    if (!invoiceNumber.trim()) {
      setError('Please enter an invoice number.');
      return;
    }

    let paidAmount = 0;
    let finalStatus: PaymentStatus = paymentStatus;
    if (paymentStatus === 'PAID') {
      paidAmount = totals.grandTotal;
    } else if (paymentStatus === 'PENDING') {
      paidAmount = 0;
    } else {
      const parsed = round2(Number.parseFloat(partialPaid) || 0);
      if (parsed <= 0) {
        setError('Enter the partial amount received, or choose Pending.');
        return;
      }
      if (parsed >= totals.grandTotal) {
        paidAmount = totals.grandTotal;
        finalStatus = 'PAID';
      } else {
        paidAmount = parsed;
      }
    }

    const invoice: Invoice = {
      id: createId('inv'),
      invoiceNumber: invoiceNumber.trim().toUpperCase(),
      date,
      customer: {
        id: selectedCustomer.id,
        name: selectedCustomer.name,
        mobile: selectedCustomer.mobile,
        address: selectedCustomer.address,
        state: selectedCustomer.state,
        gstin: selectedCustomer.gstin,
      },
      billingMode,
      supplyType,
      items: totals.items,
      subtotal: totals.subtotal,
      cgstTotal: totals.cgstTotal,
      sgstTotal: totals.sgstTotal,
      igstTotal: totals.igstTotal,
      taxTotal: totals.taxTotal,
      rawTotal: totals.rawTotal,
      roundOff: totals.roundOff,
      grandTotal: totals.grandTotal,
      applyRoundOff,
      taxBreakdown: totals.taxBreakdown,
      paymentStatus: finalStatus,
      paidAmount,
      notes: notes.trim() || undefined,
      createdAt: new Date().toISOString(),
    };

    onSaveInvoice(invoice);
  };

  const getStockForProduct = (productId?: string) => {
    if (!productId) return null;
    return products.find((p) => p.id === productId)?.stock ?? null;
  };

  const partialBalance =
    paymentStatus === 'PARTIAL'
      ? round2(Math.max(0, totals.grandTotal - (Number.parseFloat(partialPaid) || 0)))
      : 0;

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#1B1530]">Create New Invoice</h1>
        <p className="text-sm text-[#5F5776] mt-0.5">
          Choose GST or Non-GST mode, pick a customer, and add products.
        </p>
      </div>

      {error && (
        <div
          role="alert"
          className="px-4 py-3 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-[#B91C1C] text-sm font-medium"
        >
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-start">
        {/* Left 2 columns: Builder Form */}
        <div className="lg:col-span-2 space-y-5">
          {/* Step 1: Billing Mode & Invoice Info */}
          <section className="bg-white border border-[#E7E3F3] rounded-2xl p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <h2 className="text-base font-semibold text-[#1B1530]">1. Bill Type & Details</h2>
              <div
                className="inline-flex p-1 bg-[#F2EFF9] rounded-xl w-full sm:w-auto"
                role="radiogroup"
                aria-label="Billing mode"
              >
                <button
                  type="button"
                  role="radio"
                  aria-checked={billingMode === 'GST'}
                  onClick={() => setBillingMode('GST')}
                  className={`flex-1 sm:flex-none min-h-[38px] px-4 py-1.5 rounded-lg text-sm font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                    billingMode === 'GST'
                      ? 'bg-[#5B21B6] text-white'
                      : 'text-[#5F5776] hover:text-[#1B1530]'
                  }`}
                >
                  GST Invoice
                </button>
                <button
                  type="button"
                  role="radio"
                  aria-checked={billingMode === 'NON_GST'}
                  onClick={() => setBillingMode('NON_GST')}
                  className={`flex-1 sm:flex-none min-h-[38px] px-4 py-1.5 rounded-lg text-sm font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                    billingMode === 'NON_GST'
                      ? 'bg-[#5B21B6] text-white'
                      : 'text-[#5F5776] hover:text-[#1B1530]'
                  }`}
                >
                  Non-GST Bill
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="inv-num" className="block text-xs font-medium text-[#5F5776] mb-1.5">
                  Invoice Number
                </label>
                <input
                  id="inv-num"
                  type="text"
                  value={invoiceNumber}
                  onChange={(e) => setInvoiceNumber(e.target.value.toUpperCase())}
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[#E7E3F3] font-mono text-sm text-[#1B1530] focus:border-[#5B21B6] outline-none"
                />
              </div>
              <div>
                <label htmlFor="inv-date" className="block text-xs font-medium text-[#5F5776] mb-1.5">
                  Invoice Date
                </label>
                <input
                  id="inv-date"
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[#E7E3F3] text-sm text-[#1B1530] focus:border-[#5B21B6] outline-none"
                />
              </div>
            </div>

            {billingMode === 'GST' ? (
              <div className="pt-3 border-t border-[#E7E3F3] space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-medium text-[#5F5776]">
                    Transaction Type (Supply)
                  </span>
                  {selectedCustomer && (
                    <span className="text-xs text-[#787091]">
                      Seller: {business.state} · Buyer: {selectedCustomer.state}
                    </span>
                  )}
                </div>
                <div
                  className="grid grid-cols-1 sm:grid-cols-2 gap-2.5"
                  role="radiogroup"
                  aria-label="GST supply type"
                >
                  <button
                    type="button"
                    role="radio"
                    aria-checked={supplyType === 'INTRA_STATE'}
                    onClick={() => setSupplyTypeOverride('INTRA_STATE')}
                    className={`min-h-[48px] px-4 py-2.5 rounded-xl border text-left transition-colors cursor-pointer ${
                      supplyType === 'INTRA_STATE'
                        ? 'border-[#5B21B6] bg-[#F5F2FF] text-[#3B0764]'
                        : 'border-[#E7E3F3] bg-white text-[#5F5776] hover:bg-[#F8F7FC]'
                    }`}
                  >
                    <p className="text-sm font-semibold">Intra-State (CGST + SGST)</p>
                    <p className="text-xs opacity-80">Same state · GST split equally 50/50</p>
                  </button>
                  <button
                    type="button"
                    role="radio"
                    aria-checked={supplyType === 'INTER_STATE'}
                    onClick={() => setSupplyTypeOverride('INTER_STATE')}
                    className={`min-h-[48px] px-4 py-2.5 rounded-xl border text-left transition-colors cursor-pointer ${
                      supplyType === 'INTER_STATE'
                        ? 'border-[#5B21B6] bg-[#F5F2FF] text-[#3B0764]'
                        : 'border-[#E7E3F3] bg-white text-[#5F5776] hover:bg-[#F8F7FC]'
                    }`}
                  >
                    <p className="text-sm font-semibold">Inter-State (IGST)</p>
                    <p className="text-xs opacity-80">Different state · Full GST as IGST</p>
                  </button>
                </div>
              </div>
            ) : (
              <div className="pt-3 border-t border-[#E7E3F3]">
                <p className="text-xs text-[#5F5776]">
                  Non-GST mode generates a plain bill without any CGST, SGST, or IGST charges.
                </p>
              </div>
            )}
          </section>

          {/* Step 2: Customer */}
          <section className="bg-white border border-[#E7E3F3] rounded-2xl p-5 space-y-3.5">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-base font-semibold text-[#1B1530]">2. Customer</h2>
              <button
                type="button"
                onClick={onQuickAddCustomer}
                className="inline-flex items-center gap-1.5 min-h-[38px] px-3 rounded-lg bg-[#F5F2FF] hover:bg-[#ECE5FF] text-[#5B21B6] text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer"
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span>Add Customer</span>
              </button>
            </div>

            {customers.length === 0 ? (
              <p className="text-sm text-[#787091]">
                No customers saved yet. Click Add Customer above to create one.
              </p>
            ) : (
              <>
                <select
                  aria-label="Select Customer"
                  value={effectiveCustomerId}
                  onChange={(e) => handleCustomerChange(e.target.value)}
                  className="w-full min-h-[46px] px-3.5 py-2.5 rounded-xl border border-[#E7E3F3] bg-white text-sm font-medium text-[#1B1530] focus:border-[#5B21B6] outline-none"
                >
                  {customers.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} — {c.state} ({c.mobile})
                    </option>
                  ))}
                </select>

                {selectedCustomer && (
                  <div className="text-xs text-[#5F5776] space-y-0.5 pt-1">
                    <p>{selectedCustomer.address}</p>
                    <p className="font-mono">
                      Mobile: +91 {selectedCustomer.mobile}
                      {selectedCustomer.gstin ? ` · GSTIN: ${selectedCustomer.gstin}` : ' · Unregistered (No GSTIN)'}
                    </p>
                  </div>
                )}
              </>
            )}
          </section>

          {/* Step 3: Products */}
          <section className="bg-white border border-[#E7E3F3] rounded-2xl overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 border-b border-[#E7E3F3]">
              <div>
                <h2 className="text-base font-semibold text-[#1B1530]">3. Products</h2>
                <p className="text-xs text-[#787091] tabular-nums">
                  {items.length} {items.length === 1 ? 'item' : 'items'} added
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setCustomOpen(true)}
                  className="min-h-[40px] px-3.5 rounded-xl bg-[#F2EFF9] hover:bg-[#E7E3F3] text-[#1B1530] text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer"
                >
                  + Custom Item
                </button>
                <button
                  type="button"
                  onClick={() => setPickerOpen(true)}
                  className="inline-flex items-center gap-1.5 min-h-[40px] px-4 rounded-xl bg-[#5B21B6] hover:bg-[#4C1D95] text-white text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add Product</span>
                </button>
              </div>
            </div>

            {totals.items.length === 0 ? (
              <div className="px-6 py-10 text-center">
                <p className="text-sm font-medium text-[#1B1530]">Your bill is empty</p>
                <p className="text-xs text-[#787091] mt-1">
                  Tap Add Product to pick items from your catalog.
                </p>
                <button
                  type="button"
                  onClick={() => setPickerOpen(true)}
                  className="mt-4 inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded-xl bg-[#F5F2FF] hover:bg-[#ECE5FF] text-[#5B21B6] text-sm font-semibold transition-colors cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Browse Catalog</span>
                </button>
              </div>
            ) : (
              <div className="divide-y divide-[#E7E3F3]">
                {totals.items.map((line) => {
                  const availStock = getStockForProduct(line.productId);
                  const overStock = availStock !== null && line.quantity > availStock;
                  return (
                    <div key={line.id} className="p-4 sm:px-5 space-y-3">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-[#1B1530]">{line.name}</p>
                          <p className="text-xs text-[#787091] mt-0.5 tabular-nums">
                            <span className="font-mono">{line.code}</span>
                            {' · '}
                            <span>Per {line.unit}</span>
                            {availStock !== null && (
                              <>
                                {' · '}
                                <span className={overStock ? 'text-[#B91C1C] font-medium' : ''}>
                                  In stock: {availStock}
                                </span>
                              </>
                            )}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => removeLine(line.id)}
                          aria-label={`Remove ${line.name}`}
                          className="min-h-[38px] min-w-[38px] -mr-1 -mt-1 flex items-center justify-center rounded-lg text-[#787091] hover:text-[#B91C1C] hover:bg-[#FEF2F2] transition-colors cursor-pointer shrink-0"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>

                      <div className="flex flex-wrap items-end justify-between gap-3">
                        {/* Quantity Stepper */}
                        <div>
                          <label className="block text-[11px] font-medium text-[#787091] mb-1">
                            Quantity
                          </label>
                          <div className="inline-flex items-center border border-[#E7E3F3] rounded-xl overflow-hidden bg-white">
                            <button
                              type="button"
                              onClick={() => updateLineQuantity(line.id, Math.max(1, line.quantity - 1))}
                              aria-label={`Decrease quantity for ${line.name}`}
                              className="min-h-[40px] min-w-[40px] flex items-center justify-center text-[#5F5776] hover:bg-[#F2EFF9] transition-colors cursor-pointer"
                            >
                              <Minus className="w-4 h-4" />
                            </button>
                            <input
                              type="number"
                              inputMode="decimal"
                              min="0.01"
                              step="1"
                              aria-label={`Quantity for ${line.name}`}
                              value={line.quantity}
                              onChange={(e) => {
                                const val = Number.parseFloat(e.target.value);
                                if (Number.isFinite(val) && val > 0) {
                                  updateLineQuantity(line.id, val);
                                }
                              }}
                              className="w-14 text-center font-mono tabular-nums text-sm font-semibold text-[#1B1530] outline-none py-2"
                            />
                            <button
                              type="button"
                              onClick={() => updateLineQuantity(line.id, line.quantity + 1)}
                              aria-label={`Increase quantity for ${line.name}`}
                              className="min-h-[40px] min-w-[40px] flex items-center justify-center text-[#5F5776] hover:bg-[#F2EFF9] transition-colors cursor-pointer"
                            >
                              <Plus className="w-4 h-4" />
                            </button>
                          </div>
                        </div>

                        {/* Unit Price */}
                        <div className="w-28">
                          <label className="block text-[11px] font-medium text-[#787091] mb-1">
                            Rate (₹)
                          </label>
                          <input
                            type="number"
                            inputMode="decimal"
                            min="0"
                            step="0.01"
                            value={line.unitPrice}
                            onChange={(e) => updateLinePrice(line.id, Number.parseFloat(e.target.value))}
                            className="w-full min-h-[40px] px-2.5 py-2 rounded-xl border border-[#E7E3F3] font-mono tabular-nums text-sm text-[#1B1530] focus:border-[#5B21B6] outline-none"
                          />
                        </div>

                        {/* GST Rate selector (when GST mode) */}
                        {billingMode === 'GST' && (
                          <div className="w-24">
                            <label className="block text-[11px] font-medium text-[#787091] mb-1">
                              GST %
                            </label>
                            <select
                              value={line.gstRate}
                              onChange={(e) =>
                                updateLineGst(line.id, Number(e.target.value) as GstRate)
                              }
                              className="w-full min-h-[40px] px-2 py-2 rounded-xl border border-[#E7E3F3] bg-white font-mono text-sm text-[#1B1530] focus:border-[#5B21B6] outline-none"
                            >
                              {GST_RATES.map((rate) => (
                                <option key={rate} value={rate}>
                                  {rate}%
                                </option>
                              ))}
                            </select>
                          </div>
                        )}

                        {/* Line Total */}
                        <div className="text-right ml-auto">
                          <p className="text-[11px] font-medium text-[#787091]">
                            {billingMode === 'GST'
                              ? `Tax ${formatINR(line.taxAmount)}`
                              : 'Amount'}
                          </p>
                          <p className="font-mono tabular-nums text-base font-semibold text-[#1B1530] mt-1">
                            {formatINR(line.lineTotal)}
                          </p>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Step 4: Payment & Notes */}
          <section className="bg-white border border-[#E7E3F3] rounded-2xl p-5 space-y-4">
            <h2 className="text-base font-semibold text-[#1B1530]">4. Payment Status & Notes</h2>
            <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="Payment status">
              {(['PAID', 'PENDING', 'PARTIAL'] as PaymentStatus[]).map((status) => {
                const active = paymentStatus === status;
                const label = status === 'PAID' ? 'Paid' : status === 'PENDING' ? 'Pending' : 'Partial';
                return (
                  <button
                    key={status}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => setPaymentStatus(status)}
                    className={`min-h-[44px] rounded-xl text-sm font-semibold transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#5B21B6] text-white'
                        : 'bg-[#F2EFF9] text-[#5F5776] hover:text-[#1B1530]'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>

            {paymentStatus === 'PARTIAL' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <div>
                  <label
                    htmlFor="partial-paid"
                    className="block text-xs font-medium text-[#5F5776] mb-1.5"
                  >
                    Amount Received (INR ₹)
                  </label>
                  <input
                    id="partial-paid"
                    type="number"
                    inputMode="decimal"
                    min="0"
                    step="0.01"
                    value={partialPaid}
                    onChange={(e) => setPartialPaid(e.target.value)}
                    placeholder="0.00"
                    className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[#E7E3F3] font-mono tabular-nums text-sm text-[#1B1530] focus:border-[#5B21B6] outline-none"
                  />
                </div>
                <div className="flex flex-col justify-center">
                  <p className="text-xs text-[#787091]">Remaining Balance</p>
                  <p className="font-mono tabular-nums text-base font-semibold text-[#B45309] mt-0.5">
                    {formatINR(partialBalance)}
                  </p>
                </div>
              </div>
            )}

            <div>
              <label htmlFor="inv-notes" className="block text-xs font-medium text-[#5F5776] mb-1.5">
                Notes / Terms <span className="text-[#787091]">(Optional)</span>
              </label>
              <input
                id="inv-notes"
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="e.g., Thank you for your business. Payment due in 15 days."
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[#E7E3F3] text-sm text-[#1B1530] placeholder:text-[#787091] focus:border-[#5B21B6] outline-none"
              />
            </div>
          </section>
        </div>

        {/* Right Column: Live Summary */}
        <aside className="lg:sticky lg:top-20 bg-white border border-[#E7E3F3] rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#E7E3F3]">
            <h2 className="text-base font-semibold text-[#1B1530]">Bill Summary</h2>
            <span className="text-xs font-medium text-[#5B21B6]">
              {billingMode === 'NON_GST'
                ? 'Non-GST'
                : supplyType === 'INTRA_STATE'
                  ? 'CGST + SGST'
                  : 'IGST'}
            </span>
          </div>

          <div className="space-y-2.5 text-sm">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[#5F5776]">Subtotal</span>
              <span className="font-mono tabular-nums font-medium text-[#1B1530]">
                {formatINR(totals.subtotal)}
              </span>
            </div>

            {billingMode === 'GST' && (
              <>
                {supplyType === 'INTRA_STATE' ? (
                  <>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[#5F5776]">CGST</span>
                      <span className="font-mono tabular-nums text-[#1B1530]">
                        {formatINR(totals.cgstTotal)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[#5F5776]">SGST</span>
                      <span className="font-mono tabular-nums text-[#1B1530]">
                        {formatINR(totals.sgstTotal)}
                      </span>
                    </div>
                  </>
                ) : (
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[#5F5776]">IGST</span>
                    <span className="font-mono tabular-nums text-[#1B1530]">
                      {formatINR(totals.igstTotal)}
                    </span>
                  </div>
                )}

                {totals.taxBreakdown.length > 0 && (
                  <div className="pt-2 border-t border-dashed border-[#E7E3F3] space-y-1">
                    {totals.taxBreakdown.map((row) => (
                      <div
                        key={row.gstRate}
                        className="flex items-center justify-between text-xs text-[#787091] tabular-nums"
                      >
                        <span>
                          {row.gstRate}% on {formatINR(row.taxableAmount)}
                        </span>
                        <span className="font-mono">{formatINR(row.totalTax)}</span>
                      </div>
                    ))}
                  </div>
                )}
              </>
            )}

            <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#E7E3F3]">
              <label className="inline-flex items-center gap-2 text-xs text-[#5F5776] cursor-pointer">
                <input
                  type="checkbox"
                  checked={applyRoundOff}
                  onChange={(e) => setApplyRoundOff(e.target.checked)}
                  className="w-4 h-4 accent-[#5B21B6] rounded"
                />
                <span>Round Off (nearest ₹)</span>
              </label>
              <span className="font-mono tabular-nums text-xs text-[#5F5776]">
                {totals.roundOff > 0 ? '+' : ''}
                {formatINR(totals.roundOff)}
              </span>
            </div>
          </div>

          <div className="pt-3.5 border-t border-[#E7E3F3] space-y-1">
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-sm font-semibold text-[#1B1530]">Grand Total</span>
              <span className="font-mono tabular-nums text-2xl font-bold text-[#5B21B6]">
                {formatINR(totals.grandTotal)}
              </span>
            </div>
            {totals.grandTotal > 0 && (
              <p className="text-xs text-[#787091] leading-snug">
                {amountInWordsINR(totals.grandTotal)}
              </p>
            )}
          </div>

          <button
            type="button"
            onClick={handleSubmit}
            className="w-full min-h-[48px] px-5 py-3 rounded-xl bg-[#5B21B6] hover:bg-[#4C1D95] active:scale-[0.98] text-white text-sm font-semibold transition-all cursor-pointer"
          >
            Save & Preview Invoice
          </button>

          <p className="text-[11px] text-[#787091] leading-relaxed text-center">
            Demo prototype calculation only. Not for legal or tax filing compliance.
          </p>
        </aside>
      </div>

      {/* Product Picker Modal */}
      <ModalSheet
        isOpen={pickerOpen}
        onClose={() => setPickerOpen(false)}
        title="Add Products"
        subtitle="Tap a product to add it to this bill."
      >
        <div className="space-y-4">
          <div className="relative">
            <Search className="w-4 h-4 text-[#787091] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={pickerQuery}
              onChange={(e) => setPickerQuery(e.target.value)}
              placeholder="Search product name or code..."
              className="w-full min-h-[44px] pl-10 pr-4 py-2 rounded-xl border border-[#E7E3F3] text-sm text-[#1B1530] focus:border-[#5B21B6] outline-none"
            />
          </div>

          {filteredProducts.length === 0 ? (
            <p className="text-sm text-[#787091] text-center py-6">No matching products found.</p>
          ) : (
            <div className="divide-y divide-[#E7E3F3] border border-[#E7E3F3] rounded-xl overflow-hidden">
              {filteredProducts.map((product) => {
                const line = items.find((i) => i.productId === product.id);
                return (
                  <button
                    key={product.id}
                    type="button"
                    onClick={() => handleAddProduct(product)}
                    className="w-full text-left px-4 py-3 hover:bg-[#F8F7FC] active:bg-[#F2EFF9] transition-colors flex items-center justify-between gap-3 cursor-pointer"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#1B1530] truncate">{product.name}</p>
                      <p className="text-xs text-[#787091] mt-0.5 tabular-nums">
                        <span className="font-mono">{product.code}</span>
                        {' · '}
                        <span>GST {product.gstRate}%</span>
                        {' · '}
                        <span className={product.stock <= 5 ? 'text-[#B45309] font-medium' : ''}>
                          Stock {product.stock}
                        </span>
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="font-mono tabular-nums text-sm font-semibold text-[#1B1530]">
                        {formatINR(product.price)}
                      </p>
                      {line ? (
                        <p className="text-[11px] font-semibold text-[#5B21B6] inline-flex items-center gap-1 mt-0.5">
                          <Check className="w-3 h-3" />
                          Added ({line.quantity})
                        </p>
                      ) : (
                        <p className="text-[11px] font-medium text-[#5B21B6] mt-0.5">+ Add</p>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          <button
            type="button"
            onClick={() => setPickerOpen(false)}
            className="w-full min-h-[44px] rounded-xl bg-[#5B21B6] text-white text-sm font-semibold hover:bg-[#4C1D95] transition-colors cursor-pointer"
          >
            Done ({items.length} {items.length === 1 ? 'item' : 'items'})
          </button>
        </div>
      </ModalSheet>

      {/* Custom Line Item Modal */}
      <ModalSheet
        isOpen={customOpen}
        onClose={() => setCustomOpen(false)}
        title="Add Custom Item"
        subtitle="Quickly bill a one-time item or service."
      >
        <div className="space-y-4">
          <div>
            <label htmlFor="custom-name" className="block text-sm font-medium text-[#1B1530] mb-1.5">
              Item / Service Name
            </label>
            <input
              id="custom-name"
              type="text"
              value={customName}
              onChange={(e) => setCustomName(e.target.value)}
              placeholder="e.g., Delivery & Packaging Charge"
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[#E7E3F3] text-sm text-[#1B1530] focus:border-[#5B21B6] outline-none"
            />
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label htmlFor="custom-qty" className="block text-xs font-medium text-[#5F5776] mb-1.5">
                Qty
              </label>
              <input
                id="custom-qty"
                type="number"
                inputMode="decimal"
                min="0.01"
                value={customQty}
                onChange={(e) => setCustomQty(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-[#E7E3F3] font-mono tabular-nums text-sm text-[#1B1530] focus:border-[#5B21B6] outline-none"
              />
            </div>
            <div>
              <label htmlFor="custom-unit" className="block text-xs font-medium text-[#5F5776] mb-1.5">
                Unit
              </label>
              <input
                id="custom-unit"
                type="text"
                value={customUnit}
                onChange={(e) => setCustomUnit(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-[#E7E3F3] text-sm text-[#1B1530] focus:border-[#5B21B6] outline-none"
              />
            </div>
            <div>
              <label htmlFor="custom-price" className="block text-xs font-medium text-[#5F5776] mb-1.5">
                Rate (₹)
              </label>
              <input
                id="custom-price"
                type="number"
                inputMode="decimal"
                min="0"
                step="0.01"
                value={customPrice}
                onChange={(e) => setCustomPrice(e.target.value)}
                placeholder="0.00"
                className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-[#E7E3F3] font-mono tabular-nums text-sm text-[#1B1530] focus:border-[#5B21B6] outline-none"
              />
            </div>
          </div>

          {billingMode === 'GST' && (
            <div>
              <span className="block text-xs font-medium text-[#5F5776] mb-2">GST Rate</span>
              <div className="grid grid-cols-5 gap-2">
                {GST_RATES.map((rate) => (
                  <button
                    key={rate}
                    type="button"
                    onClick={() => setCustomGst(rate)}
                    className={`min-h-[40px] rounded-xl font-mono text-xs font-semibold cursor-pointer ${
                      customGst === rate
                        ? 'bg-[#5B21B6] text-white'
                        : 'bg-[#F2EFF9] text-[#1B1530] hover:bg-[#E7E3F3]'
                    }`}
                  >
                    {rate}%
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setCustomOpen(false)}
              className="min-h-[44px] px-4 rounded-xl bg-[#F2EFF9] text-[#1B1530] text-sm font-medium cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleAddCustomItem}
              className="min-h-[44px] px-5 rounded-xl bg-[#5B21B6] text-white text-sm font-semibold hover:bg-[#4C1D95] cursor-pointer"
            >
              Add to Bill
            </button>
          </div>
        </div>
      </ModalSheet>
    </div>
  );
}
