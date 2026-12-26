import {Plus} from 'lucide-react';
import type {Invoice, PaymentRecord} from '../types';
import {formatDateIN, formatINR, getInvoiceBalance, round2} from '../utils/billing';
import {ModalSheet} from './ModalSheet';

interface CustomerPaymentHistoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  customerId: string | null;
  customerName: string;
  invoices: Invoice[];
  payments: PaymentRecord[];
  onRecordPaymentForCustomer: (customerId: string, invoiceId?: string) => void;
}

export function CustomerPaymentHistoryModal({
  isOpen,
  onClose,
  customerId,
  customerName,
  invoices,
  payments,
  onRecordPaymentForCustomer,
}: CustomerPaymentHistoryModalProps) {
  if (!customerId) return null;

  const customerInvoices = invoices
    .filter((i) => i.customer.id === customerId)
    .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));

  const customerPayments = payments
    .filter((p) => p.customerId === customerId)
    .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : b.createdAt.localeCompare(a.createdAt)));

  const totalBilled = round2(customerInvoices.reduce((s, i) => s + i.grandTotal, 0));
  const totalReceived = round2(customerInvoices.reduce((s, i) => s + i.paidAmount, 0));
  const totalOutstanding = round2(customerInvoices.reduce((s, i) => s + getInvoiceBalance(i), 0));

  return (
    <ModalSheet
      isOpen={isOpen}
      onClose={onClose}
      title={customerName}
      subtitle="Customer payment history and invoice balance summary."
      maxWidthClass="sm:max-w-2xl"
    >
      <div className="space-y-5">
        {/* Summary Strip */}
        <div className="grid grid-cols-3 gap-2.5 p-3.5 rounded-xl bg-[#F8F7FC] border border-[#E7E3F3]">
          <div>
            <p className="text-[11px] text-[#787091]">Total Billed</p>
            <p className="font-mono tabular-nums text-sm sm:text-base font-semibold text-[#1B1530] mt-0.5">
              {formatINR(totalBilled, false)}
            </p>
          </div>
          <div>
            <p className="text-[11px] text-[#787091]">Received</p>
            <p className="font-mono tabular-nums text-sm sm:text-base font-semibold text-[#15803D] mt-0.5">
              {formatINR(totalReceived, false)}
            </p>
          </div>
          <div>
            <p className="text-[11px] text-[#787091]">Outstanding</p>
            <p
              className={`font-mono tabular-nums text-sm sm:text-base font-semibold mt-0.5 ${
                totalOutstanding > 0 ? 'text-[#B45309]' : 'text-[#15803D]'
              }`}
            >
              {formatINR(totalOutstanding, false)}
            </p>
          </div>
        </div>

        {/* Record Payment CTA if balance due */}
        {totalOutstanding > 0 && (
          <button
            type="button"
            onClick={() => {
              const firstUnpaid = customerInvoices.find((i) => getInvoiceBalance(i) > 0);
              onClose();
              onRecordPaymentForCustomer(customerId, firstUnpaid?.id);
            }}
            className="w-full min-h-[44px] px-4 rounded-xl bg-[#5B21B6] hover:bg-[#4C1D95] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Record Payment</span>
          </button>
        )}

        {/* Payment History List */}
        <div>
          <h3 className="text-sm font-semibold text-[#1B1530] mb-2.5 tabular-nums">
            Recorded Payments ({customerPayments.length})
          </h3>
          {customerPayments.length === 0 ? (
            <div className="px-4 py-8 rounded-xl border border-[#E7E3F3] text-center">
              <p className="text-sm text-[#5F5776]">No payments recorded yet for this customer.</p>
            </div>
          ) : (
            <div className="border border-[#E7E3F3] rounded-xl divide-y divide-[#E7E3F3] overflow-hidden">
              {customerPayments.map((pay) => (
                <div
                  key={pay.id}
                  className="px-4 py-3 flex items-start justify-between gap-3 bg-white"
                >
                  <div className="min-w-0">
                    <p className="text-xs text-[#787091]">
                      <span className="font-mono font-medium text-[#5B21B6]">
                        {pay.invoiceNumber}
                      </span>
                      {' · '}
                      <span>{formatDateIN(pay.date)}</span>
                      {' · '}
                      <span className="font-medium text-[#1B1530]">{pay.method}</span>
                    </p>
                    {pay.referenceNumber && (
                      <p className="text-xs font-mono text-[#5F5776] mt-0.5 truncate">
                        Ref: {pay.referenceNumber}
                      </p>
                    )}
                    {pay.notes && (
                      <p className="text-xs text-[#787091] mt-0.5 leading-snug">{pay.notes}</p>
                    )}
                  </div>
                  <p className="font-mono tabular-nums text-sm font-semibold text-[#15803D] whitespace-nowrap shrink-0">
                    +{formatINR(pay.amount)}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Invoices Breakdown */}
        <div>
          <h3 className="text-sm font-semibold text-[#1B1530] mb-2.5 tabular-nums">
            Invoices ({customerInvoices.length})
          </h3>
          <div className="border border-[#E7E3F3] rounded-xl divide-y divide-[#E7E3F3] overflow-hidden">
            {customerInvoices.map((inv) => {
              const bal = getInvoiceBalance(inv);
              const statusLabel =
                inv.paymentStatus === 'PAID'
                  ? 'Paid'
                  : inv.paymentStatus === 'PARTIAL'
                    ? 'Partially Paid'
                    : 'Unpaid';
              return (
                <div
                  key={inv.id}
                  className="px-4 py-3 flex items-center justify-between gap-3 bg-white"
                >
                  <div className="min-w-0">
                    <p className="text-xs">
                      <span className="font-mono font-semibold text-[#5B21B6]">
                        {inv.invoiceNumber}
                      </span>
                      {' · '}
                      <span className="text-[#787091]">{formatDateIN(inv.date)}</span>
                    </p>
                    <p
                      className={`text-xs font-semibold mt-0.5 ${
                        inv.paymentStatus === 'PAID'
                          ? 'text-[#15803D]'
                          : inv.paymentStatus === 'PARTIAL'
                            ? 'text-[#B45309]'
                            : 'text-[#B91C1C]'
                      }`}
                    >
                      {statusLabel}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="font-mono tabular-nums text-sm font-semibold text-[#1B1530]">
                      {formatINR(inv.grandTotal)}
                    </p>
                    <p className="text-[11px] font-mono tabular-nums text-[#5F5776]">
                      {bal > 0 ? `Due ${formatINR(bal)}` : 'Settled'}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </ModalSheet>
  );
}
