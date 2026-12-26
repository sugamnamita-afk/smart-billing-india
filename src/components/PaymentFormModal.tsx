import React, {useEffect, useMemo, useState} from 'react';
import type {Customer, Invoice, PaymentMethod, PaymentRecord} from '../types';
import {
  createId,
  formatDateIN,
  formatINR,
  getInvoiceBalance,
  getTodayISO,
  round2,
} from '../utils/billing';
import {ModalSheet} from './ModalSheet';

const PAYMENT_METHODS: PaymentMethod[] = ['Cash', 'UPI', 'Bank Transfer', 'Cheque'];

interface PaymentFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  customers: Customer[];
  invoices: Invoice[];
  initialCustomerId?: string | null;
  initialInvoiceId?: string | null;
  onSavePayment: (payment: PaymentRecord) => void;
}

interface PaymentErrors {
  customer?: string;
  invoice?: string;
  amount?: string;
  date?: string;
}

export function PaymentFormModal({
  isOpen,
  onClose,
  customers,
  invoices,
  initialCustomerId,
  initialInvoiceId,
  onSavePayment,
}: PaymentFormModalProps) {
  const [customerId, setCustomerId] = useState('');
  const [invoiceId, setInvoiceId] = useState('');
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(getTodayISO());
  const [method, setMethod] = useState<PaymentMethod>('UPI');
  const [referenceNumber, setReferenceNumber] = useState('');
  const [notes, setNotes] = useState('');
  const [errors, setErrors] = useState<PaymentErrors>({});

  // Build list of customers who appear in customers or invoices
  const selectableCustomers = useMemo(() => {
    const map = new Map<string, {id: string; name: string}>();
    for (const c of customers) {
      map.set(c.id, {id: c.id, name: c.name});
    }
    for (const inv of invoices) {
      if (!map.has(inv.customer.id)) {
        map.set(inv.customer.id, {id: inv.customer.id, name: inv.customer.name});
      }
    }
    return Array.from(map.values());
  }, [customers, invoices]);

  // Invoices belonging to selected customer
  const customerInvoices = useMemo(
    () =>
      invoices
        .filter((inv) => inv.customer.id === customerId)
        .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0)),
    [invoices, customerId],
  );

  const selectedInvoice = useMemo(
    () => customerInvoices.find((inv) => inv.id === invoiceId) ?? null,
    [customerInvoices, invoiceId],
  );

  const balanceDue = selectedInvoice ? getInvoiceBalance(selectedInvoice) : 0;

  useEffect(() => {
    if (!isOpen) return;

    let targetCustId = initialCustomerId ?? '';
    let targetInvId = initialInvoiceId ?? '';

    if (targetInvId) {
      const inv = invoices.find((i) => i.id === targetInvId);
      if (inv) {
        targetCustId = inv.customer.id;
      }
    }

    if (!targetCustId) {
      // Default to first customer with an unpaid balance, or first customer with invoices
      const unpaidInv = invoices.find((i) => getInvoiceBalance(i) > 0);
      targetCustId = unpaidInv?.customer.id ?? selectableCustomers[0]?.id ?? '';
    }

    if (!targetInvId && targetCustId) {
      const matching = invoices.filter((i) => i.customer.id === targetCustId);
      const firstUnpaid = matching.find((i) => getInvoiceBalance(i) > 0);
      targetInvId = (firstUnpaid ?? matching[0])?.id ?? '';
    }

    setCustomerId(targetCustId);
    setInvoiceId(targetInvId);
    setDate(getTodayISO());
    setMethod('UPI');
    setReferenceNumber('');
    setNotes('');
    setErrors({});

    const invObj = invoices.find((i) => i.id === targetInvId);
    const bal = invObj ? getInvoiceBalance(invObj) : 0;
    setAmount(bal > 0 ? String(bal) : '');
  }, [isOpen, initialCustomerId, initialInvoiceId, invoices, selectableCustomers]);

  const handleCustomerChange = (nextCustId: string) => {
    setCustomerId(nextCustId);
    const matching = invoices.filter((i) => i.customer.id === nextCustId);
    const firstUnpaid = matching.find((i) => getInvoiceBalance(i) > 0);
    const nextInv = firstUnpaid ?? matching[0] ?? null;
    setInvoiceId(nextInv?.id ?? '');
    const bal = nextInv ? getInvoiceBalance(nextInv) : 0;
    setAmount(bal > 0 ? String(bal) : '');
    setErrors({});
  };

  const handleInvoiceChange = (nextInvId: string) => {
    setInvoiceId(nextInvId);
    const nextInv = customerInvoices.find((i) => i.id === nextInvId);
    const bal = nextInv ? getInvoiceBalance(nextInv) : 0;
    setAmount(bal > 0 ? String(bal) : '');
    setErrors({});
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const nextErrors: PaymentErrors = {};

    if (!customerId) {
      nextErrors.customer = 'Please select a customer.';
    }
    if (!selectedInvoice) {
      nextErrors.invoice = 'Please select an invoice.';
    }
    if (!date) {
      nextErrors.date = 'Please select a payment date.';
    }

    const parsedAmount = round2(Number.parseFloat(amount));
    if (selectedInvoice) {
      if (balanceDue <= 0) {
        nextErrors.invoice = 'This invoice is already fully paid.';
      } else if (amount.trim() === '' || !Number.isFinite(parsedAmount) || parsedAmount <= 0) {
        nextErrors.amount = 'Enter a payment amount greater than ₹0.00.';
      } else if (parsedAmount > balanceDue) {
        nextErrors.amount = `Amount cannot exceed balance due of ${formatINR(balanceDue)}.`;
      }
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    if (!selectedInvoice) return;

    const payment: PaymentRecord = {
      id: createId('pay'),
      invoiceId: selectedInvoice.id,
      invoiceNumber: selectedInvoice.invoiceNumber,
      customerId: selectedInvoice.customer.id,
      customerName: selectedInvoice.customer.name,
      date,
      amount: parsedAmount,
      method,
      referenceNumber: referenceNumber.trim() || undefined,
      notes: notes.trim() || undefined,
      createdAt: new Date().toISOString(),
    };

    onSavePayment(payment);
    onClose();
  };

  const refPlaceholder =
    method === 'UPI'
      ? 'e.g., UPI Ref / UTR number'
      : method === 'Bank Transfer'
        ? 'e.g., NEFT / IMPS / RTGS ref'
        : method === 'Cheque'
          ? 'e.g., Cheque number & bank'
          : 'e.g., Receipt number (optional)';

  return (
    <ModalSheet
      isOpen={isOpen}
      onClose={onClose}
      title="Record Payment"
      subtitle="Supports full, partial, and multiple payments against an invoice."
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        {/* Customer Select */}
        <div>
          <label htmlFor="pay-customer" className="block text-sm font-medium text-[#1B1530] mb-1.5">
            Customer <span className="text-[#B91C1C]">*</span>
          </label>
          <select
            id="pay-customer"
            value={customerId}
            onChange={(e) => handleCustomerChange(e.target.value)}
            className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[#E7E3F3] bg-white text-sm text-[#1B1530] focus:border-[#5B21B6] outline-none"
          >
            {selectableCustomers.length === 0 ? (
              <option value="">No customers available</option>
            ) : (
              selectableCustomers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))
            )}
          </select>
          {errors.customer && (
            <p role="alert" className="text-xs font-medium text-[#B91C1C] mt-1">
              {errors.customer}
            </p>
          )}
        </div>

        {/* Invoice Select */}
        <div>
          <label htmlFor="pay-invoice" className="block text-sm font-medium text-[#1B1530] mb-1.5">
            Invoice <span className="text-[#B91C1C]">*</span>
          </label>
          <select
            id="pay-invoice"
            value={invoiceId}
            onChange={(e) => handleInvoiceChange(e.target.value)}
            className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[#E7E3F3] bg-white text-sm text-[#1B1530] focus:border-[#5B21B6] outline-none"
          >
            {customerInvoices.length === 0 ? (
              <option value="">No invoices for this customer</option>
            ) : (
              customerInvoices.map((inv) => {
                const bal = getInvoiceBalance(inv);
                return (
                  <option key={inv.id} value={inv.id}>
                    {inv.invoiceNumber} · {formatDateIN(inv.date)} ·{' '}
                    {bal > 0 ? `Due ${formatINR(bal)}` : 'Paid'}
                  </option>
                );
              })
            )}
          </select>
          {errors.invoice && (
            <p role="alert" className="text-xs font-medium text-[#B91C1C] mt-1">
              {errors.invoice}
            </p>
          )}
        </div>

        {/* Invoice Amount / Received / Balance Due Summary */}
        {selectedInvoice && (
          <div className="grid grid-cols-3 gap-2 py-3 px-3.5 rounded-xl bg-[#F8F7FC] border border-[#E7E3F3]">
            <div>
              <p className="text-[11px] text-[#787091]">Invoice Amt</p>
              <p className="font-mono tabular-nums text-xs sm:text-sm font-semibold text-[#1B1530] mt-0.5">
                {formatINR(selectedInvoice.grandTotal)}
              </p>
            </div>
            <div>
              <p className="text-[11px] text-[#787091]">Received</p>
              <p className="font-mono tabular-nums text-xs sm:text-sm font-semibold text-[#15803D] mt-0.5">
                {formatINR(selectedInvoice.paidAmount)}
              </p>
            </div>
            <div>
              <p className="text-[11px] text-[#787091]">Balance Due</p>
              <p
                className={`font-mono tabular-nums text-xs sm:text-sm font-semibold mt-0.5 ${
                  balanceDue > 0 ? 'text-[#B45309]' : 'text-[#15803D]'
                }`}
              >
                {formatINR(balanceDue)}
              </p>
            </div>
          </div>
        )}

        {/* Payment Method */}
        <div>
          <span className="block text-sm font-medium text-[#1B1530] mb-1.5">
            Payment Method <span className="text-[#B91C1C]">*</span>
          </span>
          <div
            className="grid grid-cols-2 sm:grid-cols-4 gap-1.5"
            role="radiogroup"
            aria-label="Payment method"
          >
            {PAYMENT_METHODS.map((m) => {
              const active = method === m;
              return (
                <button
                  key={m}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => setMethod(m)}
                  className={`min-h-[42px] px-2.5 rounded-xl text-xs sm:text-sm font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#5B21B6] text-white'
                      : 'bg-[#F2EFF9] text-[#5F5776] hover:text-[#1B1530]'
                  }`}
                >
                  {m}
                </button>
              );
            })}
          </div>
        </div>

        {/* Amount & Date */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="pay-amount" className="text-sm font-medium text-[#1B1530]">
                Amount (₹) <span className="text-[#B91C1C]">*</span>
              </label>
              {balanceDue > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setAmount(String(balanceDue));
                    setErrors((prev) => ({...prev, amount: undefined}));
                  }}
                  className="text-xs font-semibold text-[#5B21B6] hover:underline cursor-pointer"
                >
                  Full balance
                </button>
              )}
            </div>
            <input
              id="pay-amount"
              type="number"
              inputMode="decimal"
              min="0.01"
              step="0.01"
              max={balanceDue > 0 ? balanceDue : undefined}
              disabled={balanceDue <= 0}
              aria-invalid={Boolean(errors.amount)}
              value={amount}
              onChange={(e) => {
                setAmount(e.target.value);
                if (errors.amount) setErrors((prev) => ({...prev, amount: undefined}));
              }}
              placeholder="0.00"
              className={`w-full min-h-[44px] px-3.5 py-2 rounded-xl border bg-white font-mono tabular-nums text-sm text-[#1B1530] placeholder:text-[#787091] disabled:bg-[#F8F7FC] outline-none ${
                errors.amount
                  ? 'border-[#B91C1C] focus:border-[#B91C1C]'
                  : 'border-[#E7E3F3] focus:border-[#5B21B6]'
              }`}
            />
            {errors.amount && (
              <p role="alert" className="text-xs font-medium text-[#B91C1C] mt-1">
                {errors.amount}
              </p>
            )}
          </div>

          <div>
            <label htmlFor="pay-date" className="block text-sm font-medium text-[#1B1530] mb-1.5">
              Payment Date <span className="text-[#B91C1C]">*</span>
            </label>
            <input
              id="pay-date"
              type="date"
              value={date}
              onChange={(e) => {
                setDate(e.target.value);
                if (errors.date) setErrors((prev) => ({...prev, date: undefined}));
              }}
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[#E7E3F3] bg-white text-sm text-[#1B1530] focus:border-[#5B21B6] outline-none"
            />
            {errors.date && (
              <p role="alert" className="text-xs font-medium text-[#B91C1C] mt-1">
                {errors.date}
              </p>
            )}
          </div>
        </div>

        {/* Transaction Reference Number */}
        <div>
          <label htmlFor="pay-ref" className="block text-sm font-medium text-[#1B1530] mb-1.5">
            Transaction Reference No.{' '}
            <span className="text-xs font-normal text-[#787091]">(Optional)</span>
          </label>
          <input
            id="pay-ref"
            type="text"
            value={referenceNumber}
            onChange={(e) => setReferenceNumber(e.target.value)}
            placeholder={refPlaceholder}
            className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[#E7E3F3] bg-white font-mono text-sm text-[#1B1530] placeholder:text-[#787091] placeholder:font-sans focus:border-[#5B21B6] outline-none"
          />
        </div>

        {/* Optional Note */}
        <div>
          <label htmlFor="pay-note" className="block text-sm font-medium text-[#1B1530] mb-1.5">
            Notes <span className="text-xs font-normal text-[#787091]">(Optional)</span>
          </label>
          <input
            id="pay-note"
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="e.g., Part payment received by phone"
            className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[#E7E3F3] bg-white text-sm text-[#1B1530] placeholder:text-[#787091] focus:border-[#5B21B6] outline-none"
          />
        </div>

        <div className="flex items-center justify-end gap-2.5 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[46px] px-5 py-2 rounded-xl bg-[#F2EFF9] hover:bg-[#E7E3F3] text-[#1B1530] text-sm font-medium transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={balanceDue <= 0}
            className="min-h-[46px] px-5 py-2 rounded-xl bg-[#5B21B6] hover:bg-[#4C1D95] disabled:opacity-50 disabled:cursor-not-allowed text-white text-sm font-semibold transition-colors cursor-pointer"
          >
            Save Payment
          </button>
        </div>
      </form>
    </ModalSheet>
  );
}
