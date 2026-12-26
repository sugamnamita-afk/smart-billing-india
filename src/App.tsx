import {useEffect, useState} from 'react';
import {
  AlertTriangle,
  BarChart3,
  Bell,
  FileSpreadsheet,
  FileText,
  Home,
  IndianRupee,
  LayoutDashboard,
  Package,
  Plus,
  Settings,
  Users,
} from 'lucide-react';
import {
  DEMO_BUSINESS,
  DEMO_CUSTOMERS,
  DEMO_INVOICES,
  DEMO_PAYMENTS,
  DEMO_PRODUCTS,
} from './data/demoData';
import type {
  ActiveTab,
  BusinessProfile,
  Customer,
  Invoice,
  PaymentRecord,
  PaymentStatus,
  Product,
} from './types';
import {
  LANGUAGE_OPTIONS,
  TRANSLATIONS,
  type AppLanguage,
} from './i18n/translations';
import {createId, formatINR, getInvoiceBalance, round2} from './utils/billing';
import {DashboardView} from './components/DashboardView';
import {InvoicesView} from './components/InvoicesView';
import {CreateInvoiceView} from './components/CreateInvoiceView';
import {PaymentsView, type PaymentsTab} from './components/PaymentsView';
import {CustomersView} from './components/CustomersView';
import {ProductsView} from './components/ProductsView';
import {ReportsBackupView} from './components/ReportsBackupView';
import {CustomerFormModal} from './components/CustomerFormModal';
import {ProductFormModal} from './components/ProductFormModal';
import {PaymentFormModal} from './components/PaymentFormModal';
import {InvoicePreviewModal} from './components/InvoicePreviewModal';
import {BusinessSettingsModal} from './components/BusinessSettingsModal';

const STORAGE_KEY = 'smart_billing_india_v1';
const LANG_STORAGE_KEY = 'smart_billing_india_lang';

interface StoredState {
  business: BusinessProfile;
  customers: Customer[];
  products: Product[];
  invoices: Invoice[];
  payments: PaymentRecord[];
}

function loadInitialState(): StoredState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return {
        business: DEMO_BUSINESS,
        customers: DEMO_CUSTOMERS,
        products: DEMO_PRODUCTS,
        invoices: DEMO_INVOICES,
        payments: DEMO_PAYMENTS,
      };
    }
    const parsed = JSON.parse(raw) as Partial<StoredState>;
    const normalizedCustomers: Customer[] = Array.isArray(parsed.customers)
      ? parsed.customers.map((c) => ({
          ...c,
          customerType: c.customerType ?? (c.gstin ? 'GST' : 'NON_GST'),
        }))
      : DEMO_CUSTOMERS;
    const normalizedProducts: Product[] = Array.isArray(parsed.products)
      ? parsed.products.map((p) => ({
          ...p,
          minStockLevel: p.minStockLevel ?? 5,
        }))
      : DEMO_PRODUCTS;
    const normalizedInvoices: Invoice[] = Array.isArray(parsed.invoices)
      ? parsed.invoices
      : DEMO_INVOICES;

    // Backfill payment history seamlessly without modifying or deleting any existing invoice
    const normalizedPayments: PaymentRecord[] = Array.isArray(parsed.payments)
      ? parsed.payments
      : normalizedInvoices
          .filter((inv) => inv.paidAmount > 0)
          .map((inv) => ({
            id: `pay-migrated-${inv.id}`,
            invoiceId: inv.id,
            invoiceNumber: inv.invoiceNumber,
            customerId: inv.customer.id,
            customerName: inv.customer.name,
            date: inv.date,
            amount: inv.paidAmount,
            method: 'Cash',
            notes: 'Recorded prior payment.',
            createdAt: inv.createdAt,
          }));

    return {
      business: parsed.business ?? DEMO_BUSINESS,
      customers: normalizedCustomers,
      products: normalizedProducts,
      invoices: normalizedInvoices,
      payments: normalizedPayments,
    };
  } catch {
    return {
      business: DEMO_BUSINESS,
      customers: DEMO_CUSTOMERS,
      products: DEMO_PRODUCTS,
      invoices: DEMO_INVOICES,
      payments: DEMO_PAYMENTS,
    };
  }
}

