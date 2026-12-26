import {useEffect, useMemo, useState} from 'react';
import {Eye, History, Plus} from 'lucide-react';
import type {Customer, Invoice, PaymentRecord, PaymentStatus} from '../types';
import {formatDateIN, formatINR, getInvoiceBalance, round2} from '../utils/billing';
import {CustomerPaymentHistoryModal} from './CustomerPaymentHistoryModal';

export type PaymentsTab = 'INVOICES' | 'OUTSTANDING' | 'HISTORY';
type StatusFilter = 'ALL' | PaymentStatus;

interface PaymentsViewProps {
  customers: Customer[];
  invoices: Invoice[];
  payments: PaymentRecord[];
  onRecordPayment: (customerId?: string, invoiceId?: string) => void;
  onPreviewInvoice: (invoice: Invoice) => void;
  initialSubTab?: PaymentsTab;
}

function getStatusLabel(status: PaymentStatus): string {
  if (status === 'PAID') return 'Paid';
  if (status === 'PARTIAL') return 'Partially Paid';
  return 'Unpaid';
}

function getStatusTextClass(status: PaymentStatus): string {
  if (status === 'PAID') return 'text-[#15803D]';
  if (status === 'PARTIAL') return 'text-[#B45309]';
  return 'text-[#B91C1C]';
}

