import {useMemo} from 'react';
import {
  ArrowRight,
  IndianRupee,
  Package,
  Plus,
  ShoppingBag,
  TrendingUp,
  UserPlus,
  Users,
  Wallet,
} from 'lucide-react';
import type {ActiveTab, BusinessProfile, Customer, Invoice, PaymentRecord, Product} from '../types';
import type {Translations} from '../i18n/translations';
import {formatDateIN, formatINR, getInvoiceBalance, round2} from '../utils/billing';
import {SalesOverviewChart} from './SalesOverviewChart';

interface DashboardViewProps {
  t: Translations;
  business: BusinessProfile;
  invoices: Invoice[];
  customers: Customer[];
  products: Product[];
  payments: PaymentRecord[];
  onNavigate: (tab: ActiveTab) => void;
  onPreviewInvoice: (invoice: Invoice) => void;
  onQuickAddCustomer: () => void;
  onQuickAddProduct: () => void;
  onQuickRecordPayment: () => void;
  onOpenOutstanding: () => void;
}

function getStatusLabel(status: Invoice['paymentStatus'], t: Translations): string {
  if (status === 'PAID') return t.paid;
  if (status === 'PARTIAL') return t.partiallyPaid;
  return t.unpaid;
}

export function DashboardView({
  t,
  business,
  invoices,
  customers,
  products,
  payments,
  onNavigate,
  onPreviewInvoice,
  onQuickAddCustomer,
  onQuickAddProduct,
  onQuickRecordPayment,
  onOpenOutstanding,
}: DashboardViewProps) {
  const totalSales = useMemo(
    () => round2(invoices.reduce((sum, inv) => sum + inv.grandTotal, 0)),
    [invoices],
  );
  const totalPurchases = useMemo(
    () =>
      round2(
        products.reduce((sum, prod) => sum + (prod.purchasePrice ?? 0) * Math.max(0, prod.stock), 0),
      ),
    [products],
  );
  const totalReceived = useMemo(
    () => round2(invoices.reduce((sum, inv) => sum + inv.paidAmount, 0)),
    [invoices],
  );
  const totalOutstanding = useMemo(
    () => round2(invoices.reduce((sum, inv) => sum + getInvoiceBalance(inv), 0)),
    [invoices],
  );

  const collectionRate =
    totalSales > 0 ? Math.min(100, Math.round((totalReceived / totalSales) * 100)) : 0;

  const recentInvoices = useMemo(
    () =>
      [...invoices]
        .sort((a, b) =>
          a.date < b.date ? 1 : a.date > b.date ? -1 : b.createdAt.localeCompare(a.createdAt),
        )
        .slice(0, 6),
    [invoices],
  );

  const recentPayments = useMemo(
    () =>
      [...payments]
        .sort((a, b) =>
          a.date < b.date ? 1 : a.date > b.date ? -1 : b.createdAt.localeCompare(a.createdAt),
        )
        .slice(0, 5),
    [payments],
  );

  const lowStockCount = products.filter((p) => p.stock <= (p.minStockLevel ?? 5)).length;
  const pendingBillsCount = invoices.filter((inv) => getInvoiceBalance(inv) > 0).length;

  return (
    <div className="space-y-6 text-[#1E293B]">
      {/* Quick Actions Bar */}
      <section aria-label="Quick Actions" className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <button
          type="button"
          onClick={() => onNavigate('create')}
          className="min-h-[50px] px-4 py-3 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] active:scale-[0.98] text-white text-sm font-semibold shadow-xs flex items-center justify-center gap-2 transition-all cursor-pointer whitespace-nowrap"
        >
          <Plus className="w-4 h-4 shrink-0" />
          <span className="truncate">{t.quickCreateInvoice}</span>
        </button>

        <button
          type="button"
          onClick={onQuickAddCustomer}
          className="min-h-[50px] px-4 py-3 rounded-xl bg-white hover:bg-[#EFF6FF] border border-[#DBEAFE] text-[#1E293B] text-sm font-semibold shadow-xs flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
        >
          <UserPlus className="w-4 h-4 text-[#2563EB] shrink-0" />
          <span className="truncate">{t.quickAddCustomer}</span>
        </button>

        <button
          type="button"
          onClick={onQuickAddProduct}
          className="min-h-[50px] px-4 py-3 rounded-xl bg-white hover:bg-[#EFF6FF] border border-[#DBEAFE] text-[#1E293B] text-sm font-semibold shadow-xs flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
        >
          <Package className="w-4 h-4 text-[#2563EB] shrink-0" />
          <span className="truncate">{t.quickAddProduct}</span>
        </button>

        <button
          type="button"
          onClick={onQuickRecordPayment}
          className="min-h-[50px] px-4 py-3 rounded-xl bg-white hover:bg-[#EFF6FF] border border-[#DBEAFE] text-[#1E293B] text-sm font-semibold shadow-xs flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
        >
          <IndianRupee className="w-4 h-4 text-[#2563EB] shrink-0" />
          <span className="truncate">{t.quickRecordPayment}</span>
        </button>
      </section>

      {/* 6 Summary Cards */}
      <section
        aria-label="Business summary metrics"
        className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4"
      >
        <div className="bg-white rounded-2xl border border-[#DBEAFE] shadow-xs p-4 sm:p-5 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs sm:text-sm font-medium text-[#64748B]">{t.totalSales}</span>
            <span className="w-9 h-9 rounded-xl bg-[#EFF6FF] text-[#2563EB] flex items-center justify-center shrink-0">
              <TrendingUp className="w-4 h-4" />
            </span>
          </div>
          <div>
            <p className="font-mono tabular-nums text-xl sm:text-2xl font-bold text-[#1E293B] tracking-tight break-words">
              {formatINR(totalSales, false)}
            </p>
            <p className="text-xs text-[#64748B] mt-1 tabular-nums">
              {invoices.length} {invoices.length === 1 ? 'invoice' : 'invoices'} billed
            </p>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-[#DBEAFE] shadow-xs p-4 sm:p-5 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs sm:text-sm font-medium text-[#64748B]">{t.totalPurchases}</span>
            <span className="w-9 h-9 rounded-xl bg-[#EFF6FF] text-[#2563EB] flex items-center justify-center shrink-0">
              <ShoppingBag className="w-4 h-4" />
            </span>
          </div>
          <div>
            <p className="font-mono tabular-nums text-xl sm:text-2xl font-bold text-[#1E293B] tracking-tight break-words">
              {formatINR(totalPurchases, false)}
            </p>
            <p className="text-xs text-[#64748B] mt-1">Stock value at purchase cost</p>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-[#DBEAFE] shadow-xs p-4 sm:p-5 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs sm:text-sm font-medium text-[#64748B]">{t.totalReceived}</span>
            <span className="w-9 h-9 rounded-xl bg-[#EFF6FF] text-[#2563EB] flex items-center justify-center shrink-0">
              <Wallet className="w-4 h-4" />
            </span>
          </div>
          <div>
            <p className="font-mono tabular-nums text-xl sm:text-2xl font-bold text-[#1E293B] tracking-tight break-words">
              {formatINR(totalReceived, false)}
            </p>
            <p className="text-xs text-[#15803D] font-medium mt-1 tabular-nums">
              {collectionRate}% collected
            </p>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-[#DBEAFE] shadow-xs p-4 sm:p-5 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs sm:text-sm font-medium text-[#64748B]">{t.totalOutstanding}</span>
            <span className="w-9 h-9 rounded-xl bg-[#EFF6FF] text-[#2563EB] flex items-center justify-center shrink-0">
              <IndianRupee className="w-4 h-4" />
            </span>
          </div>
          <div>
            <p className="font-mono tabular-nums text-xl sm:text-2xl font-bold text-[#1E293B] tracking-tight break-words">
              {formatINR(totalOutstanding, false)}
            </p>
            <button
              type="button"
              onClick={onOpenOutstanding}
              className="text-xs text-[#2563EB] hover:underline font-medium mt-1 tabular-nums cursor-pointer"
            >
              {pendingBillsCount} pending {pendingBillsCount === 1 ? 'bill' : 'bills'} · {t.viewAll}
            </button>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-[#DBEAFE] shadow-xs p-4 sm:p-5 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs sm:text-sm font-medium text-[#64748B]">{t.totalCustomers}</span>
            <span className="w-9 h-9 rounded-xl bg-[#EFF6FF] text-[#2563EB] flex items-center justify-center shrink-0">
              <Users className="w-4 h-4" />
            </span>
          </div>
          <div>
            <p className="font-mono tabular-nums text-xl sm:text-2xl font-bold text-[#1E293B] tracking-tight">
              {customers.length}
            </p>
            <button
              type="button"
              onClick={() => onNavigate('customers')}
              className="text-xs text-[#2563EB] hover:underline font-medium mt-1 cursor-pointer"
            >
              {t.navCustomers}
            </button>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-[#DBEAFE] shadow-xs p-4 sm:p-5 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs sm:text-sm font-medium text-[#64748B]">{t.totalProducts}</span>
            <span className="w-9 h-9 rounded-xl bg-[#EFF6FF] text-[#2563EB] flex items-center justify-center shrink-0">
              <Package className="w-4 h-4" />
            </span>
          </div>
          <div>
            <p className="font-mono tabular-nums text-xl sm:text-2xl font-bold text-[#1E293B] tracking-tight">
              {products.length}
            </p>
            <button
              type="button"
              onClick={() => onNavigate('products')}
              className="text-xs text-[#64748B] hover:text-[#2563EB] font-medium mt-1 tabular-nums cursor-pointer"
            >
              {lowStockCount > 0 ? `${lowStockCount} low stock alert` : 'All stock healthy'}
            </button>
          </div>
        </div>
      </section>

      {/* Sales Analytics Chart + Payment Summary */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5 items-stretch">
        <div className="xl:col-span-2">
          <SalesOverviewChart invoices={invoices} t={t} />
        </div>

        {/* Payment Summary */}
        <section className="bg-white rounded-2xl border border-[#DBEAFE] shadow-xs p-5 sm:p-6 flex flex-col gap-5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-semibold text-[#1E293B]">{t.paymentSummary}</h2>
            <button
              type="button"
              onClick={() => onNavigate('payments')}
              className="text-xs font-semibold text-[#2563EB] hover:underline whitespace-nowrap cursor-pointer"
            >
              {t.viewAll}
            </button>
          </div>

          {/* Received vs Pending Breakdown */}
          <div className="p-4 rounded-xl bg-[#EFF6FF] space-y-3">
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-xs font-medium text-[#475569]">{t.collectionProgress}</span>
              <span className="font-mono tabular-nums text-sm font-bold text-[#2563EB]">
                {collectionRate}%
              </span>
            </div>
            <div
              className="h-2.5 w-full bg-[#DBEAFE] rounded-full overflow-hidden"
              role="progressbar"
              aria-valuenow={collectionRate}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Collection progress"
            >
              <div
                className="h-full bg-[#2563EB] rounded-full transition-all duration-300"
                style={{width: `${collectionRate}%`}}
              />
            </div>
            <div className="grid grid-cols-2 gap-3 pt-1">
              <div>
                <p className="text-[11px] text-[#64748B]">{t.totalReceived}</p>
                <p className="font-mono tabular-nums text-sm font-bold text-[#15803D] mt-0.5">
                  {formatINR(totalReceived, false)}
                </p>
              </div>
              <div>
                <p className="text-[11px] text-[#64748B]">{t.pendingPayments}</p>
                <p className="font-mono tabular-nums text-sm font-bold text-[#B45309] mt-0.5">
                  {formatINR(totalOutstanding, false)}
                </p>
              </div>
            </div>
          </div>

          {/* Recent Payments List */}
          <div className="flex-1 flex flex-col">
            <h3 className="text-xs font-semibold text-[#64748B] mb-2.5">{t.recentPayments}</h3>
            {recentPayments.length === 0 ? (
              <div className="flex-1 flex items-center justify-center py-6 px-3 rounded-xl bg-[#F8FAFC] text-center">
                <p className="text-xs text-[#64748B]">{t.noPaymentsYet}</p>
              </div>
            ) : (
              <div className="divide-y divide-[#E2E8F0]">
                {recentPayments.map((pay) => (
                  <div
                    key={pay.id}
                    className="py-2.5 flex items-center justify-between gap-3 first:pt-0 last:pb-0"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[#1E293B] truncate">
                        {pay.customerName}
                      </p>
                      <p className="text-[11px] text-[#64748B] mt-0.5">
                        {pay.method} · {formatDateIN(pay.date)}
                      </p>
                    </div>
                    <span className="font-mono tabular-nums text-xs font-semibold text-[#15803D] whitespace-nowrap shrink-0">
                      +{formatINR(pay.amount, false)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      </div>

      {/* Recent Sales Invoices Table */}
      <section className="bg-white rounded-2xl border border-[#DBEAFE] shadow-xs overflow-hidden">
        <div className="flex items-center justify-between gap-4 px-5 sm:px-6 py-4 border-b border-[#E2E8F0]">
          <div>
            <h2 className="text-base font-semibold text-[#1E293B]">{t.recentSalesInvoices}</h2>
            <p className="text-xs text-[#64748B] mt-0.5">{business.name}</p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('invoices')}
            className="inline-flex items-center gap-1 text-sm font-semibold text-[#2563EB] hover:text-[#1D4ED8] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>{t.viewAll}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        {recentInvoices.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <p className="text-sm font-semibold text-[#1E293B]">{t.noInvoicesYet}</p>
            <p className="text-xs text-[#64748B] mt-1">
              Create your first invoice to populate recent transactions.
            </p>
            <button
              type="button"
              onClick={() => onNavigate('create')}
              className="mt-4 inline-flex items-center gap-2 min-h-[44px] px-5 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-sm font-semibold transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{t.quickCreateInvoice}</span>
            </button>
          </div>
        ) : (
          <>
            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#EFF6FF]/60 border-b border-[#E2E8F0] text-xs font-semibold text-[#475569]">
                    <th className="py-3 px-6">{t.colInvoiceNumber}</th>
                    <th className="py-3 px-4">{t.colCustomerName}</th>
                    <th className="py-3 px-4">{t.colDate}</th>
                    <th className="py-3 px-4 text-right">{t.colAmount}</th>
                    <th className="py-3 px-6 text-right">{t.colPaymentStatus}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0] text-sm">
                  {recentInvoices.map((inv) => {
                    const statusColor =
                      inv.paymentStatus === 'PAID'
                        ? 'text-[#15803D]'
                        : inv.paymentStatus === 'PARTIAL'
                          ? 'text-[#B45309]'
                          : 'text-[#B91C1C]';

                    return (
                      <tr
                        key={inv.id}
                        onClick={() => onPreviewInvoice(inv)}
                        className="hover:bg-[#EFF6FF]/50 transition-colors cursor-pointer"
                      >
                        <td className="py-3.5 px-6 font-mono text-xs font-semibold text-[#2563EB] whitespace-nowrap">
                          {inv.invoiceNumber}
                        </td>
                        <td className="py-3.5 px-4 font-medium text-[#1E293B]">
                          {inv.customer.name}
                        </td>
                        <td className="py-3.5 px-4 text-xs text-[#64748B] whitespace-nowrap">
                          {formatDateIN(inv.date)}
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono tabular-nums font-semibold text-[#1E293B] whitespace-nowrap">
                          {formatINR(inv.grandTotal)}
                        </td>
                        <td className="py-3.5 px-6 text-right whitespace-nowrap">
                          <span className={`text-xs font-semibold ${statusColor}`}>
                            {getStatusLabel(inv.paymentStatus, t)}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile Cards */}
            <div className="md:hidden divide-y divide-[#E2E8F0]">
              {recentInvoices.map((inv) => {
                const statusColor =
                  inv.paymentStatus === 'PAID'
                    ? 'text-[#15803D]'
                    : inv.paymentStatus === 'PARTIAL'
                      ? 'text-[#B45309]'
                      : 'text-[#B91C1C]';

                return (
                  <button
                    key={inv.id}
                    type="button"
                    onClick={() => onPreviewInvoice(inv)}
                    className="w-full text-left p-4 hover:bg-[#EFF6FF]/50 flex items-center justify-between gap-3 cursor-pointer"
                  >
                    <div className="min-w-0">
                      <p className="text-xs text-[#64748B]">
                        <span className="font-mono font-semibold text-[#2563EB]">
                          {inv.invoiceNumber}
                        </span>
                        {' · '}
                        {formatDateIN(inv.date)}
                      </p>
                      <p className="text-sm font-semibold text-[#1E293B] truncate mt-0.5">
                        {inv.customer.name}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="font-mono tabular-nums text-sm font-bold text-[#1E293B]">
                        {formatINR(inv.grandTotal)}
                      </p>
                      <p className={`text-xs font-semibold mt-0.5 ${statusColor}`}>
                        {getStatusLabel(inv.paymentStatus, t)}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </>
        )}
      </section>
    </div>
  );
}
