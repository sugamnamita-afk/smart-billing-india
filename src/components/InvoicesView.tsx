import {useMemo, useState} from 'react';
import {Check, Eye, Plus, Search, Trash2} from 'lucide-react';
import type {Invoice} from '../types';
import {formatDateIN, formatINR, getInvoiceBalance} from '../utils/billing';

type InvoiceFilter = 'ALL' | 'PAID' | 'PENDING' | 'GST' | 'NON_GST';

interface InvoicesViewProps {
  invoices: Invoice[];
  onCreateNew: () => void;
  onPreviewInvoice: (invoice: Invoice) => void;
  onMarkPaid: (invoiceId: string) => void;
  onDeleteInvoice: (invoiceId: string) => void;
}

const FILTERS: Array<{id: InvoiceFilter; label: string}> = [
  {id: 'ALL', label: 'All'},
  {id: 'PAID', label: 'Paid'},
  {id: 'PENDING', label: 'Pending'},
  {id: 'GST', label: 'GST'},
  {id: 'NON_GST', label: 'Non-GST'},
];

export function InvoicesView({
  invoices,
  onCreateNew,
  onPreviewInvoice,
  onMarkPaid,
  onDeleteInvoice,
}: InvoicesViewProps) {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<InvoiceFilter>('ALL');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return [...invoices]
      .sort((a, b) =>
        a.date < b.date ? 1 : a.date > b.date ? -1 : b.createdAt.localeCompare(a.createdAt),
      )
      .filter((inv) => {
        if (filter === 'PAID' && inv.paymentStatus !== 'PAID') return false;
        if (filter === 'PENDING' && inv.paymentStatus === 'PAID') return false;
        if (filter === 'GST' && inv.billingMode !== 'GST') return false;
        if (filter === 'NON_GST' && inv.billingMode !== 'NON_GST') return false;
        if (!q) return true;
        return (
          inv.invoiceNumber.toLowerCase().includes(q) ||
          inv.customer.name.toLowerCase().includes(q) ||
          inv.customer.mobile.toLowerCase().includes(q)
        );
      });
  }, [invoices, query, filter]);

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#1B1530]">Invoices</h1>
          <p className="text-sm text-[#5F5776] mt-0.5 tabular-nums">
            {filtered.length} of {invoices.length} {invoices.length === 1 ? 'invoice' : 'invoices'} shown
          </p>
        </div>
        <button
          type="button"
          onClick={onCreateNew}
          className="inline-flex items-center justify-center gap-2 min-h-[46px] px-5 py-2.5 rounded-xl bg-[#5B21B6] hover:bg-[#4C1D95] text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>New Invoice</span>
        </button>
      </div>

      {/* Search & Filter Toolbar */}
      <div className="flex flex-col md:flex-row md:items-center gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#787091] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by invoice number, customer, or mobile..."
            className="w-full min-h-[44px] pl-10 pr-4 py-2 rounded-xl bg-white border border-[#E7E3F3] text-sm text-[#1B1530] placeholder:text-[#787091] focus:border-[#5B21B6] outline-none"
          />
        </div>

        <div
          className="flex items-center gap-1 p-1 bg-[#F2EFF9] rounded-xl overflow-x-auto shrink-0"
          role="tablist"
          aria-label="Filter invoices"
        >
          {FILTERS.map((f) => {
            const active = filter === f.id;
            return (
              <button
                key={f.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setFilter(f.id)}
                className={`min-h-[36px] px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  active
                    ? 'bg-white text-[#5B21B6] shadow-xs'
                    : 'text-[#5F5776] hover:text-[#1B1530]'
                }`}
              >
                {f.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Invoice List / Table */}
      <div className="bg-white border border-[#E7E3F3] rounded-2xl overflow-hidden">
        {filtered.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <p className="text-sm font-semibold text-[#1B1530]">No matching invoices</p>
            <p className="text-xs text-[#787091] mt-1">
              {invoices.length === 0
                ? 'Start by creating your first invoice.'
                : 'Try adjusting your search or filter.'}
            </p>
          </div>
        ) : (
          <>
            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#E7E3F3] text-xs font-medium text-[#5F5776]">
                    <th className="py-3 px-5">Invoice</th>
                    <th className="py-3 px-4">Date</th>
                    <th className="py-3 px-4">Customer</th>
                    <th className="py-3 px-4">Mode</th>
                    <th className="py-3 px-4 text-right">Amount</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E7E3F3] text-sm">
                  {filtered.map((inv) => {
                    const balance = getInvoiceBalance(inv);
                    const isDeleting = confirmDeleteId === inv.id;
                    return (
                      <tr key={inv.id} className="hover:bg-[#F8F7FC] transition-colors">
                        <td className="py-3.5 px-5 font-mono text-xs font-medium text-[#5B21B6] whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => onPreviewInvoice(inv)}
                            className="hover:underline cursor-pointer"
                          >
                            {inv.invoiceNumber}
                          </button>
                        </td>
                        <td className="py-3.5 px-4 text-[#5F5776] whitespace-nowrap text-xs">
                          {formatDateIN(inv.date)}
                        </td>
                        <td className="py-3.5 px-4">
                          <p className="font-medium text-[#1B1530] truncate max-w-[220px]">
                            {inv.customer.name}
                          </p>
                          <p className="text-xs text-[#787091]">{inv.customer.state}</p>
                        </td>
                        <td className="py-3.5 px-4 text-xs text-[#5F5776] whitespace-nowrap">
                          {inv.billingMode === 'NON_GST'
                            ? 'Non-GST'
                            : inv.supplyType === 'INTRA_STATE'
                              ? 'GST · CGST+SGST'
                              : 'GST · IGST'}
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono tabular-nums font-semibold text-[#1B1530] whitespace-nowrap">
                          {formatINR(inv.grandTotal)}
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <span
                            className={`text-xs font-semibold ${
                              inv.paymentStatus === 'PAID'
                                ? 'text-[#15803D]'
                                : inv.paymentStatus === 'PARTIAL'
                                  ? 'text-[#B45309]'
                                  : 'text-[#B91C1C]'
                            }`}
                          >
                            {inv.paymentStatus === 'PAID'
                              ? 'Paid'
                              : inv.paymentStatus === 'PARTIAL'
                                ? `Partially Paid (${formatINR(balance, false)} due)`
                                : 'Unpaid'}
                          </span>
                        </td>
                        <td className="py-3.5 px-5 text-right whitespace-nowrap">
                          {isDeleting ? (
                            <div className="inline-flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => {
                                  onDeleteInvoice(inv.id);
                                  setConfirmDeleteId(null);
                                }}
                                className="text-xs font-semibold text-[#B91C1C] hover:underline px-2 py-1 cursor-pointer"
                              >
                                Confirm
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(null)}
                                className="text-xs text-[#5F5776] hover:text-[#1B1530] px-2 py-1 cursor-pointer"
                              >
                                Cancel
                              </button>
                            </div>
                          ) : (
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => onPreviewInvoice(inv)}
                                title="Preview Invoice"
                                aria-label={`Preview ${inv.invoiceNumber}`}
                                className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg text-[#5F5776] hover:text-[#5B21B6] hover:bg-[#F2EFF9] transition-colors cursor-pointer"
                              >
                                <Eye className="w-4 h-4" />
                              </button>
                              {inv.paymentStatus !== 'PAID' && (
                                <button
                                  type="button"
                                  onClick={() => onMarkPaid(inv.id)}
                                  title="Mark as Paid"
                                  aria-label={`Mark ${inv.invoiceNumber} as paid`}
                                  className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg text-[#5F5776] hover:text-[#15803D] hover:bg-[#F0FDF4] transition-colors cursor-pointer"
                                >
                                  <Check className="w-4 h-4" />
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(inv.id)}
                                title="Delete Invoice"
                                aria-label={`Delete ${inv.invoiceNumber}`}
                                className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg text-[#5F5776] hover:text-[#B91C1C] hover:bg-[#FEF2F2] transition-colors cursor-pointer"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile Card Rows */}
            <div className="md:hidden divide-y divide-[#E7E3F3]">
              {filtered.map((inv) => {
                const balance = getInvoiceBalance(inv);
                const isDeleting = confirmDeleteId === inv.id;
                return (
                  <div key={inv.id} className="p-4 space-y-2.5">
                    <button
                      type="button"
                      onClick={() => onPreviewInvoice(inv)}
                      className="w-full text-left flex items-start justify-between gap-3 cursor-pointer"
                    >
                      <div className="min-w-0">
                        <p className="text-xs text-[#787091]">
                          <span className="font-mono font-medium text-[#5B21B6]">
                            {inv.invoiceNumber}
                          </span>
                          {' · '}
                          {formatDateIN(inv.date)}
                        </p>
                        <p className="text-sm font-semibold text-[#1B1530] truncate mt-0.5">
                          {inv.customer.name}
                        </p>
                        <p className="text-xs text-[#5F5776] mt-0.5">
                          {inv.billingMode === 'NON_GST'
                            ? 'Non-GST'
                            : inv.supplyType === 'INTRA_STATE'
                              ? 'GST · CGST + SGST'
                              : 'GST · IGST'}
                        </p>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="font-mono tabular-nums text-base font-semibold text-[#1B1530]">
                          {formatINR(inv.grandTotal)}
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
                          {inv.paymentStatus === 'PAID'
                            ? 'Paid'
                            : inv.paymentStatus === 'PARTIAL'
                              ? `Partially Paid · Due ${formatINR(balance, false)}`
                              : 'Unpaid'}
                        </p>
                      </div>
                    </button>

                    <div className="flex items-center justify-end gap-2 pt-1">
                      {isDeleting ? (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              onDeleteInvoice(inv.id);
                              setConfirmDeleteId(null);
                            }}
                            className="min-h-[38px] px-3 text-xs font-semibold text-[#B91C1C] bg-[#FEF2F2] rounded-lg cursor-pointer"
                          >
                            Confirm Delete
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="min-h-[38px] px-3 text-xs font-medium text-[#5F5776] bg-[#F2EFF9] rounded-lg cursor-pointer"
                          >
                            Cancel
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => onPreviewInvoice(inv)}
                            className="min-h-[38px] px-3 text-xs font-medium text-[#5B21B6] bg-[#F5F2FF] rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            Preview
                          </button>
                          {inv.paymentStatus !== 'PAID' && (
                            <button
                              type="button"
                              onClick={() => onMarkPaid(inv.id)}
                              className="min-h-[38px] px-3 text-xs font-medium text-[#15803D] bg-[#F0FDF4] rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
                            >
                              <Check className="w-3.5 h-3.5" />
                              Mark Paid
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(inv.id)}
                            aria-label={`Delete ${inv.invoiceNumber}`}
                            className="min-h-[38px] min-w-[38px] flex items-center justify-center text-[#787091] hover:text-[#B91C1C] rounded-lg cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