export function PaymentsView({
  customers,
  invoices,
  payments,
  onRecordPayment,
  onPreviewInvoice,
  initialSubTab,
}: PaymentsViewProps) {
  const [subTab, setSubTab] = useState<PaymentsTab>(initialSubTab ?? 'INVOICES');
  useEffect(() => {
    if (initialSubTab) setSubTab(initialSubTab);
  }, [initialSubTab]);
  const [customerFilter, setCustomerFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [historyCustomer, setHistoryCustomer] = useState<{id: string; name: string} | null>(null);

  // Global summary KPIs
  const totalSales = useMemo(
    () => round2(invoices.reduce((sum, inv) => sum + inv.grandTotal, 0)),
    [invoices],
  );
  const totalReceived = useMemo(
    () => round2(invoices.reduce((sum, inv) => sum + inv.paidAmount, 0)),
    [invoices],
  );
  const totalOutstanding = useMemo(
    () => round2(invoices.reduce((sum, inv) => sum + getInvoiceBalance(inv), 0)),
    [invoices],
  );

  // Selectable customers for filter dropdown
  const customerOptions = useMemo(() => {
    const map = new Map<string, string>();
    for (const c of customers) map.set(c.id, c.name);
    for (const inv of invoices) {
      if (!map.has(inv.customer.id)) map.set(inv.customer.id, inv.customer.name);
    }
    return Array.from(map.entries())
      .map(([id, name]) => ({id, name}))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [customers, invoices]);

  // Filtered Invoices
  const filteredInvoices = useMemo(() => {
    return [...invoices]
      .sort((a, b) =>
        a.date < b.date ? 1 : a.date > b.date ? -1 : b.createdAt.localeCompare(a.createdAt),
      )
      .filter((inv) => {
        if (customerFilter !== 'ALL' && inv.customer.id !== customerFilter) return false;
        if (statusFilter !== 'ALL' && inv.paymentStatus !== statusFilter) return false;
        if (fromDate && inv.date < fromDate) return false;
        if (toDate && inv.date > toDate) return false;
        return true;
      });
  }, [invoices, customerFilter, statusFilter, fromDate, toDate]);

  // Customer-wise Outstanding Report
  const outstandingReport = useMemo(() => {
    const map = new Map<
      string,
      {
        customerId: string;
        customerName: string;
        mobile: string;
        invoiceCount: number;
        unpaidCount: number;
        totalBilled: number;
        totalReceived: number;
        totalOutstanding: number;
      }
    >();

    for (const inv of invoices) {
      if (customerFilter !== 'ALL' && inv.customer.id !== customerFilter) continue;
      if (fromDate && inv.date < fromDate) continue;
      if (toDate && inv.date > toDate) continue;

      const bal = getInvoiceBalance(inv);
      const prev = map.get(inv.customer.id) ?? {
        customerId: inv.customer.id,
        customerName: inv.customer.name,
        mobile: inv.customer.mobile,
        invoiceCount: 0,
        unpaidCount: 0,
        totalBilled: 0,
        totalReceived: 0,
        totalOutstanding: 0,
      };
      map.set(inv.customer.id, {
        ...prev,
        invoiceCount: prev.invoiceCount + 1,
        unpaidCount: prev.unpaidCount + (bal > 0 ? 1 : 0),
        totalBilled: round2(prev.totalBilled + inv.grandTotal),
        totalReceived: round2(prev.totalReceived + inv.paidAmount),
        totalOutstanding: round2(prev.totalOutstanding + bal),
      });
    }

    let rows = Array.from(map.values());
    if (statusFilter === 'PAID') {
      rows = rows.filter((r) => r.totalOutstanding === 0);
    } else if (statusFilter === 'PENDING') {
      rows = rows.filter((r) => r.totalReceived === 0 && r.totalOutstanding > 0);
    } else if (statusFilter === 'PARTIAL') {
      rows = rows.filter((r) => r.totalReceived > 0 && r.totalOutstanding > 0);
    }

    return rows.sort((a, b) => b.totalOutstanding - a.totalOutstanding);
  }, [invoices, customerFilter, statusFilter, fromDate, toDate]);

  // Filtered Payment History
  const filteredPayments = useMemo(() => {
    return [...payments]
      .sort((a, b) =>
        a.date < b.date ? 1 : a.date > b.date ? -1 : b.createdAt.localeCompare(a.createdAt),
      )
      .filter((pay) => {
        if (customerFilter !== 'ALL' && pay.customerId !== customerFilter) return false;
        if (fromDate && pay.date < fromDate) return false;
        if (toDate && pay.date > toDate) return false;
        return true;
      });
  }, [payments, customerFilter, fromDate, toDate]);

  const hasFilters =
    customerFilter !== 'ALL' || statusFilter !== 'ALL' || fromDate !== '' || toDate !== '';

  const clearFilters = () => {
    setCustomerFilter('ALL');
    setStatusFilter('ALL');
    setFromDate('');
    setToDate('');
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#1B1530]">
            Payments & Outstanding
          </h1>
          <p className="text-sm text-[#5F5776] mt-0.5">
            Track partial and full payments, customer balances, and receipt history.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onRecordPayment()}
          className="inline-flex items-center justify-center gap-2 min-h-[46px] px-5 py-2.5 rounded-xl bg-[#5B21B6] hover:bg-[#4C1D95] active:scale-[0.98] text-white text-sm font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Record Payment</span>
        </button>
      </div>

      {/* 3 Summary KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
        <div className="bg-white border border-[#E7E3F3] rounded-2xl p-4 sm:p-5">
          <p className="text-xs sm:text-sm font-medium text-[#5F5776]">Total Sales</p>
          <p className="mt-1.5 font-mono tabular-nums text-xl sm:text-2xl font-semibold text-[#1B1530]">
            {formatINR(totalSales)}
          </p>
          <p className="mt-1 text-xs text-[#787091] tabular-nums">
            {invoices.length} saved {invoices.length === 1 ? 'invoice' : 'invoices'}
          </p>
        </div>

        <div className="bg-white border border-[#E7E3F3] rounded-2xl p-4 sm:p-5">
          <p className="text-xs sm:text-sm font-medium text-[#5F5776]">Total Received</p>
          <p className="mt-1.5 font-mono tabular-nums text-xl sm:text-2xl font-semibold text-[#15803D]">
            {formatINR(totalReceived)}
          </p>
          <p className="mt-1 text-xs text-[#787091] tabular-nums">
            {payments.length} payment {payments.length === 1 ? 'entry' : 'entries'}
          </p>
        </div>

        <div className="bg-white border border-[#E7E3F3] rounded-2xl p-4 sm:p-5">
          <p className="text-xs sm:text-sm font-medium text-[#5F5776]">Total Outstanding</p>
          <p className="mt-1.5 font-mono tabular-nums text-xl sm:text-2xl font-semibold text-[#B45309]">
            {formatINR(totalOutstanding)}
          </p>
          <p className="mt-1 text-xs text-[#787091] tabular-nums">
            {invoices.filter((i) => getInvoiceBalance(i) > 0).length} pending{' '}
            {invoices.filter((i) => getInvoiceBalance(i) > 0).length === 1 ? 'invoice' : 'invoices'}
          </p>
        </div>
      </div>

      {/* Section Segmented Tabs */}
      <div
        className="inline-flex p-1 bg-[#F2EFF9] rounded-xl w-full sm:w-auto overflow-x-auto"
        role="tablist"
        aria-label="Payment views"
      >
        {(
          [
            {id: 'INVOICES', label: 'All Invoices'},
            {id: 'OUTSTANDING', label: 'Customer Outstanding'},
            {id: 'HISTORY', label: 'Payment History'},
          ] as Array<{id: PaymentsTab; label: string}>
        ).map((tab) => {
          const active = subTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setSubTab(tab.id)}
              className={`flex-1 sm:flex-none min-h-[40px] px-4 py-1.5 rounded-lg text-xs sm:text-sm font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                active
                  ? 'bg-white text-[#5B21B6] shadow-xs'
                  : 'text-[#5F5776] hover:text-[#1B1530]'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Filters Toolbar */}
      <div className="bg-white border border-[#E7E3F3] rounded-2xl p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-end">
        <div>
          <label htmlFor="flt-customer" className="block text-xs font-medium text-[#5F5776] mb-1">
            Customer
          </label>
          <select
            id="flt-customer"
            value={customerFilter}
            onChange={(e) => setCustomerFilter(e.target.value)}
            className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-[#E7E3F3] bg-white text-sm text-[#1B1530] focus:border-[#5B21B6] outline-none"
          >
            <option value="ALL">All Customers</option>
            {customerOptions.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="flt-status" className="block text-xs font-medium text-[#5F5776] mb-1">
            Payment Status
          </label>
          <select
            id="flt-status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}
            disabled={subTab === 'HISTORY'}
            className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-[#E7E3F3] bg-white text-sm text-[#1B1530] disabled:bg-[#F8F7FC] disabled:text-[#787091] focus:border-[#5B21B6] outline-none"
          >
            <option value="ALL">All Statuses</option>
            <option value="PAID">Paid</option>
            <option value="PARTIAL">Partially Paid</option>
            <option value="PENDING">Unpaid</option>
          </select>
        </div>

        <div>
          <label htmlFor="flt-from" className="block text-xs font-medium text-[#5F5776] mb-1">
            From Date
          </label>
          <input
            id="flt-from"
            type="date"
            value={fromDate}
            onChange={(e) => setFromDate(e.target.value)}
            className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-[#E7E3F3] bg-white text-sm text-[#1B1530] focus:border-[#5B21B6] outline-none"
          />
        </div>

        <div className="flex items-end gap-2">
          <div className="flex-1">
            <label htmlFor="flt-to" className="block text-xs font-medium text-[#5F5776] mb-1">
              To Date
            </label>
            <input
              id="flt-to"
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-[#E7E3F3] bg-white text-sm text-[#1B1530] focus:border-[#5B21B6] outline-none"
            />
          </div>
          {hasFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="min-h-[42px] px-3 rounded-xl bg-[#F2EFF9] hover:bg-[#E7E3F3] text-xs font-semibold text-[#5B21B6] whitespace-nowrap cursor-pointer"
            >
              Clear
            </button>
          )}
        </div>
      </div>

      {/* Tab 1: All Sales Invoices */}
      {subTab === 'INVOICES' && (
        <div className="bg-white border border-[#E7E3F3] rounded-2xl overflow-hidden">
          {filteredInvoices.length === 0 ? (
            <div className="px-6 py-12 text-center">
              <p className="text-sm font-semibold text-[#1B1530]">No invoices match these filters</p>
              <p className="text-xs text-[#787091] mt-1">
                Try clearing filters or create a new sales invoice.
              </p>
            </div>
          ) : (
            <>
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[#E7E3F3] text-xs font-medium text-[#5F5776]">
                      <th className="py-3 px-5">Invoice</th>
                      <th className="py-3 px-4">Customer</th>
                      <th className="py-3 px-4 text-right">Amount</th>
                      <th className="py-3 px-4 text-right">Received</th>
                      <th className="py-3 px-4 text-right">Balance Due</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-5 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E7E3F3] text-sm">
                    {filteredInvoices.map((inv) => {
                      const bal = getInvoiceBalance(inv);
                      return (
                        <tr key={inv.id} className="hover:bg-[#F8F7FC] transition-colors">
                          <td className="py-3.5 px-5 whitespace-nowrap">
                            <p className="font-mono text-xs font-medium text-[#5B21B6]">
                              {inv.invoiceNumber}
                            </p>
                            <p className="text-xs text-[#787091]">{formatDateIN(inv.date)}</p>
                          </td>
                          <td className="py-3.5 px-4">
                            <p className="font-medium text-[#1B1530] truncate max-w-[200px]">
                              {inv.customer.name}
                            </p>
                            <button
                              type="button"
                              onClick={() =>
                                setHistoryCustomer({id: inv.customer.id, name: inv.customer.name})
                              }
                              className="text-xs text-[#5B21B6] hover:underline cursor-pointer"
                            >
                              View history
                            </button>
                          </td>
                          <td className="py-3.5 px-4 text-right font-mono tabular-nums font-medium text-[#1B1530] whitespace-nowrap">
                            {formatINR(inv.grandTotal)}
                          </td>
                          <td className="py-3.5 px-4 text-right font-mono tabular-nums text-[#15803D] whitespace-nowrap">
                            {formatINR(inv.paidAmount)}
                          </td>
                          <td
                            className={`py-3.5 px-4 text-right font-mono tabular-nums font-semibold whitespace-nowrap ${
                              bal > 0 ? 'text-[#B45309]' : 'text-[#5F5776]'
                            }`}
                          >
                            {formatINR(bal)}
                          </td>
                          <td className="py-3.5 px-4 whitespace-nowrap">
                            <span
                              className={`text-xs font-semibold ${getStatusTextClass(inv.paymentStatus)}`}
                            >
                              {getStatusLabel(inv.paymentStatus)}
                            </span>
                          </td>
                          <td className="py-3.5 px-5 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-1.5">
                              {bal > 0 && (
                                <button
                                  type="button"
                                  onClick={() => onRecordPayment(inv.customer.id, inv.id)}
                                  className="min-h-[36px] px-3 rounded-lg bg-[#F5F2FF] hover:bg-[#ECE5FF] text-[#5B21B6] text-xs font-semibold whitespace-nowrap cursor-pointer"
                                >
                                  Record Payment
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => onPreviewInvoice(inv)}
                                aria-label={`Preview ${inv.invoiceNumber}`}
                                className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-[#5F5776] hover:text-[#5B21B6] hover:bg-[#F2EFF9] cursor-pointer"
                              >
                                <Eye className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Mobile Invoice Cards */}
              <div className="md:hidden divide-y divide-[#E7E3F3]">
                {filteredInvoices.map((inv) => {
                  const bal = getInvoiceBalance(inv);
                  return (
                    <div key={inv.id} className="p-4 space-y-3">
                      <div className="flex items-start justify-between gap-3">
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
                        </div>
                        <span
                          className={`text-xs font-semibold shrink-0 ${getStatusTextClass(inv.paymentStatus)}`}
                        >
                          {getStatusLabel(inv.paymentStatus)}
                        </span>
                      </div>

                      <div className="grid grid-cols-3 gap-2 text-xs py-2.5 px-3 rounded-xl bg-[#F8F7FC]">
                        <div>
                          <p className="text-[#787091]">Total</p>
                          <p className="font-mono tabular-nums font-semibold text-[#1B1530] mt-0.5">
                            {formatINR(inv.grandTotal, false)}
                          </p>
                        </div>
                        <div>
                          <p className="text-[#787091]">Received</p>
                          <p className="font-mono tabular-nums font-semibold text-[#15803D] mt-0.5">
                            {formatINR(inv.paidAmount, false)}
                          </p>
                        </div>
                        <div>
                          <p className="text-[#787091]">Balance</p>
                          <p
                            className={`font-mono tabular-nums font-semibold mt-0.5 ${
                              bal > 0 ? 'text-[#B45309]' : 'text-[#5F5776]'
                            }`}
                          >
                            {formatINR(bal, false)}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            setHistoryCustomer({id: inv.customer.id, name: inv.customer.name})
                          }
                          className="min-h-[38px] px-3 rounded-lg bg-[#F2EFF9] text-[#1B1530] text-xs font-medium cursor-pointer"
                        >
                          History
                        </button>
                        <button
                          type="button"
                          onClick={() => onPreviewInvoice(inv)}
                          className="min-h-[38px] px-3 rounded-lg bg-[#F2EFF9] text-[#1B1530] text-xs font-medium cursor-pointer"
                        >
                          View
                        </button>
                        {bal > 0 && (
                          <button
                            type="button"
                            onClick={() => onRecordPayment(inv.customer.id, inv.id)}
                            className="min-h-[38px] px-3.5 rounded-lg bg-[#5B21B6] text-white text-xs font-semibold cursor-pointer"
                          >
                            Record Pay
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </div>
      )}

      {/* Tab 2: Customer Outstanding Report */}
      {subTab === 'OUTSTANDING' && (
        <div className="bg-white border border-[#E7E3F3] rounded-2xl overflow-hidden">
          {outstandingReport.length === 0 ? (
            <div className="px-6 py-12 text-center">
              <p className="text-sm font-semibold text-[#1B1530]">
                No customer records match these filters
              </p>
            </div>
          ) : (
            <div className="divide-y divide-[#E7E3F3]">
              {outstandingReport.map((row) => (
                <div
                  key={row.customerId}
                  className="p-4 sm:px-6 sm:py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="min-w-0">
                    <h2 className="text-sm sm:text-base font-semibold text-[#1B1530] truncate">
                      {row.customerName}
                    </h2>
                    <p className="text-xs text-[#787091] mt-0.5 tabular-nums">
                      +91 {row.mobile} · {row.invoiceCount}{' '}
                      {row.invoiceCount === 1 ? 'invoice' : 'invoices'}
                      {row.unpaidCount > 0 ? ` · ${row.unpaidCount} pending` : ' · All settled'}
                    </p>
                    <p className="text-xs text-[#5F5776] mt-1 font-mono tabular-nums">
                      Billed {formatINR(row.totalBilled)} · Received {formatINR(row.totalReceived)}
                    </p>
                  </div>

                  <div className="flex flex-wrap sm:flex-col items-center sm:items-end justify-between gap-2 shrink-0">
                    <div className="text-left sm:text-right">
                      <p className="text-[11px] text-[#787091]">Outstanding</p>
                      <p
                        className={`font-mono tabular-nums text-base sm:text-lg font-bold ${
                          row.totalOutstanding > 0 ? 'text-[#B45309]' : 'text-[#15803D]'
                        }`}
                      >
                        {formatINR(row.totalOutstanding)}
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          setHistoryCustomer({id: row.customerId, name: row.customerName})
                        }
                        className="min-h-[38px] px-3 rounded-lg bg-[#F2EFF9] hover:bg-[#E7E3F3] text-[#1B1530] text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <History className="w-3.5 h-3.5" />
                        <span>History</span>
                      </button>
                      {row.totalOutstanding > 0 && (
                        <button
                          type="button"
                          onClick={() => onRecordPayment(row.customerId)}
                          className="min-h-[38px] px-3 rounded-lg bg-[#5B21B6] hover:bg-[#4C1D95] text-white text-xs font-semibold cursor-pointer"
                        >
                          Collect
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Tab 3: Payment History */}
      {subTab === 'HISTORY' && (
        <div className="bg-white border border-[#E7E3F3] rounded-2xl overflow-hidden">
          {filteredPayments.length === 0 ? (
            <div className="px-6 py-12 text-center">
              <p className="text-sm font-semibold text-[#1B1530]">No payment entries found</p>
              <p className="text-xs text-[#787091] mt-1">
                Record a payment or adjust your customer/date filters.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-[#E7E3F3]">
              {filteredPayments.map((pay) => (
                <div
                  key={pay.id}
                  className="px-4 sm:px-6 py-3.5 flex items-start justify-between gap-4"
                >
                  <div className="min-w-0">
                    <p className="text-xs text-[#787091]">
                      <span className="font-mono font-medium text-[#5B21B6]">
                        {pay.invoiceNumber}
                      </span>
                      {' · '}
                      <span>{formatDateIN(pay.date)}</span>
                      {' · '}
                      <span className="font-semibold text-[#1B1530]">{pay.method}</span>
                    </p>
                    <p className="text-sm font-semibold text-[#1B1530] truncate mt-0.5">
                      {pay.customerName}
                    </p>
                    {(pay.referenceNumber || pay.notes) && (
                      <p className="text-xs text-[#5F5776] mt-0.5 truncate">
                        {pay.referenceNumber ? `Ref: ${pay.referenceNumber}` : ''}
                        {pay.referenceNumber && pay.notes ? ' · ' : ''}
                        {pay.notes ?? ''}
                      </p>
                    )}
                  </div>
                  <p className="font-mono tabular-nums text-sm sm:text-base font-semibold text-[#15803D] whitespace-nowrap shrink-0">
                    +{formatINR(pay.amount)}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Customer Payment History Modal */}
      <CustomerPaymentHistoryModal
        isOpen={historyCustomer !== null}
        onClose={() => setHistoryCustomer(null)}
        customerId={historyCustomer?.id ?? null}
        customerName={historyCustomer?.name ?? ''}
        invoices={invoices}
        payments={payments}
        onRecordPaymentForCustomer={(cId, iId) => onRecordPayment(cId, iId)}
      />
    </div>
  );
}
