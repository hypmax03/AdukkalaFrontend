import React from 'react';
import { CreditCard, Banknote, ShieldCheck, Clock } from 'lucide-react';

interface PaymentMethodSelectorProps {
  selectedMethod: 'PAY_AT_COUNTER' | 'RAZORPAY';
  onChange: (method: 'PAY_AT_COUNTER' | 'RAZORPAY') => void;
  totalAmount: number;
  tableNumber?: string;
}

export const PaymentMethodSelector: React.FC<PaymentMethodSelectorProps> = ({
  selectedMethod,
  onChange,
  totalAmount,
  tableNumber
}) => {
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-semibold text-[#20201E] text-[14px]">
          Payment Method
        </span>
        <span className="text-[12px] text-[#77736D]">
          Guest checkout · No login required
        </span>
      </div>

      <div
        role="radiogroup"
        aria-label="Select payment method"
        className="grid grid-cols-1 sm:grid-cols-2 gap-3"
      >
        <button
          type="button"
          role="radio"
          aria-checked={selectedMethod === 'RAZORPAY'}
          onClick={() => onChange('RAZORPAY')}
          className={`p-3.5 rounded-xl border text-left transition-colors flex items-start gap-3 ${
            selectedMethod === 'RAZORPAY'
              ? 'bg-white border-[#596B45] ring-1 ring-[#596B45]'
              : 'bg-white border-[#E2DBD0] hover:border-[#B69A63]'
          }`}
        >
          <div
            className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
              selectedMethod === 'RAZORPAY'
                ? 'bg-[#596B45] text-[#F7F4EE]'
                : 'bg-[#F7F4EE] text-[#493528]'
            }`}
          >
            <CreditCard className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <div className="text-[14px] font-semibold text-[#20201E]">
              Pay Online
            </div>
            <div className="text-[12px] text-[#77736D] leading-snug mt-0.5">
              UPI, cards &amp; net banking via Razorpay
            </div>
          </div>
        </button>

        <button
          type="button"
          role="radio"
          aria-checked={selectedMethod === 'PAY_AT_COUNTER'}
          onClick={() => onChange('PAY_AT_COUNTER')}
          className={`p-3.5 rounded-xl border text-left transition-colors flex items-start gap-3 ${
            selectedMethod === 'PAY_AT_COUNTER'
              ? 'bg-white border-[#596B45] ring-1 ring-[#596B45]'
              : 'bg-white border-[#E2DBD0] hover:border-[#B69A63]'
          }`}
        >
          <div
            className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
              selectedMethod === 'PAY_AT_COUNTER'
                ? 'bg-[#596B45] text-[#F7F4EE]'
                : 'bg-[#F7F4EE] text-[#493528]'
            }`}
          >
            <Banknote className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <div className="text-[14px] font-semibold text-[#20201E]">
              Pay at Counter
            </div>
            <div className="text-[12px] text-[#77736D] leading-snug mt-0.5">
              Order now and pay at the counter
            </div>
          </div>
        </button>
      </div>

      <div className="p-3.5 rounded-xl bg-[#20201E] text-[#F7F4EE] flex items-center gap-3">
        {selectedMethod === 'RAZORPAY' ? (
          <ShieldCheck className="w-4 h-4 sm:w-5 sm:h-5 text-[#B69A63] shrink-0" />
        ) : (
          <Clock className="w-4 h-4 sm:w-5 sm:h-5 text-[#B69A63] shrink-0" />
        )}
        <span className="text-[13px] leading-relaxed text-[#D6D0C4]">
          {selectedMethod === 'RAZORPAY'
            ? `Razorpay checkout opens securely for ₹${totalAmount.toFixed(2)}. Order confirms as Paid after backend verification.`
            : `Your order will be saved${tableNumber ? ` for Table ${tableNumber}` : ''} with status Pending. Please pay at the counter.`}
        </span>
      </div>
    </div>
  );
};
