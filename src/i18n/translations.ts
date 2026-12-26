export type AppLanguage = 'en' | 'hi' | 'mr';

export const LANGUAGE_OPTIONS: Array<{id: AppLanguage; label: string; short: string}> = [
  {id: 'en', label: 'English', short: 'EN'},
  {id: 'hi', label: 'हिन्दी', short: 'हि'},
  {id: 'mr', label: 'मराठी', short: 'म'},
];

export interface Translations {
  appName: string;
  welcomeBack: string;
  navDashboard: string;
  navCustomers: string;
  navProducts: string;
  navInvoices: string;
  navPayments: string;
  navOutstanding: string;
  navReports: string;
  navSettings: string;
  navNewInvoice: string;
  mobileHome: string;
  mobileBills: string;
  mobileNew: string;
  mobilePay: string;
  mobileClients: string;
  mobileItems: string;
  quickCreateInvoice: string;
  quickAddCustomer: string;
  quickAddProduct: string;
  quickRecordPayment: string;
  totalSales: string;
  totalPurchases: string;
  totalReceived: string;
  totalOutstanding: string;
  totalCustomers: string;
  totalProducts: string;
  salesOverview: string;
  paymentSummary: string;
  recentPayments: string;
  pendingPayments: string;
  collectionProgress: string;
  recentSalesInvoices: string;
  viewAll: string;
  daily: string;
  weekly: string;
  monthly: string;
  paid: string;
  partiallyPaid: string;
  unpaid: string;
  colInvoiceNumber: string;
  colCustomerName: string;
  colDate: string;
  colAmount: string;
  colPaymentStatus: string;
  noSalesData: string;
  noPaymentsYet: string;
  noInvoicesYet: string;
  language: string;
  reportsAndBackup: string;
  salesReportTab: string;
  backupRestoreTab: string;
  downloadCsv: string;
  downloadBackup: string;
  restoreBackup: string;
  clearAllData: string;
}

