import React, {useEffect, useState} from 'react';
import {RotateCcw} from 'lucide-react';
import type {BusinessProfile} from '../types';
import {INDIAN_STATES, getStateCode} from '../utils/billing';
import {ModalSheet} from './ModalSheet';

interface BusinessSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  business: BusinessProfile;
  onSave: (updated: BusinessProfile) => void;
  onResetDemoData: () => void;
}

export function BusinessSettingsModal({
  isOpen,
  onClose,
  business,
  onSave,
  onResetDemoData,
}: BusinessSettingsModalProps) {
  const [form, setForm] = useState<BusinessProfile>(business);
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setForm(business);
    setConfirmReset(false);
  }, [isOpen, business]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const stateCode = getStateCode(form.state);
    onSave({
      ...form,
      name: form.name.trim() || 'Smart Billing Store (Demo)',
      stateCode,
      invoicePrefix: form.invoicePrefix.trim().toUpperCase() || 'SBI',
      gstin: form.gstin.trim().toUpperCase(),
    });
    onClose();
  };

  return (
    <ModalSheet
      isOpen={isOpen}
      onClose={onClose}
      title="Business Profile"
      subtitle="Displayed on generated invoices and used to auto-detect CGST/SGST vs IGST."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="biz-name" className="block text-sm font-medium text-[#1B1530] mb-1.5">
            Business Name
          </label>
          <input
            id="biz-name"
            type="text"
            value={form.name}
            onChange={(e) => setForm({...form, name: e.target.value})}
            className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[#E7E3F3] text-sm text-[#1B1530] focus:border-[#5B21B6] outline-none"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="biz-state" className="block text-sm font-medium text-[#1B1530] mb-1.5">
              Business State
            </label>
            <select
              id="biz-state"
              value={form.state}
              onChange={(e) => setForm({...form, state: e.target.value})}
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[#E7E3F3] bg-white text-sm text-[#1B1530] focus:border-[#5B21B6] outline-none"
            >
              {INDIAN_STATES.map((s) => (
                <option key={s.code} value={s.name}>
                  {s.name} ({s.code})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="biz-city" className="block text-sm font-medium text-[#1B1530] mb-1.5">
              City
            </label>
            <input
              id="biz-city"
              type="text"
              value={form.city}
              onChange={(e) => setForm({...form, city: e.target.value})}
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[#E7E3F3] text-sm text-[#1B1530] focus:border-[#5B21B6] outline-none"
            />
          </div>
        </div>

        <div>
          <label htmlFor="biz-address" className="block text-sm font-medium text-[#1B1530] mb-1.5">
            Address
          </label>
          <input
            id="biz-address"
            type="text"
            value={form.address}
            onChange={(e) => setForm({...form, address: e.target.value})}
            className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[#E7E3F3] text-sm text-[#1B1530] focus:border-[#5B21B6] outline-none"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="biz-mobile" className="block text-sm font-medium text-[#1B1530] mb-1.5">
              Phone Number
            </label>
            <input
              id="biz-mobile"
              type="tel"
              value={form.mobile}
              onChange={(e) => setForm({...form, mobile: e.target.value.replace(/\D/g, '').slice(0, 10)})}
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[#E7E3F3] font-mono text-sm text-[#1B1530] focus:border-[#5B21B6] outline-none"
            />
          </div>
          <div>
            <label htmlFor="biz-prefix" className="block text-sm font-medium text-[#1B1530] mb-1.5">
              Invoice Prefix
            </label>
            <input
              id="biz-prefix"
              type="text"
              maxLength={8}
              value={form.invoicePrefix}
              onChange={(e) =>
                setForm({
                  ...form,
                  invoicePrefix: e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''),
                })
              }
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[#E7E3F3] font-mono text-sm text-[#1B1530] focus:border-[#5B21B6] outline-none"
            />
          </div>
        </div>

        <div>
          <label htmlFor="biz-gstin" className="block text-sm font-medium text-[#1B1530] mb-1.5">
            Sample GSTIN <span className="text-xs font-normal text-[#787091]">(Optional)</span>
          </label>
          <input
            id="biz-gstin"
            type="text"
            maxLength={15}
            value={form.gstin}
            onChange={(e) =>
              setForm({
                ...form,
                gstin: e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 15),
              })
            }
            className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[#E7E3F3] font-mono text-sm text-[#1B1530] focus:border-[#5B21B6] outline-none"
          />
        </div>

        <div className="flex items-center justify-end gap-2.5 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] px-5 py-2 rounded-xl bg-[#F2EFF9] hover:bg-[#E7E3F3] text-[#1B1530] text-sm font-medium cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="min-h-[44px] px-5 py-2 rounded-xl bg-[#5B21B6] hover:bg-[#4C1D95] text-white text-sm font-semibold cursor-pointer"
          >
            Save Profile
          </button>
        </div>
      </form>

      <div className="mt-6 pt-5 border-t border-[#E7E3F3]">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-sm font-medium text-[#1B1530]">Reset Sample Data</p>
            <p className="text-xs text-[#787091]">Restore default demo customers, products & bills.</p>
          </div>
          {confirmReset ? (
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  onResetDemoData();
                  onClose();
                }}
                className="min-h-[38px] px-3 rounded-xl bg-[#B91C1C] text-white text-xs font-semibold cursor-pointer"
              >
                Confirm Reset
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="min-h-[38px] px-3 rounded-xl bg-[#F2EFF9] text-[#5F5776] text-xs font-medium cursor-pointer"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 rounded-xl bg-[#FEF2F2] hover:bg-[#FEE2E2] text-[#B91C1C] text-xs font-semibold shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset</span>
            </button>
          )}
        </div>
      </div>
    </ModalSheet>
  );
}
