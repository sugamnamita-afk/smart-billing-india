import {useMemo, useState} from 'react';
import {Building2, MapPin, Pencil, Phone, Plus, Search, Trash2} from 'lucide-react';
import type {Customer, CustomerType, Invoice} from '../types';
import {formatINR, round2} from '../utils/billing';
import {ModalSheet} from './ModalSheet';

interface CustomersViewProps {
  customers: Customer[];
  invoices: Invoice[];
  onAddCustomer: () => void;
  onEditCustomer: (customer: Customer) => void;
  onDeleteCustomer: (customerId: string) => void;
}

type TypeFilter = 'ALL' | CustomerType;

const TYPE_FILTERS: Array<{id: TypeFilter; label: string}> = [
  {id: 'ALL', label: 'All'},
  {id: 'GST', label: 'GST'},
  {id: 'NON_GST', label: 'Non-GST'},
];

export function CustomersView({
  customers,
  invoices,
  onAddCustomer,
  onEditCustomer,
  onDeleteCustomer,
}: CustomersViewProps) {
  const [query, setQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<TypeFilter>('ALL');
  const [pendingDelete, setPendingDelete] = useState<Customer | null>(null);

  const statsMap = useMemo(() => {
    const map = new Map<string, {count: number; total: number}>();
    for (const inv of invoices) {
      const prev = map.get(inv.customer.id) ?? {count: 0, total: 0};
      map.set(inv.customer.id, {
        count: prev.count + 1,
        total: round2(prev.total + inv.grandTotal),
      });
    }
    return map;
  }, [invoices]);

  const gstCount = useMemo(
    () => customers.filter((c) => (c.customerType ?? (c.gstin ? 'GST' : 'NON_GST')) === 'GST').length,
    [customers],
  );
  const nonGstCount = customers.length - gstCount;

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return customers.filter((c) => {
      const cType: CustomerType = c.customerType ?? (c.gstin ? 'GST' : 'NON_GST');
      if (typeFilter !== 'ALL' && cType !== typeFilter) return false;
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        c.mobile.toLowerCase().includes(q) ||
        (c.businessName && c.businessName.toLowerCase().includes(q)) ||
        c.address.toLowerCase().includes(q) ||
        c.state.toLowerCase().includes(q) ||
        (c.gstin && c.gstin.toLowerCase().includes(q))
      );
    });
  }, [customers, query, typeFilter]);

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#1B1530]">Customers</h1>
          <p className="text-sm text-[#5F5776] mt-0.5 tabular-nums">
            {customers.length} total · {gstCount} GST · {nonGstCount} Non-GST
          </p>
        </div>
        <button
          type="button"
          onClick={onAddCustomer}
          className="inline-flex items-center justify-center gap-2 min-h-[46px] px-5 py-2.5 rounded-xl bg-[#5B21B6] hover:bg-[#4C1D95] active:scale-[0.98] text-white text-sm font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Add Customer</span>
        </button>
      </div>

      {/* Search & Customer Type Filter */}
      <div className="flex flex-col md:flex-row md:items-center gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#787091] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by customer name or mobile number..."
            className="w-full min-h-[44px] pl-10 pr-4 py-2 rounded-xl bg-white border border-[#E7E3F3] text-sm text-[#1B1530] placeholder:text-[#787091] focus:border-[#5B21B6] outline-none"
          />
        </div>

        <div
          className="flex items-center gap-1 p-1 bg-[#F2EFF9] rounded-xl shrink-0"
          role="tablist"
          aria-label="Filter customers by type"
        >
          {TYPE_FILTERS.map((f) => {
            const active = typeFilter === f.id;
            return (
              <button
                key={f.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setTypeFilter(f.id)}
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

      {filtered.length === 0 ? (
        <div className="bg-white border border-[#E7E3F3] rounded-2xl px-6 py-12 text-center">
          <p className="text-sm font-semibold text-[#1B1530]">No customers found</p>
          <p className="text-xs text-[#787091] mt-1">
            {customers.length === 0
              ? 'Add your first customer to start managing your directory.'
              : 'Try a different name, mobile number, or customer type filter.'}
          </p>
          {customers.length === 0 && (
            <button
              type="button"
              onClick={onAddCustomer}
              className="mt-4 inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded-xl bg-[#5B21B6] text-white text-sm font-semibold hover:bg-[#4C1D95] transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Add Customer</span>
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((customer) => {
            const stat = statsMap.get(customer.id) ?? {count: 0, total: 0};
            const cType: CustomerType =
              customer.customerType ?? (customer.gstin ? 'GST' : 'NON_GST');
            const typeLabel = cType === 'GST' ? 'GST' : 'Non-GST';

            return (
              <div
                key={customer.id}
                className="bg-white border border-[#E7E3F3] rounded-2xl p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-2.5">
                  <div className="min-w-0">
                    <div className="flex items-baseline justify-between gap-2">
                      <h2 className="text-base font-semibold text-[#1B1530] truncate">
                        {customer.name}
                      </h2>
                      <span
                        className={`text-xs font-semibold shrink-0 ${
                          cType === 'GST' ? 'text-[#5B21B6]' : 'text-[#5F5776]'
                        }`}
                      >
                        {typeLabel}
                      </span>
                    </div>
                    <p className="text-xs text-[#787091] mt-0.5">
                      {customer.state}
                      {cType === 'GST' && customer.gstin
                        ? ` · GSTIN ${customer.gstin}`
                        : cType === 'GST'
                          ? ' · GSTIN not added'
                          : ' · Unregistered'}
                    </p>
                  </div>

                  <div className="space-y-1.5 text-sm text-[#5F5776]">
                    {customer.businessName && (
                      <p className="flex items-center gap-2 text-xs sm:text-sm text-[#1B1530] font-medium">
                        <Building2 className="w-3.5 h-3.5 text-[#5B21B6] shrink-0" />
                        <span className="truncate">{customer.businessName}</span>
                      </p>
                    )}
                    <p className="flex items-center gap-2 font-mono text-xs sm:text-sm">
                      <Phone className="w-3.5 h-3.5 text-[#787091] shrink-0" />
                      <span>+91 {customer.mobile}</span>
                    </p>
                    {customer.address && (
                      <p className="flex items-start gap-2 text-xs sm:text-sm leading-relaxed">
                        <MapPin className="w-3.5 h-3.5 text-[#787091] shrink-0 mt-0.5" />
                        <span>{customer.address}</span>
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between gap-3 pt-3.5 border-t border-[#E7E3F3]">
                  <div className="text-xs text-[#5F5776] tabular-nums">
                    <span className="font-semibold text-[#1B1530] font-mono">
                      {formatINR(stat.total, false)}
                    </span>
                    {' · '}
                    <span>
                      {stat.count} {stat.count === 1 ? 'bill' : 'bills'}
                    </span>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => onEditCustomer(customer)}
                      aria-label={`Edit ${customer.name}`}
                      className="min-h-[40px] px-3 rounded-xl text-xs font-medium text-[#5B21B6] hover:bg-[#F5F2FF] inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                      <span>Edit</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setPendingDelete(customer)}
                      aria-label={`Delete ${customer.name}`}
                      className="min-h-[40px] px-3 rounded-xl text-xs font-medium text-[#B91C1C] hover:bg-[#FEF2F2] inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Delete</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Delete Confirmation Modal */}
      <ModalSheet
        isOpen={pendingDelete !== null}
        onClose={() => setPendingDelete(null)}
        title="Delete Customer"
        subtitle="Please confirm before removing this customer record."
        maxWidthClass="sm:max-w-md"
      >
        {pendingDelete && (
          <div className="space-y-5">
            <div className="space-y-1">
              <p className="text-sm text-[#1B1530] leading-relaxed">
                Are you sure you want to delete{' '}
                <span className="font-semibold">{pendingDelete.name}</span>
                {pendingDelete.businessName ? ` (${pendingDelete.businessName})` : ''}?
              </p>
              <p className="text-xs text-[#787091]">
                Existing saved invoices for this customer will remain intact, but they will be
                removed from your customer list.
              </p>
            </div>

            <div className="flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setPendingDelete(null)}
                className="min-h-[44px] px-5 py-2 rounded-xl bg-[#F2EFF9] hover:bg-[#E7E3F3] text-[#1B1530] text-sm font-medium transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  onDeleteCustomer(pendingDelete.id);
                  setPendingDelete(null);
                }}
                className="min-h-[44px] px-5 py-2 rounded-xl bg-[#B91C1C] hover:bg-[#991B1B] text-white text-sm font-semibold transition-colors cursor-pointer"
              >
                Delete Customer
              </button>
            </div>
          </div>
        )}
      </ModalSheet>
    </div>
  );
}