export const TRANSLATIONS: Record<AppLanguage, Translations> = {
  en: {
    appName: 'Smart Billing India',
    welcomeBack: 'Welcome back',
    navDashboard: 'Dashboard',
    navCustomers: 'Customers',
    navProducts: 'Products',
    navInvoices: 'Sales Invoices',
    navPayments: 'Payment Management',
    navOutstanding: 'Outstanding Reports',
    navReports: 'Reports & Backup',
    navSettings: 'Settings',
    navNewInvoice: 'New Invoice',
    mobileHome: 'Home',
    mobileBills: 'Bills',
    mobileNew: 'New',
    mobilePay: 'Pay',
    mobileClients: 'Clients',
    mobileItems: 'Items',
    quickCreateInvoice: 'Create Sales Invoice',
    quickAddCustomer: 'Add Customer',
    quickAddProduct: 'Add Product',
    quickRecordPayment: 'Record Payment',
    totalSales: 'Total Sales',
    totalPurchases: 'Total Purchases',
    totalReceived: 'Total Received',
    totalOutstanding: 'Total Outstanding',
    totalCustomers: 'Total Customers',
    totalProducts: 'Total Products',
    salesOverview: 'Sales Overview',
    paymentSummary: 'Payment Summary',
    recentPayments: 'Recent Payments',
    pendingPayments: 'Pending Payments',
    collectionProgress: 'Collection Progress',
    recentSalesInvoices: 'Recent Sales Invoices',
    viewAll: 'View All',
    daily: 'Daily',
    weekly: 'Weekly',
    monthly: 'Monthly',
    paid: 'Paid',
    partiallyPaid: 'Partially Paid',
    unpaid: 'Unpaid',
    colInvoiceNumber: 'Invoice Number',
    colCustomerName: 'Customer Name',
    colDate: 'Date',
    colAmount: 'Amount',
    colPaymentStatus: 'Payment Status',
    noSalesData: 'No sales data yet',
    noPaymentsYet: 'No payments recorded yet.',
    noInvoicesYet: 'No sales invoices yet',
    language: 'Language',
    reportsAndBackup: 'Reports & Backup',
    salesReportTab: 'Sales & Purchase Reports',
    backupRestoreTab: 'Backup & Restore',
    downloadCsv: 'Export CSV',
    downloadBackup: 'Download Backup (.json)',
    restoreBackup: 'Restore from Backup',
    clearAllData: 'Clear All Data',
  },
  hi: {
    appName: 'स्मार्ट बिलिंग इंडिया',
    welcomeBack: 'स्वागत है',
    navDashboard: 'डैशबोर्ड',
    navCustomers: 'ग्राहक',
    navProducts: 'उत्पाद',
    navInvoices: 'बिक्री चालान',
    navPayments: 'भुगतान प्रबंधन',
    navOutstanding: 'बकाया रिपोर्ट',
    navReports: 'रिपोर्ट और बैकअप',
    navSettings: 'सेटिंग्स',
    navNewInvoice: 'नया चालान',
    mobileHome: 'होम',
    mobileBills: 'बिल',
    mobileNew: 'नया',
    mobilePay: 'भुगतान',
    mobileClients: 'ग्राहक',
    mobileItems: 'उत्पाद',
    quickCreateInvoice: 'नया बिक्री चालान',
    quickAddCustomer: 'ग्राहक जोड़ें',
    quickAddProduct: 'उत्पाद जोड़ें',
    quickRecordPayment: 'भुगतान दर्ज करें',
    totalSales: 'कुल बिक्री',
    totalPurchases: 'कुल खरीद (स्टॉक)',
    totalReceived: 'कुल प्राप्त',
    totalOutstanding: 'कुल बकाया',
    totalCustomers: 'कुल ग्राहक',
    totalProducts: 'कुल उत्पाद',
    salesOverview: 'बिक्री अवलोकन',
    paymentSummary: 'भुगतान सारांश',
    recentPayments: 'हालिया भुगतान',
    pendingPayments: 'बकाया भुगतान',
    collectionProgress: 'वसूली प्रगति',
    recentSalesInvoices: 'हालिया बिक्री चालान',
    viewAll: 'सभी देखें',
    daily: 'दैनिक',
    weekly: 'साप्ताहिक',
    monthly: 'मासिक',
    paid: 'भुगतान पूर्ण',
    partiallyPaid: 'आंशिक भुगतान',
    unpaid: 'बकाया',
    colInvoiceNumber: 'चालान संख्या',
    colCustomerName: 'ग्राहक का नाम',
    colDate: 'तिथि',
    colAmount: 'राशि',
    colPaymentStatus: 'स्थिति',
    noSalesData: 'अभी कोई बिक्री डेटा नहीं है',
    noPaymentsYet: 'अभी कोई भुगतान दर्ज नहीं हुआ है।',
    noInvoicesYet: 'अभी कोई बिक्री चालान नहीं है',
    language: 'भाषा',
    reportsAndBackup: 'रिपोर्ट और बैकअप',
    salesReportTab: 'बिक्री और खरीद रिपोर्ट',
    backupRestoreTab: 'बैकअप और रीस्टोर',
    downloadCsv: 'CSV डाउनलोड करें',
    downloadBackup: 'बैकअप डाउनलोड (.json)',
    restoreBackup: 'बैकअप रीस्टोर करें',
    clearAllData: 'सारा डेटा साफ़ करें',
  },
  mr: {
    appName: 'स्मार्ट बिलिंग इंडिया',
    welcomeBack: 'स्वागत आहे',
    navDashboard: 'डॅशबोर्ड',
    navCustomers: 'ग्राहक',
    navProducts: 'उत्पादने',
    navInvoices: 'विक्री बिले',
    navPayments: 'पेमेंट व्यवस्थापन',
    navOutstanding: 'थकबाकी अहवाल',
    navReports: 'अहवाल आणि बॅकअप',
    navSettings: 'सेटिंग्ज',
    navNewInvoice: 'नवीन बिल',
    mobileHome: 'होम',
    mobileBills: 'बिले',
    mobileNew: 'नवीन',
    mobilePay: 'पेमेंट',
    mobileClients: 'ग्राहक',
    mobileItems: 'वस्तू',
    quickCreateInvoice: 'नवीन विक्री बिल',
    quickAddCustomer: 'ग्राहक जोडा',
    quickAddProduct: 'उत्पादन जोडा',
    quickRecordPayment: 'पेमेंट नोंदवा',
    totalSales: 'एकूण विक्री',
    totalPurchases: 'एकूण खरेदी (स्टॉक)',
    totalReceived: 'एकूण जमा',
    totalOutstanding: 'एकूण थकबाकी',
    totalCustomers: 'एकूण ग्राहक',
    totalProducts: 'एकूण उत्पादने',
    salesOverview: 'विक्री आढावा',
    paymentSummary: 'पेमेंट सारांश',
    recentPayments: 'अलीकडील पेमेंट्स',
    pendingPayments: 'येणे बाकी',
    collectionProgress: 'वसुली प्रगती',
    recentSalesInvoices: 'अलीकडील विक्री बिले',
    viewAll: 'सर्व पहा',
    daily: 'दैनिक',
    weekly: 'साप्ताहिक',
    monthly: 'मासिक',
    paid: 'पूर्ण जमा',
    partiallyPaid: 'अंशतः जमा',
    unpaid: 'बाकी',
    colInvoiceNumber: 'बिल क्रमांक',
    colCustomerName: 'ग्राहकाचे नाव',
    colDate: 'दिनांक',
    colAmount: 'रक्कम',
    colPaymentStatus: 'स्थिती',
    noSalesData: 'अद्याप विक्री डेटा उपलब्ध नाही',
    noPaymentsYet: 'अद्याप कोणतेही पेमेंट नोंदवलेले नाही.',
    noInvoicesYet: 'अद्याप कोणतेही विक्री बिल नाही',
    language: 'भाषा',
    reportsAndBackup: 'अहवाल आणि बॅकअप',
    salesReportTab: 'विक्री व खरेदी अहवाल',
    backupRestoreTab: 'बॅकअप आणि रिस्टोअर',
    downloadCsv: 'CSV डाउनलोड करा',
    downloadBackup: 'बॅकअप डाउनलोड (.json)',
    restoreBackup: 'बॅकअप रिस्टोअर करा',
    clearAllData: 'सर्व डेटा साफ करा',
  },
};
