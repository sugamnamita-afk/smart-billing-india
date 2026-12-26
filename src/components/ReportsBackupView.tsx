import React, {useMemo, useRef, useState} from 'react';
import {Download, Trash2, Upload} from 'lucide-react';
import type {BusinessProfile, Customer, Invoice, PaymentRecord, Product} from '../types';
import type {Translations} from '../i18n/translations';
import {formatINR, getInvoiceBalance, round2} from '../utils/billing';
import {ModalSheet} from './ModalSheet';

interface BackupPayload {
  version: number;
  exportedAt: string;
  business: BusinessProfile;
  customers: Customer[];
  products: Product[];
  invoices: Invoice[];
  payments: PaymentRecord[];
}

interface ReportsBackupViewProps {
  t: Translations;
  business: BusinessProfile;
  customers: Customer[];
  products: Product[];
  invoices: Invoice[];
  payments: PaymentRecord[];
  onRestoreBackup: (payload: {
    business: BusinessProfile;
    customers: Customer[];
    products: Product[];
    invoices: Invoice[];
    payments: PaymentRecord[];
  }) => void;
  onClearAllData: () => void;
}

export function ReportsBackupView({
  t,
  business,
  customers,
  products,
  invoices,
  payments,
  onRestoreBackup,
  onClearAllData,
}: ReportsBackupViewProps) {
  const [subTab, setSubTab] = useState<'REPORTS' | 'BACKUP'>('REPORTS');
  const [backupError, setBackupError] = useState('');
  const [pendingRestore, setPendingRestore] = useState<BackupPayload | null>(null);
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const report = useMemo(() => {
    const totalSales = round2(invoices.reduce((s, i) => s + i.grandTotal, 0));
    const totalTaxable = round2(invoices.reduce((s, i) => s + i.subtotal, 0));
    const totalCgst = round2(invoices.reduce((s, i) => s + i.cgstTotal, 0));
    const totalSgst = round2(invoices.reduce((s, i) => s + i.sgstTotal, 0));
    const totalIgst = round2(invoices.reduce((s, i) => s + i.igstTotal, 0));
    const totalTax = round2(totalCgst + totalSgst + totalIgst);
    const totalReceived = round2(invoices.reduce((s, i) => s + i.paidAmount, 0));
    const totalOutstanding = round2(invoices.reduce((s, i) => s + getInvoiceBalance(i), 0));

    const paidCount = invoices.filter((i) => i.paymentStatus === 'PAID').length;
    const partialCount = invoices.filter((i) => i.paymentStatus === 'PARTIAL').length;
    const unpaidCount = invoices.filter((i) => i.paymentStatus === 'PENDING').length;

    const totalPurchaseStockValue = round2(
      products.reduce((s, p) => s + (p.purchasePrice ?? 0) * Math.max(0, p.stock), 0),
    );
    const totalSellingStockValue = round2(
      products.reduce((s, p) => s + p.price * Math.max(0, p.stock), 0),
    );
    const potentialGrossMargin = round2(totalSellingStockValue - totalPurchaseStockValue);

    return {
      totalSales,
      totalTaxable,
      totalCgst,
      totalSgst,
      totalIgst,
      totalTax,
      totalReceived,
      totalOutstanding,
      paidCount,
      partialCount,
      unpaidCount,
      totalPurchaseStockValue,
      totalSellingStockValue,
      potentialGrossMargin,
    };
  }, [invoices, products]);

  const handleExportCsv = () => {
    const header = [
      'Invoice Number',
      'Date',
      'Customer',
      'Mode',
      'Supply Type',
      'Taxable Amount',
      'CGST',
      'SGST',
      'IGST',
      'Round Off',
      'Grand Total',
      'Paid Amount',
      'Balance Due',
      'Status',
    ];

    const escapeCsv = (val: string | number) => {
      const str = String(val);
      return str.includes(',') || str.includes('"') || str.includes('\n')
        ? `"${str.replace(/"/g, '""')}"`
        : str;
    };

    const rows = invoices.map((inv) => [
      inv.invoiceNumber,
      inv.date,
      inv.customer.name,
      inv.billingMode,
      inv.billingMode === 'GST' ? inv.supplyType : 'NONE',
      inv.subtotal.toFixed(2),
      inv.cgstTotal.toFixed(2),
      inv.sgstTotal.toFixed(2),
      inv.igstTotal.toFixed(2),
      inv.roundOff.toFixed(2),
      inv.grandTotal.toFixed(2),
      inv.paidAmount.toFixed(2),
      getInvoiceBalance(inv).toFixed(2),
      inv.paymentStatus === 'PAID'
        ? 'Paid'
        : inv.paymentStatus === 'PARTIAL'
          ? 'Partially Paid'
          : 'Unpaid',
    ]);

    const csvContent = [header, ...rows].map((r) => r.map(escapeCsv).join(',')).join('\n');
    const blob = new Blob([csvContent], {type: 'text/csv;charset=utf-8;'});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `smart-billing-sales-report-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDownloadBackup = () => {
    const payload: BackupPayload = {
      version: 1,
      exportedAt: new Date().toISOString(),
      business,
      customers,
      products,
      invoices,
      payments,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `smart-billing-india-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleBackupFileSelected = (e: React.ChangeEvent<HTMLInputElement>) => {
    setBackupError('');
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as Partial<BackupPayload>;
        if (
          !parsed ||
          typeof parsed !== 'object' ||
          !parsed.business ||
          !Array.isArray(parsed.customers) ||
          !Array.isArray(parsed.products) ||
          !Array.isArray(parsed.invoices)
        ) {
          setBackupError(
            'Invalid backup file. Please choose a JSON backup exported from Smart Billing India.',
          );
          return;
        }
        setPendingRestore({
          version: parsed.version ?? 1,
          exportedAt: parsed.exportedAt ?? new Date().toISOString(),
          business: parsed.business,
          customers: parsed.customers,
          products: parsed.products,
          invoices: parsed.invoices,
          payments: Array.isArray(parsed.payments) ? parsed.payments : [],
        });
      } catch {
        setBackupError('Could not read this file as valid JSON backup data.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="space-y-5 text-[#1E293B]">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">{t.reportsAndBackup}</h1>
          <p className="text-sm text-[#64748B] mt-0.5">
            Sales & purchase valuation reports, CSV export, and local JSON backup/restore.
          </p>
        </div>

        <div
          className="inline-flex p-1 bg-[#EFF6FF] rounded-xl self-start sm:self-auto"
          role="tablist"
          aria-label="Reports and backup sections"
        >
          <button
            type="button"
            role="tab"
            aria-selected={subTab === 'REPORTS'}
            onClick={() => setSubTab('REPORTS')}
            className={`min-h-[38px] px-4 py-1.5 rounded-lg text-xs sm:text-sm font-semibold whitespace-nowrap transition-colors cursor-pointer ${
              subTab === 'REPORTS'
                ? 'bg-[#2563EB] text-white'
                : 'text-[#475569] hover:text-[#1E293B]'
            }`}
          >
            {t.salesReportTab}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={subTab === 'BACKUP'}
            onClick={() => setSubTab('BACKUP')}
            className={`min-h-[38px] px-4 py-1.5 rounded-lg text-xs sm:text-sm font-semibold whitespace-nowrap transition-colors cursor-pointer ${
              subTab === 'BACKUP'
                ? 'bg-[#2563EB] text-white'
                : 'text-[#475569] hover:text-[#1E293B]'
            }`}
          >
            {t.backupRestoreTab}
          </button>
        </div>
      </div>

      {subTab === 'REPORTS' ? (
        <div className="space-y-5">
          {/* Sales & GST Summary Card */}
          <section className="bg-white border border-[#DBEAFE] rounded-2xl shadow-xs p-5 sm:p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold text-[#1E293B]">Sales & GST Summary</h2>
                <p className="text-xs text-[#64748B] mt-0.5 tabular-nums">
                  {invoices.length} invoices · {report.paidCount} paid · {report.partialCount}{' '}
                  partially paid · {report.unpaidCount} unpaid
                </p>
              </div>
              <button
                type="button"
                disabled={invoices.length === 0}
                onClick={handleExportCsv}
                className="inline-flex items-center gap-2 min-h-[42px] px-4 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] disabled:opacity-50 text-white text-xs sm:text-sm font-semibold whitespace-nowrap cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>{t.downloadCsv}</span>
              </button>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
              <div className="p-4 rounded-xl bg-[#EFF6FF]/60">
                <p className="text-xs text-[#64748B]">Taxable Value</p>
                <p className="font-mono tabular-nums text-lg font-bold text-[#1E293B] mt-1">
                  {formatINR(report.totalTaxable)}
                </p>
              </div>
              <div className="p-4 rounded-xl bg-[#EFF6FF]/60">
                <p className="text-xs text-[#64748B]">CGST + SGST</p>
                <p className="font-mono tabular-nums text-lg font-bold text-[#1E293B] mt-1">
                  {formatINR(round2(report.totalCgst + report.totalSgst))}
                </p>
                <p className="text-[11px] font-mono text-[#64748B] mt-0.5">
                  {formatINR(report.totalCgst, false)} + {formatINR(report.totalSgst, false)}
                </p>
              </div>
              <div className="p-4 rounded-xl bg-[#EFF6FF]/60">
                <p className="text-xs text-[#64748B]">IGST</p>
                <p className="font-mono tabular-nums text-lg font-bold text-[#1E293B] mt-1">
                  {formatINR(report.totalIgst)}
                </p>
              </div>
              <div className="p-4 rounded-xl bg-[#EFF6FF]">
                <p className="text-xs font-medium text-[#2563EB]">Total Sales (Incl. GST)</p>
                <p className="font-mono tabular-nums text-lg font-bold text-[#2563EB] mt-1">
                  {formatINR(report.totalSales)}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-4 border-t border-[#E2E8F0]">
              <div>
                <p className="text-xs text-[#64748B]">{t.totalReceived}</p>
                <p className="font-mono tabular-nums text-base font-bold text-[#15803D] mt-0.5">
                  {formatINR(report.totalReceived)}
                </p>
              </div>
              <div>
                <p className="text-xs text-[#64748B]">{t.totalOutstanding}</p>
                <p className="font-mono tabular-nums text-base font-bold text-[#B45309] mt-0.5">
                  {formatINR(report.totalOutstanding)}
                </p>
              </div>
            </div>
          </section>

          {/* Purchase & Inventory Valuation Report */}
          <section className="bg-white border border-[#DBEAFE] rounded-2xl shadow-xs overflow-hidden">
            <div className="px-5 sm:px-6 py-4 border-b border-[#E2E8F0]">
              <h2 className="text-base font-semibold text-[#1E293B]">
                Purchase & Inventory Valuation Report
              </h2>
              <p className="text-xs text-[#64748B] mt-0.5">
                Calculated from each product&apos;s purchase price, selling price, and current stock.
              </p>
            </div>

            <div className="p-5 sm:p-6 grid grid-cols-1 sm:grid-cols-3 gap-3 border-b border-[#E2E8F0]">
              <div className="p-4 rounded-xl bg-[#F8FAFC]">
                <p className="text-xs text-[#64748B]">Stock Purchase Value</p>
                <p className="font-mono tabular-nums text-lg font-bold text-[#1E293B] mt-1">
                  {formatINR(report.totalPurchaseStockValue)}
                </p>
              </div>
              <div className="p-4 rounded-xl bg-[#F8FAFC]">
                <p className="text-xs text-[#64748B]">Stock Selling Value</p>
                <p className="font-mono tabular-nums text-lg font-bold text-[#1E293B] mt-1">
                  {formatINR(report.totalSellingStockValue)}
                </p>
              </div>
              <div className="p-4 rounded-xl bg-[#EFF6FF]">
                <p className="text-xs text-[#2563EB] font-medium">Estimated Stock Margin</p>
                <p className="font-mono tabular-nums text-lg font-bold text-[#2563EB] mt-1">
                  {formatINR(report.potentialGrossMargin)}
                </p>
              </div>
            </div>

            {products.length === 0 ? (
              <div className="px-6 py-10 text-center text-sm text-[#64748B]">
                No products in inventory yet.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse min-w-[560px]">
                  <thead>
                    <tr className="bg-[#EFF6FF]/60 border-b border-[#E2E8F0] text-xs font-semibold text-[#475569]">
                      <th className="py-3 px-5">Product</th>
                      <th className="py-3 px-4 text-right">Stock</th>
                      <th className="py-3 px-4 text-right">Purchase Rate</th>
                      <th className="py-3 px-4 text-right">Sell Rate</th>
                      <th className="py-3 px-5 text-right">Stock Cost</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2E8F0] text-sm">
                    {products.map((prod) => {
                      const cost = round2((prod.purchasePrice ?? 0) * Math.max(0, prod.stock));
                      return (
                        <tr key={prod.id} className="hover:bg-[#EFF6FF]/40">
                          <td className="py-3 px-5">
                            <p className="font-medium text-[#1E293B]">{prod.name}</p>
                            <p className="text-xs text-[#64748B] font-mono">
                              {prod.code} · GST {prod.gstRate}%
                            </p>
                          </td>
                          <td className="py-3 px-4 text-right font-mono tabular-nums">
                            {prod.stock} {prod.unit}
                          </td>
                          <td className="py-3 px-4 text-right font-mono tabular-nums text-[#64748B]">
                            {prod.purchasePrice !== undefined ? formatINR(prod.purchasePrice) : '—'}
                          </td>
                          <td className="py-3 px-4 text-right font-mono tabular-nums">
                            {formatINR(prod.price)}
                          </td>
                          <td className="py-3 px-5 text-right font-mono tabular-nums font-semibold">
                            {formatINR(cost)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      ) : (
        <div className="space-y-5">
          {backupError && (
            <div
              role="alert"
              className="px-4 py-3 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-[#B91C1C] text-sm font-medium"
            >
              {backupError}
            </div>
          )}

          {/* Export Backup */}
          <section className="bg-white border border-[#DBEAFE] rounded-2xl shadow-xs p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-semibold text-[#1E293B]">{t.downloadBackup}</h2>
              <p className="text-xs text-[#64748B] mt-1 tabular-nums">
                Saves {customers.length} customers, {products.length} products, {invoices.length}{' '}
                invoices, and {payments.length} payment entries into one portable JSON file.
              </p>
            </div>
            <button
              type="button"
              onClick={handleDownloadBackup}
              className="inline-flex items-center justify-center gap-2 min-h-[46px] px-5 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>Download Backup</span>
            </button>
          </section>

          {/* Restore Backup */}
          <section className="bg-white border border-[#DBEAFE] rounded-2xl shadow-xs p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-semibold text-[#1E293B]">{t.restoreBackup}</h2>
              <p className="text-xs text-[#64748B] mt-1">
                Import a previously exported Smart Billing India JSON file to restore all records.
              </p>
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              onChange={handleBackupFileSelected}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center justify-center gap-2 min-h-[46px] px-5 rounded-xl bg-[#EFF6FF] hover:bg-[#DBEAFE] text-[#2563EB] text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Upload className="w-4 h-4" />
              <span>Choose Backup File</span>
            </button>
          </section>

          {/* Start Fresh (Clear Sample/All Data) */}
          <section className="bg-white border border-[#FECACA] rounded-2xl shadow-xs p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-semibold text-[#B91C1C]">
                Start Fresh — {t.clearAllData}
              </h2>
              <p className="text-xs text-[#64748B] mt-1">
                Remove sample demo data (or all current records) so you can enter your real business
                entries cleanly. Export a backup first if you want to keep current data.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setConfirmClearOpen(true)}
              className="inline-flex items-center justify-center gap-2 min-h-[46px] px-5 rounded-xl bg-[#FEF2F2] hover:bg-[#FEE2E2] text-[#B91C1C] text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
              <span>{t.clearAllData}</span>
            </button>
          </section>
        </div>
      )}

      {/* Confirm Restore Modal */}
      <ModalSheet
        isOpen={pendingRestore !== null}
        onClose={() => setPendingRestore(null)}
        title="Confirm Backup Restore"
        subtitle="Review the records inside this backup before restoring."
        maxWidthClass="sm:max-w-md"
      >
        {pendingRestore && (
          <div className="space-y-4">
            <div className="p-4 rounded-xl bg-[#EFF6FF] text-xs space-y-1 text-[#1E293B] tabular-nums">
              <p className="font-semibold">{pendingRestore.business.name}</p>
              <p>
                {pendingRestore.customers.length} customers · {pendingRestore.products.length}{' '}
                products
              </p>
              <p>
                {pendingRestore.invoices.length} invoices · {pendingRestore.payments.length}{' '}
                payments
              </p>
            </div>
            <p className="text-xs text-[#64748B]">
              Restoring will replace your currently saved browser data with this backup file.
            </p>
            <div className="flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setPendingRestore(null)}
                className="min-h-[44px] px-4 rounded-xl bg-[#F1F5F9] text-[#1E293B] text-sm font-medium cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  onRestoreBackup({
                    business: pendingRestore.business,
                    customers: pendingRestore.customers,
                    products: pendingRestore.products,
                    invoices: pendingRestore.invoices,
                    payments: pendingRestore.payments,
                  });
                  setPendingRestore(null);
                }}
                className="min-h-[44px] px-5 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-sm font-semibold cursor-pointer"
              >
                Restore Now
              </button>
            </div>
          </div>
        )}
      </ModalSheet>

      {/* Confirm Clear All Data Modal */}
      <ModalSheet
        isOpen={confirmClearOpen}
        onClose={() => setConfirmClearOpen(false)}
        title="Clear All Business Data"
        subtitle="This removes all customers, products, invoices, and payments stored locally."
        maxWidthClass="sm:max-w-md"
      >
        <div className="space-y-4">
          <p className="text-sm text-[#1E293B] leading-relaxed">
            Your business profile will stay saved, while all sample or recorded customers, products,
            invoices, and payment entries will be cleared so you can start with real data.
          </p>
          <div className="flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={() => setConfirmClearOpen(false)}
              className="min-h-[44px] px-4 rounded-xl bg-[#F1F5F9] text-[#1E293B] text-sm font-medium cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                onClearAllData();
                setConfirmClearOpen(false);
              }}
              className="min-h-[44px] px-5 rounded-xl bg-[#B91C1C] hover:bg-[#991B1B] text-white text-sm font-semibold cursor-pointer"
            >
              Clear All Data
            </button>
          </div>
        </div>
      </ModalSheet>
    </div>
  );
}