const NAV_ITEMS: Array<{id: ActiveTab; label: string; mobileLabel: string; icon: typeof Home}> = [
  {id: 'dashboard', label: 'Dashboard', mobileLabel: 'Home', icon: Home},
  {id: 'invoices', label: 'Invoices', mobileLabel: 'Bills', icon: FileText},
  {id: 'create', label: 'New Invoice', mobileLabel: 'New', icon: Plus},
  {id: 'payments', label: 'Payments', mobileLabel: 'Pay', icon: IndianRupee},
  {id: 'customers', label: 'Customers', mobileLabel: 'Clients', icon: Users},
  {id: 'products', label: 'Products', mobileLabel: 'Items', icon: Package},
];

export default function App() {
  const [data, setData] = useState<StoredState>(() => loadInitialState());
  const [language, setLanguage] = useState<AppLanguage>(() => {
    try {
      const saved = window.localStorage.getItem(LANG_STORAGE_KEY);
      if (saved === 'hi' || saved === 'mr' || saved === 'en') return saved;
    } catch {
      // ignore storage errors
    }
    return 'en';
  });
  const t = TRANSLATIONS[language];
  const [activeTab, setActiveTab] = useState<ActiveTab>('dashboard');
  const [createKey, setCreateKey] = useState(0);

  // Modals
  const [customerModalOpen, setCustomerModalOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null);
  const [latestCreatedCustomerId, setLatestCreatedCustomerId] = useState<string | null>(null);

  const [productModalOpen, setProductModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);

  const [previewInvoiceId, setPreviewInvoiceId] = useState<string | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);

  const [paymentModalOpen, setPaymentModalOpen] = useState(false);
  const [paymentInitCustomerId, setPaymentInitCustomerId] = useState<string | null>(null);
  const [paymentInitInvoiceId, setPaymentInitInvoiceId] = useState<string | null>(null);
  const [paymentsSubTab, setPaymentsSubTab] = useState<PaymentsTab>('INVOICES');
  const [notifOpen, setNotifOpen] = useState(false);

  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      // Ignore storage quota errors
    }
  }, [data]);

  useEffect(() => {
    try {
      window.localStorage.setItem(LANG_STORAGE_KEY, language);
    } catch {
      // Ignore storage errors
    }
  }, [language]);

  const showToast = (message: string) => {
    setToast(message);
    window.setTimeout(() => {
      setToast((prev) => (prev === message ? null : prev));
    }, 2600);
  };

  const handleNavigate = (tab: ActiveTab) => {
    if (tab === 'payments') {
      setPaymentsSubTab('INVOICES');
    }
    setNotifOpen(false);
    setActiveTab(tab);
    window.scrollTo({top: 0, behavior: 'auto'});
  };

  const handleOpenOutstanding = () => {
    setPaymentsSubTab('OUTSTANDING');
    setNotifOpen(false);
    setActiveTab('payments');
    window.scrollTo({top: 0, behavior: 'auto'});
  };

  const handleSaveCustomer = (
    payload: Omit<Customer, 'id' | 'createdAt'>,
    editingId?: string,
  ) => {
    if (editingId) {
      setData((prev) => ({
        ...prev,
        customers: prev.customers.map((c) => (c.id === editingId ? {...c, ...payload} : c)),
      }));
      showToast('Customer updated.');
    } else {
      const newCustomer: Customer = {
        ...payload,
        id: createId('cust'),
        createdAt: new Date().toISOString(),
      };
      setData((prev) => ({
        ...prev,
        customers: [newCustomer, ...prev.customers],
      }));
      setLatestCreatedCustomerId(newCustomer.id);
      showToast('Customer added.');
    }
    setEditingCustomer(null);
  };

  const handleDeleteCustomer = (customerId: string) => {
    setData((prev) => ({
      ...prev,
      customers: prev.customers.filter((c) => c.id !== customerId),
    }));
    showToast('Customer removed.');
  };

  const handleSaveProduct = (
    payload: Omit<Product, 'id' | 'createdAt'>,
    editingId?: string,
  ) => {
    if (editingId) {
      setData((prev) => ({
        ...prev,
        products: prev.products.map((p) => (p.id === editingId ? {...p, ...payload} : p)),
      }));
      showToast('Product updated.');
    } else {
      const newProduct: Product = {
        ...payload,
        id: createId('prod'),
        createdAt: new Date().toISOString(),
      };
      setData((prev) => ({
        ...prev,
        products: [newProduct, ...prev.products],
      }));
      showToast('Product added.');
    }
    setEditingProduct(null);
  };

  const handleDeleteProduct = (productId: string) => {
    setData((prev) => ({
      ...prev,
      products: prev.products.filter((p) => p.id !== productId),
    }));
    showToast('Product removed.');
  };

  const handleSaveInvoice = (invoice: Invoice) => {
    // Decrement product stock for linked catalog items and log initial payment if paid/partial
    setData((prev) => {
      const deductedMap = new Map<string, number>();
      for (const item of invoice.items) {
        if (item.productId) {
          deductedMap.set(item.productId, (deductedMap.get(item.productId) ?? 0) + item.quantity);
        }
      }
      const nextProducts = prev.products.map((prod) => {
        const qtyUsed = deductedMap.get(prod.id);
        if (!qtyUsed) return prod;
        return {...prod, stock: Math.max(0, Math.round(prod.stock - qtyUsed))};
      });

      const nextPayments =
        invoice.paidAmount > 0
          ? [
              {
                id: createId('pay'),
                invoiceId: invoice.id,
                invoiceNumber: invoice.invoiceNumber,
                customerId: invoice.customer.id,
                customerName: invoice.customer.name,
                date: invoice.date,
                amount: invoice.paidAmount,
                method: 'Cash' as const,
                notes: 'Recorded at invoice creation.',
                createdAt: new Date().toISOString(),
              },
              ...prev.payments,
            ]
          : prev.payments;

      return {
        ...prev,
        products: nextProducts,
        invoices: [invoice, ...prev.invoices],
        payments: nextPayments,
      };
    });

    setCreateKey((k) => k + 1);
    setPreviewInvoiceId(invoice.id);
    setActiveTab('invoices');
    showToast(`Invoice ${invoice.invoiceNumber} saved.`);
  };

  const handleOpenRecordPayment = (customerId?: string, invoiceId?: string) => {
    setPaymentInitCustomerId(customerId ?? null);
    setPaymentInitInvoiceId(invoiceId ?? null);
    setPaymentModalOpen(true);
  };

  const handleSavePayment = (payment: PaymentRecord) => {
    setData((prev) => {
      const nextInvoices = prev.invoices.map((inv) => {
        if (inv.id !== payment.invoiceId) return inv;
        const nextPaid = round2(Math.min(inv.grandTotal, inv.paidAmount + payment.amount));
        const nextStatus: PaymentStatus =
          nextPaid >= inv.grandTotal ? 'PAID' : nextPaid > 0 ? 'PARTIAL' : 'PENDING';
        return {
          ...inv,
          paidAmount: nextPaid,
          paymentStatus: nextStatus,
        };
      });
      return {
        ...prev,
        invoices: nextInvoices,
        payments: [payment, ...prev.payments],
      };
    });
    showToast(`Payment recorded for ${payment.invoiceNumber}.`);
  };

  const handleMarkPaid = (invoiceId: string) => {
    setData((prev) => {
      const target = prev.invoices.find((inv) => inv.id === invoiceId);
      if (!target) return prev;
      const balance = getInvoiceBalance(target);
      const nextPayments =
        balance > 0
          ? [
              {
                id: createId('pay'),
                invoiceId: target.id,
                invoiceNumber: target.invoiceNumber,
                customerId: target.customer.id,
                customerName: target.customer.name,
                date: new Date().toISOString().slice(0, 10),
                amount: balance,
                method: 'Cash' as const,
                notes: 'Marked as Paid.',
                createdAt: new Date().toISOString(),
              },
              ...prev.payments,
            ]
          : prev.payments;
      return {
        ...prev,
        invoices: prev.invoices.map((inv) =>
          inv.id === invoiceId
            ? {...inv, paymentStatus: 'PAID', paidAmount: inv.grandTotal}
            : inv,
        ),
        payments: nextPayments,
      };
    });
    showToast('Invoice marked as Paid.');
  };

  const handleDeleteInvoice = (invoiceId: string) => {
    setData((prev) => ({
      ...prev,
      invoices: prev.invoices.filter((inv) => inv.id !== invoiceId),
      payments: prev.payments.filter((pay) => pay.invoiceId !== invoiceId),
    }));
    if (previewInvoiceId === invoiceId) {
      setPreviewInvoiceId(null);
    }
    showToast('Invoice deleted.');
  };

  const handleSaveBusiness = (updated: BusinessProfile) => {
    setData((prev) => ({...prev, business: updated}));
    showToast('Business profile saved.');
  };

  const handleRestoreBackup = (payload: StoredState) => {
    setData({
      business: payload.business,
      customers: payload.customers.map((c) => ({
        ...c,
        customerType: c.customerType ?? (c.gstin ? 'GST' : 'NON_GST'),
      })),
      products: payload.products.map((p) => ({
        ...p,
        minStockLevel: p.minStockLevel ?? 5,
      })),
      invoices: payload.invoices,
      payments: payload.payments,
    });
    setPreviewInvoiceId(null);
    setCreateKey((k) => k + 1);
    showToast('Backup restored successfully.');
  };

  const handleClearAllData = () => {
    setData((prev) => ({
      business: prev.business,
      customers: [],
      products: [],
      invoices: [],
      payments: [],
    }));
    setPreviewInvoiceId(null);
    setLatestCreatedCustomerId(null);
    setCreateKey((k) => k + 1);
    showToast('All business records cleared. Ready for fresh entries.');
  };

  const handleResetDemoData = () => {
    setData({
      business: DEMO_BUSINESS,
      customers: DEMO_CUSTOMERS,
      products: DEMO_PRODUCTS,
      invoices: DEMO_INVOICES,
      payments: DEMO_PAYMENTS,
    });
    setPreviewInvoiceId(null);
    setLatestCreatedCustomerId(null);
    setCreateKey((k) => k + 1);
    setActiveTab('dashboard');
    showToast('Sample demo data restored.');
  };

  const previewInvoice = data.invoices.find((inv) => inv.id === previewInvoiceId) ?? null;
  const isDashboard = activeTab === 'dashboard';

  const lowStockAlerts = data.products.filter((p) => p.stock <= (p.minStockLevel ?? 5));
  const pendingInvoicesList = data.invoices.filter((inv) => getInvoiceBalance(inv) > 0);
  const notificationCount = lowStockAlerts.length + pendingInvoicesList.length;

  const todayFormatted = new Date().toLocaleDateString('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

  const ownerInitials = (data.business.ownerName || data.business.name || 'SB')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');

  return (
    <div
      className={`min-h-dvh flex flex-col lg:flex-row ${
        isDashboard ? 'bg-[#F8FAFC] text-[#1E293B]' : 'bg-[#F8F7FC] text-[#1B1530]'
      }`}
    >
      {/* Desktop Left Sidebar */}
      {isDashboard ? (
        <aside className="no-print hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 lg:left-0 bg-white border-r border-[#E2E8F0] z-30">
          <div className="h-16 px-6 flex items-center gap-2.5 border-b border-[#E2E8F0]">
            <div className="w-8 h-8 rounded-lg bg-[#2563EB] flex items-center justify-center shrink-0">
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                aria-hidden="true"
              >
                <path
                  d="M6 4h12a1 1 0 0 1 1 1v14l-3.5-2-3.5 2-3.5-2L5 19V5a1 1 0 0 1 1-1Z"
                  stroke="#FFFFFF"
                  strokeWidth="2"
                  strokeLinejoin="round"
                />
                <path
                  d="M9 9h6M9 13h4"
                  stroke="#FFFFFF"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
              </svg>
            </div>
            <button
              type="button"
              onClick={() => handleNavigate('dashboard')}
              className="text-[15px] font-bold tracking-tight text-[#1E293B] whitespace-nowrap cursor-pointer truncate"
            >
              {t.appName}
            </button>
          </div>

          <nav className="flex-1 p-4 space-y-1" aria-label="Dashboard navigation">
            <button
              type="button"
              onClick={() => handleNavigate('dashboard')}
              className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl flex items-center gap-3 text-sm font-semibold bg-[#EFF6FF] text-[#2563EB] cursor-pointer whitespace-nowrap"
            >
              <LayoutDashboard className="w-4 h-4 shrink-0" />
              <span>{t.navDashboard}</span>
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('customers')}
              className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl flex items-center gap-3 text-sm font-medium text-[#475569] hover:text-[#1E293B] hover:bg-[#EFF6FF]/60 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Users className="w-4 h-4 shrink-0" />
              <span>{t.navCustomers}</span>
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('products')}
              className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl flex items-center gap-3 text-sm font-medium text-[#475569] hover:text-[#1E293B] hover:bg-[#EFF6FF]/60 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Package className="w-4 h-4 shrink-0" />
              <span>{t.navProducts}</span>
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('invoices')}
              className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl flex items-center gap-3 text-sm font-medium text-[#475569] hover:text-[#1E293B] hover:bg-[#EFF6FF]/60 transition-colors cursor-pointer whitespace-nowrap"
            >
              <FileText className="w-4 h-4 shrink-0" />
              <span>{t.navInvoices}</span>
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('payments')}
              className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl flex items-center gap-3 text-sm font-medium text-[#475569] hover:text-[#1E293B] hover:bg-[#EFF6FF]/60 transition-colors cursor-pointer whitespace-nowrap"
            >
              <IndianRupee className="w-4 h-4 shrink-0" />
              <span>{t.navPayments}</span>
            </button>
            <button
              type="button"
              onClick={handleOpenOutstanding}
              className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl flex items-center gap-3 text-sm font-medium text-[#475569] hover:text-[#1E293B] hover:bg-[#EFF6FF]/60 transition-colors cursor-pointer whitespace-nowrap"
            >
              <BarChart3 className="w-4 h-4 shrink-0" />
              <span>{t.navOutstanding}</span>
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('reports')}
              className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl flex items-center gap-3 text-sm font-medium text-[#475569] hover:text-[#1E293B] hover:bg-[#EFF6FF]/60 transition-colors cursor-pointer whitespace-nowrap"
            >
              <FileSpreadsheet className="w-4 h-4 shrink-0" />
              <span>{t.navReports}</span>
            </button>
            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl flex items-center gap-3 text-sm font-medium text-[#475569] hover:text-[#1E293B] hover:bg-[#EFF6FF]/60 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Settings className="w-4 h-4 shrink-0" />
              <span>{t.navSettings}</span>
            </button>
          </nav>

          <div className="p-4 border-t border-[#E2E8F0]">
            <p className="px-2 text-[11px] text-[#64748B] leading-relaxed">
              Demo prototype with sample data. Not legal GST compliance advice.
            </p>
          </div>
        </aside>
      ) : (
        <aside className="no-print hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 lg:left-0 bg-white border-r border-[#E7E3F3] z-30">
          <div className="h-16 px-6 flex items-center border-b border-[#E7E3F3]">
            <button
              type="button"
              onClick={() => handleNavigate('dashboard')}
              className="text-lg font-bold tracking-tight text-[#5B21B6] whitespace-nowrap cursor-pointer"
            >
              Smart Billing India
            </button>
          </div>

          <nav className="flex-1 p-4 space-y-1.5" aria-label="Main navigation">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              const isPrimaryCreate = item.id === 'create';

              if (isPrimaryCreate) {
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleNavigate('create')}
                    className={`w-full min-h-[46px] px-4 py-2.5 my-2 rounded-xl flex items-center gap-3 text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                      active
                        ? 'bg-[#4C1D95] text-white'
                        : 'bg-[#5B21B6] hover:bg-[#4C1D95] text-white'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              }

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavigate(item.id)}
                  className={`w-full min-h-[44px] px-4 py-2.5 rounded-xl flex items-center gap-3 text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-[#F5F2FF] text-[#5B21B6] font-semibold'
                      : 'text-[#5F5776] hover:text-[#1B1530] hover:bg-[#F8F7FC]'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          <div className="p-4 border-t border-[#E7E3F3] space-y-1.5">
            <button
              type="button"
              onClick={() => handleNavigate('reports')}
              className={`w-full min-h-[42px] px-3.5 py-2 rounded-xl text-left flex items-center gap-2.5 text-sm font-medium transition-colors cursor-pointer ${
                activeTab === 'reports'
                  ? 'bg-[#F5F2FF] text-[#5B21B6] font-semibold'
                  : 'text-[#5F5776] hover:text-[#1B1530] hover:bg-[#F8F7FC]'
              }`}
            >
              <FileSpreadsheet className="w-4 h-4 shrink-0" />
              <span className="truncate">{t.navReports}</span>
            </button>
            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              className="w-full min-h-[42px] px-3.5 py-2 rounded-xl text-left flex items-center gap-2.5 text-sm font-medium text-[#5F5776] hover:text-[#1B1530] hover:bg-[#F8F7FC] transition-colors cursor-pointer"
            >
              <Settings className="w-4 h-4 shrink-0" />
              <span className="truncate">Business Profile</span>
            </button>
          </div>
        </aside>
      )}

      {/* Main Column */}
      <div className="no-print flex-1 lg:pl-64 flex flex-col min-h-dvh">
        {/* Top Header */}
        {isDashboard ? (
          <header className="sticky top-0 z-30 h-16 px-4 sm:px-6 lg:px-8 bg-white/95 backdrop-blur-md border-b border-[#E2E8F0] flex items-center justify-between gap-4">
            {/* Left: Mobile logo + Welcome message & date */}
            <div className="flex items-center gap-3 min-w-0">
              <div className="lg:hidden w-8 h-8 rounded-lg bg-[#2563EB] flex items-center justify-center shrink-0">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <path
                    d="M6 4h12a1 1 0 0 1 1 1v14l-3.5-2-3.5 2-3.5-2L5 19V5a1 1 0 0 1 1-1Z"
                    stroke="#FFFFFF"
                    strokeWidth="2"
                    strokeLinejoin="round"
                  />
                  <path d="M9 9h6M9 13h4" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" />
                </svg>
              </div>
              <div className="min-w-0">
                <p className="text-sm sm:text-base font-bold text-[#1E293B] truncate">
                  <span className="lg:hidden">{t.appName}</span>
                  <span className="hidden lg:inline">
                    {t.welcomeBack}, {data.business.ownerName || 'Store Manager'}
                  </span>
                </p>
                <p className="text-[11px] sm:text-xs text-[#64748B] truncate">{todayFormatted}</p>
              </div>
            </div>

            {/* Right: Language toggle + Notification icon + User profile */}
            <div className="flex items-center gap-1.5 sm:gap-3 shrink-0 relative">
              <div
                className="inline-flex p-0.5 bg-[#EFF6FF] rounded-lg"
                role="group"
                aria-label={t.language}
              >
                {LANGUAGE_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setLanguage(opt.id)}
                    title={opt.label}
                    aria-pressed={language === opt.id}
                    className={`min-h-[34px] px-2 sm:px-2.5 rounded-md text-[11px] font-semibold transition-colors cursor-pointer ${
                      language === opt.id
                        ? 'bg-[#2563EB] text-white'
                        : 'text-[#475569] hover:text-[#1E293B]'
                    }`}
                  >
                    {opt.short}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => setNotifOpen((prev) => !prev)}
                aria-label={`Notifications (${notificationCount})`}
                aria-expanded={notifOpen}
                className="relative min-h-[42px] min-w-[42px] rounded-xl bg-[#EFF6FF] hover:bg-[#DBEAFE] text-[#2563EB] flex items-center justify-center transition-colors cursor-pointer"
              >
                <Bell className="w-4 h-4 sm:w-5 sm:h-5" />
                {notificationCount > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#2563EB] text-white font-mono text-[10px] font-bold flex items-center justify-center tabular-nums">
                    {notificationCount > 9 ? '9+' : notificationCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div
                  role="dialog"
                  aria-label="Notifications"
                  className="absolute right-0 top-14 w-80 max-w-[90vw] bg-white border border-[#E2E8F0] rounded-2xl shadow-xl overflow-hidden z-50"
                >
                  <div className="px-4 py-3 border-b border-[#E2E8F0] flex items-center justify-between">
                    <span className="text-sm font-semibold text-[#1E293B]">Alerts & Reminders</span>
                    <button
                      type="button"
                      onClick={() => setNotifOpen(false)}
                      className="text-xs font-medium text-[#2563EB] hover:underline cursor-pointer"
                    >
                      Close
                    </button>
                  </div>

                  {notificationCount === 0 ? (
                    <div className="px-4 py-6 text-center text-xs text-[#64748B]">
                      All caught up. No low-stock or overdue alerts.
                    </div>
                  ) : (
                    <div className="max-h-72 overflow-y-auto divide-y divide-[#E2E8F0]">
                      {lowStockAlerts.slice(0, 3).map((prod) => (
                        <button
                          key={prod.id}
                          type="button"
                          onClick={() => handleNavigate('products')}
                          className="w-full text-left px-4 py-3 hover:bg-[#EFF6FF]/60 flex items-start gap-2.5 cursor-pointer"
                        >
                          <AlertTriangle className="w-4 h-4 text-[#B45309] shrink-0 mt-0.5" />
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-[#1E293B] truncate">
                              Low Stock: {prod.name}
                            </p>
                            <p className="text-[11px] text-[#64748B] tabular-nums">
                              {prod.stock} left (min {prod.minStockLevel ?? 5} {prod.unit})
                            </p>
                          </div>
                        </button>
                      ))}
                      {pendingInvoicesList.slice(0, 3).map((inv) => (
                        <button
                          key={inv.id}
                          type="button"
                          onClick={handleOpenOutstanding}
                          className="w-full text-left px-4 py-3 hover:bg-[#EFF6FF]/60 flex items-start gap-2.5 cursor-pointer"
                        >
                          <IndianRupee className="w-4 h-4 text-[#2563EB] shrink-0 mt-0.5" />
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-[#1E293B] truncate">
                              Due: {inv.customer.name}
                            </p>
                            <p className="text-[11px] text-[#64748B] font-mono tabular-nums">
                              {inv.invoiceNumber} · {formatINR(getInvoiceBalance(inv))} due
                            </p>
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}

              <button
                type="button"
                onClick={() => setSettingsOpen(true)}
                className="flex items-center gap-2.5 min-h-[42px] pl-1.5 pr-2 sm:pr-3 rounded-xl hover:bg-[#EFF6FF] transition-colors cursor-pointer"
                aria-label="Open business settings"
              >
                <span className="w-8 h-8 rounded-full bg-[#2563EB] text-white text-xs font-bold flex items-center justify-center shrink-0">
                  {ownerInitials || 'SB'}
                </span>
                <span className="hidden sm:block text-left min-w-0">
                  <span className="block text-xs font-semibold text-[#1E293B] truncate max-w-[140px]">
                    {data.business.ownerName || 'Store Manager'}
                  </span>
                  <span className="block text-[11px] text-[#64748B] truncate max-w-[140px]">
                    {data.business.city || 'Settings'}
                  </span>
                </span>
              </button>
            </div>
          </header>
        ) : (
          <header className="lg:hidden sticky top-0 z-30 h-14 px-4 bg-white/95 backdrop-blur-md border-b border-[#E7E3F3] flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => handleNavigate('dashboard')}
              className="text-base font-bold tracking-tight text-[#5B21B6] whitespace-nowrap truncate cursor-pointer"
            >
              Smart Billing India
            </button>
            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              aria-label="Open business profile"
              className="min-h-[44px] min-w-[44px] -mr-2 flex items-center justify-center rounded-xl text-[#5F5776] hover:text-[#5B21B6] hover:bg-[#F5F2FF] transition-colors cursor-pointer shrink-0"
            >
              <Settings className="w-5 h-5" />
            </button>
          </header>
        )}

        {/* Main Content Viewport */}
        <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-7 pb-24 lg:pb-10">
          {activeTab === 'dashboard' && (
            <DashboardView
              t={t}
              business={data.business}
              invoices={data.invoices}
              customers={data.customers}
              products={data.products}
              payments={data.payments}
              onNavigate={handleNavigate}
              onPreviewInvoice={(inv) => setPreviewInvoiceId(inv.id)}
              onQuickAddCustomer={() => {
                setEditingCustomer(null);
                setCustomerModalOpen(true);
              }}
              onQuickAddProduct={() => {
                setEditingProduct(null);
                setProductModalOpen(true);
              }}
              onQuickRecordPayment={() => handleOpenRecordPayment()}
              onOpenOutstanding={handleOpenOutstanding}
            />
          )}

          {activeTab === 'invoices' && (
            <InvoicesView
              invoices={data.invoices}
              onCreateNew={() => handleNavigate('create')}
              onPreviewInvoice={(inv) => setPreviewInvoiceId(inv.id)}
              onMarkPaid={handleMarkPaid}
              onDeleteInvoice={handleDeleteInvoice}
            />
          )}

          {activeTab === 'create' && (
            <CreateInvoiceView
              key={createKey}
              business={data.business}
              customers={data.customers}
              products={data.products}
              invoices={data.invoices}
              onQuickAddCustomer={() => {
                setEditingCustomer(null);
                setCustomerModalOpen(true);
              }}
              onSaveInvoice={handleSaveInvoice}
              latestCreatedCustomerId={latestCreatedCustomerId}
            />
          )}

          {activeTab === 'payments' && (
            <PaymentsView
              customers={data.customers}
              invoices={data.invoices}
              payments={data.payments}
              onRecordPayment={handleOpenRecordPayment}
              onPreviewInvoice={(inv) => setPreviewInvoiceId(inv.id)}
              initialSubTab={paymentsSubTab}
            />
          )}

          {activeTab === 'customers' && (
            <CustomersView
              customers={data.customers}
              invoices={data.invoices}
              onAddCustomer={() => {
                setEditingCustomer(null);
                setCustomerModalOpen(true);
              }}
              onEditCustomer={(cust) => {
                setEditingCustomer(cust);
                setCustomerModalOpen(true);
              }}
              onDeleteCustomer={handleDeleteCustomer}
            />
          )}

          {activeTab === 'products' && (
            <ProductsView
              products={data.products}
              onAddProduct={() => {
                setEditingProduct(null);
                setProductModalOpen(true);
              }}
              onEditProduct={(prod) => {
                setEditingProduct(prod);
                setProductModalOpen(true);
              }}
              onDeleteProduct={handleDeleteProduct}
            />
          )}

          {activeTab === 'reports' && (
            <ReportsBackupView
              t={t}
              business={data.business}
              customers={data.customers}
              products={data.products}
              invoices={data.invoices}
              payments={data.payments}
              onRestoreBackup={handleRestoreBackup}
              onClearAllData={handleClearAllData}
            />
          )}

          {/* Subtle Prototype Disclaimer */}
          <footer
            className={`mt-10 pt-4 border-t text-center lg:text-left ${
              isDashboard ? 'border-[#E2E8F0]' : 'border-[#E7E3F3]'
            }`}
          >
            <p className={`text-xs ${isDashboard ? 'text-[#64748B]' : 'text-[#787091]'}`}>
              Smart Billing India · Frontend prototype using sample demo data only. Calculations are
              illustrative and do not claim legal or GST compliance.
            </p>
          </footer>
        </main>

        {/* Mobile Fixed Bottom Navigation Bar (64px) */}
        <nav
          className={`lg:hidden fixed bottom-0 left-0 right-0 z-30 bg-white/95 backdrop-blur-md border-t pb-safe ${
            isDashboard ? 'border-[#E2E8F0]' : 'border-[#E7E3F3]'
          }`}
          aria-label="Mobile navigation"
        >
          <div className="grid grid-cols-6 h-16 items-center">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              const isCreate = item.id === 'create';

              if (isCreate) {
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleNavigate('create')}
                    className="h-full flex flex-col items-center justify-center gap-0.5 cursor-pointer"
                    aria-label="Create New Invoice"
                  >
                    <span
                      className={`w-10 h-10 rounded-xl flex items-center justify-center text-white transition-colors ${
                        isDashboard
                          ? 'bg-[#2563EB] hover:bg-[#1D4ED8]'
                          : active
                            ? 'bg-[#4C1D95]'
                            : 'bg-[#5B21B6]'
                      }`}
                    >
                      <Icon className="w-5 h-5" />
                    </span>
                  </button>
                );
              }

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavigate(item.id)}
                  className={`h-full flex flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? isDashboard
                        ? 'text-[#2563EB] font-semibold'
                        : 'text-[#5B21B6] font-semibold'
                      : isDashboard
                        ? 'text-[#64748B]'
                        : 'text-[#5F5776]'
                  }`}
                >
                  <Icon className="w-5 h-5" />
                  <span>{item.mobileLabel}</span>
                </button>
              );
            })}
          </div>
        </nav>
      </div>

      {/* Modals */}
      <CustomerFormModal
        isOpen={customerModalOpen}
        onClose={() => {
          setCustomerModalOpen(false);
          setEditingCustomer(null);
        }}
        onSave={handleSaveCustomer}
        initialCustomer={editingCustomer}
        defaultState={data.business.state}
      />

      <ProductFormModal
        isOpen={productModalOpen}
        onClose={() => {
          setProductModalOpen(false);
          setEditingProduct(null);
        }}
        onSave={handleSaveProduct}
        initialProduct={editingProduct}
      />

      <BusinessSettingsModal
        isOpen={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        business={data.business}
        onSave={handleSaveBusiness}
        onResetDemoData={handleResetDemoData}
      />

      <PaymentFormModal
        isOpen={paymentModalOpen}
        onClose={() => {
          setPaymentModalOpen(false);
          setPaymentInitCustomerId(null);
          setPaymentInitInvoiceId(null);
        }}
        customers={data.customers}
        invoices={data.invoices}
        initialCustomerId={paymentInitCustomerId}
        initialInvoiceId={paymentInitInvoiceId}
        onSavePayment={handleSavePayment}
      />

      <InvoicePreviewModal
        invoice={previewInvoice}
        business={data.business}
        onClose={() => setPreviewInvoiceId(null)}
        onMarkPaid={handleMarkPaid}
      />

      {/* Feedback Toast */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="no-print fixed bottom-20 lg:bottom-6 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-xl bg-[#1B1530] text-white text-xs sm:text-sm font-medium shadow-lg whitespace-nowrap animate-fade-in"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
