import {useEffect, useState} from 'react';
import {Check, Copy, Printer, X} from 'lucide-react';
import type {BusinessProfile, Invoice} from '../types';
import {
  amountInWordsINR,
  buildInvoiceShareText,
  formatDateIN,
  formatINR,
  getInvoiceBalance,
  getStateCode,
} from '../utils/billing';

interface InvoicePreviewModalProps {
  invoice: Invoice | null;
  business: BusinessProfile;
  onClose: () => void;
  onMarkPaid: (invoiceId: string) => void;
}

export function InvoicePreviewModal({
  invoice,
  business,
  onClose,
  onMarkPaid,
}: InvoicePreviewModalProps) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!invoice) return;
    setCopied(false);
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKey);
    };
  }, [invoice, onClose]);

  if (!invoice) return null;

  const balance = getInvoiceBalance(invoice);
  const customerStateCode = getStateCode(invoice.customer.state);
  const isGst = invoice.billingMode === 'GST';
  const isIntra = invoice.supplyType === 'INTRA_STATE';

  const handleCopy = async () => {
    const text = buildInvoiceShareText(invoice, business);
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      // Clipboard API may be blocked in some contexts; ignore gracefully
    }
  };

  return (
    <div
      className="print-only-root fixed inset-0 z-50 bg-[#1B1530]/55 backdrop-blur-[2px] flex flex-col overflow-y-auto p-3 sm:p-6 animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-label={`Invoice Preview ${invoice.invoiceNumber}`}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      {/* Top Action Bar (hidden on print) */}
      <div className="no-print w-full max-w-3xl mx-auto mb-3 flex flex-wrap items-center justify-between gap-2 bg-white rounded-2xl px-4 py-2.5 border border-[#E7E3F3] shadow-lg">
        <div className="flex items-center gap-2 min-w-0">
          <span className="font-mono text-sm font-semibold text-[#5B21B6] truncate">
            {invoice.invoiceNumber}
          </span>
          <span className="text-xs text-[#787091] hidden sm:inline">Preview</span>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2">
          {invoice.paymentStatus !== 'PAID' && (
            <button
              type="button"
              onClick={() => onMarkPaid(invoice.id)}
              className="min-h-[40px] px-3 rounded-xl bg-[#F0FDF4] hover:bg-[#DCFCE7] text-[#15803D] text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors"
            >
              <Check className="w-4 h-4" />
              <span>Mark Paid</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleCopy}
            className="min-h-[40px] px-3 rounded-xl bg-[#F5F2FF] hover:bg-[#ECE5FF] text-[#5B21B6] text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors"
          >
            {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
            <span>{copied ? 'Copied' : 'Copy Summary'}</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="min-h-[40px] px-3.5 rounded-xl bg-[#5B21B6] hover:bg-[#4C1D95] text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors"
          >
            <Printer className="w-4 h-4" />
            <span>Print / PDF</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close invoice preview"
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-[#5F5776] hover:text-[#1B1530] hover:bg-[#F2EFF9] cursor-pointer transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Printable Invoice Sheet */}
      <article className="print-sheet w-full max-w-3xl mx-auto bg-white rounded-2xl border border-[#E7E3F3] shadow-xl overflow-hidden text-[#1B1530]">
        {/* Purple Header Band */}
        <div className="bg-[#5B21B6] text-white px-5 sm:px-8 py-6">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
            <div className="min-w-0">
              <p className="text-xs font-medium text-[#E9D5FF] tracking-wide">
                {isGst ? 'GST Tax Invoice (Sample)' : 'Non-GST Bill / Estimate (Sample)'}
              </p>
              <h2 className="text-xl sm:text-2xl font-bold tracking-tight mt-1">
                {business.name}
              </h2>
              <p className="text-xs text-[#EDE9FE] mt-1.5 leading-relaxed max-w-md">
                {business.address}, {business.city}, {business.state}
                {business.stateCode ? ` (${business.stateCode})` : ''}
              </p>
              <p className="text-xs text-[#EDE9FE] mt-1 font-mono">
                Ph: +91 {business.mobile}
                {isGst && business.gstin ? ` · GSTIN: ${business.gstin}` : ''}
              </p>
            </div>

            <div className="sm:text-right shrink-0">
              <p className="text-xs text-[#E9D5FF]">Invoice Number</p>
              <p className="font-mono text-lg font-semibold mt-0.5">{invoice.invoiceNumber}</p>
              <p className="text-xs text-[#E9D5FF] mt-2">Invoice Date</p>
              <p className="text-sm font-medium mt-0.5">{formatDateIN(invoice.date)}</p>
            </div>
          </div>
        </div>

        <div className="px-5 sm:px-8 py-6 space-y-6">
          {/* Bill To & Meta Row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 pb-5 border-b border-[#E7E3F3]">
            <div>
              <p className="text-xs font-medium text-[#787091]">Bill To</p>
              <p className="text-base font-semibold text-[#1B1530] mt-1">
                {invoice.customer.name}
              </p>
              <p className="text-xs text-[#5F5776] mt-1 leading-relaxed">
                {invoice.customer.address}
              </p>
              <p className="text-xs text-[#5F5776] mt-1 font-mono">
                Mobile: +91 {invoice.customer.mobile}
              </p>
              <p className="text-xs text-[#5F5776] mt-0.5">
                Place of Supply: {invoice.customer.state}
                {customerStateCode ? ` (${customerStateCode})` : ''}
              </p>
              {isGst && invoice.customer.gstin && (
                <p className="text-xs text-[#5F5776] mt-0.5 font-mono">
                  GSTIN: {invoice.customer.gstin}
                </p>
              )}
            </div>

            <div className="sm:text-right space-y-1.5">
              <p className="text-xs font-medium text-[#787091]">Billing Summary</p>
              <p className="text-sm font-semibold text-[#1B1530]">
                {isGst
                  ? isIntra
                    ? 'Intra-State Supply (CGST + SGST)'
                    : 'Inter-State Supply (IGST)'
                  : 'Non-GST Transaction (No Tax)'}
              </p>
              <p className="text-xs text-[#5F5776]">
                Payment Status:{' '}
                <span
                  className={`font-semibold ${
                    invoice.paymentStatus === 'PAID'
                      ? 'text-[#15803D]'
                      : invoice.paymentStatus === 'PARTIAL'
                        ? 'text-[#B45309]'
                        : 'text-[#B91C1C]'
                  }`}
                >
                  {invoice.paymentStatus === 'PAID'
                    ? 'Paid'
                    : invoice.paymentStatus === 'PARTIAL'
                      ? 'Partially Paid'
                      : 'Unpaid'}
                </span>
              </p>
              <p className="text-xs text-[#5F5776] font-mono tabular-nums">
                Paid: {formatINR(invoice.paidAmount)} · Balance: {formatINR(balance)}
              </p>
            </div>
          </div>

          {/* Items Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[520px]">
              <thead>
                <tr className="border-b-2 border-[#5B21B6]/20 text-xs font-semibold text-[#5F5776]">
                  <th className="py-2.5 pr-3 w-8">#</th>
                  <th className="py-2.5 px-2">Item & Code</th>
                  <th className="py-2.5 px-2 text-right">Qty</th>
                  <th className="py-2.5 px-2 text-right">Rate (₹)</th>
                  <th className="py-2.5 px-2 text-right">Taxable</th>
                  {isGst && <th className="py-2.5 px-2 text-right">GST</th>}
                  <th className="py-2.5 pl-2 text-right">Total (₹)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E7E3F3] text-xs sm:text-sm">
                {invoice.items.map((item, idx) => (
                  <tr key={item.id}>
                    <td className="py-3 pr-3 font-mono text-[#787091] align-top">{idx + 1}</td>
                    <td className="py-3 px-2 align-top">
                      <p className="font-medium text-[#1B1530]">{item.name}</p>
                      <p className="text-[11px] text-[#787091] font-mono">{item.code}</p>
                    </td>
                    <td className="py-3 px-2 text-right font-mono tabular-nums whitespace-nowrap align-top">
                      {item.quantity} {item.unit}
                    </td>
                    <td className="py-3 px-2 text-right font-mono tabular-nums whitespace-nowrap align-top">
                      {formatINR(item.unitPrice)}
                    </td>
                    <td className="py-3 px-2 text-right font-mono tabular-nums whitespace-nowrap align-top">
                      {formatINR(item.taxableAmount)}
                    </td>
                    {isGst && (
                      <td className="py-3 px-2 text-right font-mono tabular-nums whitespace-nowrap align-top">
                        <span className="block">{formatINR(item.taxAmount)}</span>
                        <span className="text-[11px] text-[#787091]">{item.gstRate}%</span>
                      </td>
                    )}
                    <td className="py-3 pl-2 text-right font-mono tabular-nums font-semibold text-[#1B1530] whitespace-nowrap align-top">
                      {formatINR(item.lineTotal)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Tax Breakdown + Totals */}
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-6 pt-4 border-t border-[#E7E3F3]">
            {/* Tax Breakdown Table (if GST) */}
            <div className="sm:col-span-7 space-y-4">
              {isGst && invoice.taxBreakdown.length > 0 && (
                <div>
                  <p className="text-xs font-semibold text-[#5F5776] mb-2">
                    Tax Breakdown by GST Rate
                  </p>
                  <div className="overflow-x-auto border border-[#E7E3F3] rounded-xl">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="bg-[#F8F7FC] border-b border-[#E7E3F3] text-[#5F5776]">
                          <th className="py-2 px-3">Rate</th>
                          <th className="py-2 px-2 text-right">Taxable</th>
                          {isIntra ? (
                            <>
                              <th className="py-2 px-2 text-right">CGST</th>
                              <th className="py-2 px-2 text-right">SGST</th>
                            </>
                          ) : (
                            <th className="py-2 px-2 text-right">IGST</th>
                          )}
                          <th className="py-2 px-3 text-right">Tax</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#E7E3F3] font-mono tabular-nums">
                        {invoice.taxBreakdown.map((row) => (
                          <tr key={row.gstRate}>
                            <td className="py-2 px-3 font-medium">{row.gstRate}%</td>
                            <td className="py-2 px-2 text-right">{formatINR(row.taxableAmount)}</td>
                            {isIntra ? (
                              <>
                                <td className="py-2 px-2 text-right">
                                  {formatINR(row.cgstAmount)}
                                  <span className="block text-[10px] text-[#787091]">
                                    ({row.cgstRate}%)
                                  </span>
                                </td>
                                <td className="py-2 px-2 text-right">
                                  {formatINR(row.sgstAmount)}
                                  <span className="block text-[10px] text-[#787091]">
                                    ({row.sgstRate}%)
                                  </span>
                                </td>
                              </>
                            ) : (
                              <td className="py-2 px-2 text-right">
                                {formatINR(row.igstAmount)}
                                <span className="block text-[10px] text-[#787091]">
                                  ({row.igstRate}%)
                                </span>
                              </td>
                            )}
                            <td className="py-2 px-3 text-right font-semibold">
                              {formatINR(row.totalTax)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              <div>
                <p className="text-xs font-medium text-[#787091]">Amount in Words (INR)</p>
                <p className="text-xs sm:text-sm font-semibold text-[#1B1530] mt-0.5 leading-snug">
                  {amountInWordsINR(invoice.grandTotal)}
                </p>
              </div>

              {invoice.notes && (
                <div>
                  <p className="text-xs font-medium text-[#787091]">Notes</p>
                  <p className="text-xs text-[#5F5776] mt-0.5 leading-relaxed">{invoice.notes}</p>
                </div>
              )}
            </div>

            {/* Grand Total Column */}
            <div className="sm:col-span-5 space-y-2 text-sm">
              <div className="flex justify-between gap-2">
                <span className="text-[#5F5776]">Subtotal</span>
                <span className="font-mono tabular-nums">{formatINR(invoice.subtotal)}</span>
              </div>

              {isGst && (
                <>
                  {isIntra ? (
                    <>
                      <div className="flex justify-between gap-2">
                        <span className="text-[#5F5776]">Total CGST</span>
                        <span className="font-mono tabular-nums">
                          {formatINR(invoice.cgstTotal)}
                        </span>
                      </div>
                      <div className="flex justify-between gap-2">
                        <span className="text-[#5F5776]">Total SGST</span>
                        <span className="font-mono tabular-nums">
                          {formatINR(invoice.sgstTotal)}
                        </span>
                      </div>
                    </>
                  ) : (
                    <div className="flex justify-between gap-2">
                      <span className="text-[#5F5776]">Total IGST</span>
                      <span className="font-mono tabular-nums">{formatINR(invoice.igstTotal)}</span>
                    </div>
                  )}
                </>
              )}

              {invoice.roundOff !== 0 && (
                <div className="flex justify-between gap-2 text-xs text-[#5F5776]">
                  <span>Round Off</span>
                  <span className="font-mono tabular-nums">
                    {invoice.roundOff > 0 ? '+' : ''}
                    {formatINR(invoice.roundOff)}
                  </span>
                </div>
              )}

              <div className="pt-3 mt-2 border-t-2 border-[#5B21B6] flex items-baseline justify-between gap-2">
                <span className="font-bold text-[#1B1530]">Grand Total</span>
                <span className="font-mono tabular-nums text-xl font-bold text-[#5B21B6]">
                  {formatINR(invoice.grandTotal)}
                </span>
              </div>

              <div className="pt-2 space-y-1 text-xs">
                <div className="flex justify-between text-[#15803D]">
                  <span>Paid Amount</span>
                  <span className="font-mono tabular-nums font-medium">
                    {formatINR(invoice.paidAmount)}
                  </span>
                </div>
                <div className="flex justify-between text-[#B45309]">
                  <span>Balance Due</span>
                  <span className="font-mono tabular-nums font-semibold">
                    {formatINR(balance)}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Footer Sign-off & Prototype Disclaimer */}
          <div className="pt-6 border-t border-[#E7E3F3] flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <p className="text-[11px] text-[#787091] max-w-md leading-relaxed">
              This is a computer-generated sample invoice created with the Smart Billing India
              frontend prototype for testing and demonstration only. It does not claim GST legal
              compliance or represent an actual tax document.
            </p>
            <div className="sm:text-right shrink-0">
              <p className="text-xs font-medium text-[#5F5776]">For {business.name}</p>
              <p className="text-xs text-[#787091] mt-6 border-t border-dashed border-[#D5CEE8] pt-1">
                Authorized Signatory (Demo)
              </p>
            </div>
          </div>
        </div>
      </article>
    </div>
  );
}
