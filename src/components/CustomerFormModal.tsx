import React, {useEffect, useState} from 'react';
import type {Customer, CustomerType} from '../types';
import {INDIAN_STATES} from '../utils/billing';
import {ModalSheet} from './ModalSheet';

interface CustomerFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (data: Omit<Customer, 'id' | 'createdAt'>, editingId?: string) => void;
  initialCustomer?: Customer | null;
  defaultState?: string;
}

interface FieldErrors {
  name?: string;
  mobile?: string;
  gstin?: string;
}

export function CustomerFormModal({
  isOpen,
  onClose,
  onSave,
  initialCustomer,
  defaultState = 'Karnataka',
}: CustomerFormModalProps) {
  const [name, setName] = useState('');
  const [mobile, setMobile] = useState('');
  const [businessName, setBusinessName] = useState('');
  const [address, setAddress] = useState('');
  const [state, setState] = useState(defaultState);
  const [customerType, setCustomerType] = useState<CustomerType>('GST');
  const [gstin, setGstin] = useState('');
  const [errors, setErrors] = useState<FieldErrors>({});

  useEffect(() => {
    if (!isOpen) return;
    if (initialCustomer) {
      setName(initialCustomer.name);
      setMobile(initialCustomer.mobile);
      setBusinessName(initialCustomer.businessName ?? '');
      setAddress(initialCustomer.address);
      setState(initialCustomer.state || defaultState);
      setCustomerType(
        initialCustomer.customerType ?? (initialCustomer.gstin ? 'GST' : 'NON_GST'),
      );
      setGstin(initialCustomer.gstin ?? '');
    } else {
      setName('');
      setMobile('');
      setBusinessName('');
      setAddress('');
      setState(defaultState);
      setCustomerType('GST');
      setGstin('');
    }
    setErrors({});
  }, [isOpen, initialCustomer, defaultState]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim();
    const cleanMobile = mobile.replace(/\D/g, '').slice(0, 10);
    const cleanBusiness = businessName.trim();
    const cleanAddress = address.trim();
    const cleanGstin = customerType === 'GST' ? gstin.trim().toUpperCase() : '';

    const nextErrors: FieldErrors = {};

    if (!cleanName) {
      nextErrors.name = 'Customer name is required.';
    }
    if (cleanMobile.length !== 10) {
      nextErrors.mobile = 'Enter a valid 10-digit mobile number.';
    }
    if (customerType === 'GST' && cleanGstin && cleanGstin.length !== 15) {
      nextErrors.gstin = 'Optional GSTIN must be 15 characters, or leave blank.';
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    onSave(
      {
        name: cleanName,
        mobile: cleanMobile,
        businessName: cleanBusiness || undefined,
        address: cleanAddress,
        state,
        customerType,
        gstin: cleanGstin || undefined,
      },
      initialCustomer?.id,
    );
    onClose();
  };

  return (
    <ModalSheet
      isOpen={isOpen}
      onClose={onClose}
      title={initialCustomer ? 'Edit Customer' : 'Add Customer'}
      subtitle="Save customer details locally for billing and quick lookup."
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        {/* Customer Type */}
        <div>
          <span className="block text-sm font-medium text-[#1B1530] mb-1.5">
            Customer Type <span className="text-[#B91C1C]">*</span>
          </span>
          <div
            className="grid grid-cols-2 gap-1.5 p-1 bg-[#F2EFF9] rounded-xl"
            role="radiogroup"
            aria-label="Customer type"
          >
            <button
              type="button"
              role="radio"
              aria-checked={customerType === 'GST'}
              onClick={() => {
                setCustomerType('GST');
                setErrors((prev) => ({...prev, gstin: undefined}));
              }}
              className={`min-h-[42px] rounded-lg text-sm font-semibold transition-colors cursor-pointer ${
                customerType === 'GST'
                  ? 'bg-[#5B21B6] text-white'
                  : 'text-[#5F5776] hover:text-[#1B1530]'
              }`}
            >
              GST Customer
            </button>
            <button
              type="button"
              role="radio"
              aria-checked={customerType === 'NON_GST'}
              onClick={() => {
                setCustomerType('NON_GST');
                setErrors((prev) => ({...prev, gstin: undefined}));
              }}
              className={`min-h-[42px] rounded-lg text-sm font-semibold transition-colors cursor-pointer ${
                customerType === 'NON_GST'
                  ? 'bg-[#5B21B6] text-white'
                  : 'text-[#5F5776] hover:text-[#1B1530]'
              }`}
            >
              Non-GST
            </button>
          </div>
        </div>

        {/* Customer Name (Required) */}
        <div>
          <label htmlFor="cust-name" className="block text-sm font-medium text-[#1B1530] mb-1.5">
            Customer Name <span className="text-[#B91C1C]">*</span>
          </label>
          <input
            id="cust-name"
            type="text"
            required
            aria-invalid={Boolean(errors.name)}
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              if (errors.name) setErrors((prev) => ({...prev, name: undefined}));
            }}
            placeholder="e.g., Rahul Verma (Sample)"
            className={`w-full min-h-[44px] px-3.5 py-2 rounded-xl border bg-white text-sm text-[#1B1530] placeholder:text-[#787091] outline-none ${
              errors.name
                ? 'border-[#B91C1C] focus:border-[#B91C1C]'
                : 'border-[#E7E3F3] focus:border-[#5B21B6]'
            }`}
          />
          {errors.name && (
            <p role="alert" className="text-xs font-medium text-[#B91C1C] mt-1">
              {errors.name}
            </p>
          )}
        </div>

        {/* Mobile & State */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="cust-mobile" className="block text-sm font-medium text-[#1B1530] mb-1.5">
              Mobile Number <span className="text-[#B91C1C]">*</span>
            </label>
            <input
              id="cust-mobile"
              type="tel"
              inputMode="numeric"
              required
              maxLength={10}
              aria-invalid={Boolean(errors.mobile)}
              value={mobile}
              onChange={(e) => {
                const digits = e.target.value.replace(/\D/g, '').slice(0, 10);
                setMobile(digits);
                if (errors.mobile && digits.length === 10) {
                  setErrors((prev) => ({...prev, mobile: undefined}));
                }
              }}
              placeholder="10-digit number"
              className={`w-full min-h-[44px] px-3.5 py-2 rounded-xl border bg-white font-mono text-sm text-[#1B1530] placeholder:text-[#787091] placeholder:font-sans outline-none ${
                errors.mobile
                  ? 'border-[#B91C1C] focus:border-[#B91C1C]'
                  : 'border-[#E7E3F3] focus:border-[#5B21B6]'
              }`}
            />
            {errors.mobile ? (
              <p role="alert" className="text-xs font-medium text-[#B91C1C] mt-1">
                {errors.mobile}
              </p>
            ) : (
              <p className="text-[11px] text-[#787091] mt-1 tabular-nums">
                {mobile.length}/10 digits
              </p>
            )}
          </div>

          <div>
            <label htmlFor="cust-state" className="block text-sm font-medium text-[#1B1530] mb-1.5">
              State
            </label>
            <select
              id="cust-state"
              value={state}
              onChange={(e) => setState(e.target.value)}
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[#E7E3F3] bg-white text-sm text-[#1B1530] focus:border-[#5B21B6] outline-none"
            >
              {INDIAN_STATES.map((s) => (
                <option key={s.code} value={s.name}>
                  {s.name} ({s.code})
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Business Name (Optional) */}
        <div>
          <label htmlFor="cust-business" className="block text-sm font-medium text-[#1B1530] mb-1.5">
            Business Name <span className="text-xs font-normal text-[#787091]">(Optional)</span>
          </label>
          <input
            id="cust-business"
            type="text"
            value={businessName}
            onChange={(e) => setBusinessName(e.target.value)}
            placeholder="e.g., Shanti General Store"
            className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[#E7E3F3] bg-white text-sm text-[#1B1530] placeholder:text-[#787091] focus:border-[#5B21B6] outline-none"
          />
        </div>

        {/* Address */}
        <div>
          <label htmlFor="cust-address" className="block text-sm font-medium text-[#1B1530] mb-1.5">
            Address <span className="text-xs font-normal text-[#787091]">(Optional)</span>
          </label>
          <textarea
            id="cust-address"
            rows={2}
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            placeholder="Street, area, city, PIN code"
            className="w-full px-3.5 py-2.5 rounded-xl border border-[#E7E3F3] bg-white text-sm text-[#1B1530] placeholder:text-[#787091] focus:border-[#5B21B6] outline-none resize-none"
          />
        </div>

        {/* GSTIN (Optional, shown for GST customers) */}
        {customerType === 'GST' && (
          <div>
            <label htmlFor="cust-gstin" className="block text-sm font-medium text-[#1B1530] mb-1.5">
              GSTIN <span className="text-xs font-normal text-[#787091]">(Optional, 15 characters)</span>
            </label>
            <input
              id="cust-gstin"
              type="text"
              maxLength={15}
              aria-invalid={Boolean(errors.gstin)}
              value={gstin}
              onChange={(e) => {
                const next = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 15);
                setGstin(next);
                if (errors.gstin) setErrors((prev) => ({...prev, gstin: undefined}));
              }}
              placeholder="e.g., 29SAMPL1234A1Z5"
              className={`w-full min-h-[44px] px-3.5 py-2 rounded-xl border bg-white font-mono text-sm text-[#1B1530] placeholder:text-[#787091] placeholder:font-sans outline-none ${
                errors.gstin
                  ? 'border-[#B91C1C] focus:border-[#B91C1C]'
                  : 'border-[#E7E3F3] focus:border-[#5B21B6]'
              }`}
            />
            {errors.gstin ? (
              <p role="alert" className="text-xs font-medium text-[#B91C1C] mt-1">
                {errors.gstin}
              </p>
            ) : (
              <p className="text-[11px] text-[#787091] mt-1">
                Stored locally for demo billing. Leave blank if unregistered.
              </p>
            )}
          </div>
        )}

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
            className="min-h-[46px] px-5 py-2 rounded-xl bg-[#5B21B6] hover:bg-[#4C1D95] text-white text-sm font-semibold transition-colors cursor-pointer"
          >
            Save Customer
          </button>
        </div>
      </form>
    </ModalSheet>
  );
}
