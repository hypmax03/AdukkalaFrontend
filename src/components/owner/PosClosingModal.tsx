import React, { useEffect, useState } from 'react';
import type { PosSettlementPreview } from '../../types';
import { ModalDialog } from '../common/ModalDialog';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Banknote,
  CheckCircle2,
  CreditCard,
  Lock,
  Receipt,
  X
} from 'lucide-react';

interface PosClosingModalProps {
  open: boolean;
  preview: PosSettlementPreview | null;
  loadingPreview: boolean;
  onClose: () => void;
  onConfirmClose: (payload: {
    actualCashCounted: number;
    closingNotes?: string;
    allowInFlightOnline?: boolean;
  }) => Promise<{ ok: boolean; error?: string }>;
}

const STEPS = [
  'Business Summary',
  'Payment Breakdown',
  'Cash Reconciliation',
  'Final Confirmation'
];

export const PosClosingModal: React.FC<PosClosingModalProps> = ({
  open,
  preview,
  loadingPreview,
  onClose,
  onConfirmClose
}) => {
  const [step, setStep] = useState<number>(0);
  const [cashInput, setCashInput] = useState<string>('');
  const [closingNotes, setClosingNotes] = useState<string>('');
  const [acknowledgedWarning, setAcknowledgedWarning] = useState<boolean>(false);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (open && preview) {
      setStep(0);
      setCashInput(preview.expectedCash.toFixed(2));
      setClosingNotes('');
      setAcknowledgedWarning(false);
      setErrorMsg(null);
    }
  }, [open, preview]);

  const expectedCash = preview?.expectedCash ?? 0;
  const parsedCash = Number(cashInput);
  const isCashValid = cashInput.trim() !== '' && Number.isFinite(parsedCash) && parsedCash >= 0;
  const cashDifference = isCashValid ? Number((parsedCash - expectedCash).toFixed(2)) : 0;

  const handleFinalize = async () => {
    if (submitting || !preview) return;
    if (!isCashValid) {
      setErrorMsg('Enter a valid non-negative Actual Cash Counted amount.');
      setStep(2);
      return;
    }
    if (!acknowledgedWarning) {
      setErrorMsg('Please confirm that you understand closing POS pauses new customer orders.');
      return;
    }
    setErrorMsg(null);
    setSubmitting(true);
    const res = await onConfirmClose({
      actualCashCounted: parsedCash,
      closingNotes: closingNotes.trim() || undefined,
      allowInFlightOnline: true
    });
    setSubmitting(false);
    if (!res.ok) {
      setErrorMsg(res.error || 'Unable to close POS session.');
    }
  };

  return (
    <ModalDialog
      open={open}
      onClose={() => {
        if (!submitting) onClose();
      }}
      labelledBy="pos-closing-title"
      maxWidthClass="max-w-3xl"
    >
      <div className="bg-[#F7F4EE] rounded-2xl border border-[#E2DBD0] shadow-2xl overflow-hidden max-h-[92dvh] flex flex-col">
        {/* Header */}
        <div className="p-5 sm:p-7 bg-[#20201E] text-[#F7F4EE] flex items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-[#B69A63] text-[12px] uppercase tracking-[0.16em] font-semibold">
              <Lock className="w-3.5 h-3.5" />
              <span>POS End-of-Day Settlement</span>
            </div>
            <h1 id="pos-closing-title" className="font-display text-2xl sm:text-3xl font-medium">
              Close POS &amp; Get Settlement
            </h1>
            {preview?.session && (
              <p className="text-[13px] text-[#D6D0C4] font-mono">
                {preview.session.sessionCode} · IST Date {preview.session.businessDate}
              </p>
            )}
          </div>
          <button
            type="button"
            disabled={submitting}
            onClick={onClose}
            aria-label="Close settlement dialog"
            className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-[#F7F4EE]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 4-Step Indicator */}
        <div className="px-5 sm:px-7 py-3 bg-[#EDE7DC] border-b border-[#E2DBD0] grid grid-cols-2 sm:grid-cols-4 gap-2">
          {STEPS.map((label, idx) => (
            <button
              key={label}
              type="button"
              onClick={() => preview && setStep(idx)}
              className={`px-3 py-2 rounded-xl text-left text-[12px] font-semibold transition-colors ${
                step === idx
                  ? 'bg-[#20201E] text-[#F7F4EE]'
                  : idx < step
                    ? 'bg-[#596B45]/15 text-[#596B45]'
                    : 'bg-white/70 text-[#77736D]'
              }`}
            >
              <div>Step {idx + 1}</div>
              <div className="truncate">{label}</div>
            </button>
          ))}
        </div>

        {/* Body */}
        <div className="p-5 sm:p-7 overflow-y-auto flex-1 space-y-5">
          {loadingPreview || !preview ? (
            <div className="py-12 text-center text-[#77736D]">
              Calculating live MongoDB session settlement totals…
            </div>
          ) : (
            <>
              {preview.inFlightOnlineCount > 0 && (
                <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-[13px] flex items-start gap-2.5">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-700" />
                  <span>
                    <strong>{preview.inFlightOnlineCount}</strong> online checkout(s) are currently awaiting completion. Existing initiated payment verifications will still complete safely even after POS closes.
                  </span>
                </div>
              )}

              {errorMsg && (
                <div
                  role="alert"
                  className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-[14px]"
                >
                  {errorMsg}
                </div>
              )}

              {/* STEP 1: BUSINESS SUMMARY */}
              {step === 0 && (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 text-[14px]">
                    <div className="p-4 rounded-xl bg-white border border-[#E2DBD0]">
                      <div className="text-[12px] text-[#77736D] uppercase">Business Date (IST)</div>
                      <div className="font-mono font-semibold text-[#20201E] mt-1">
                        {preview.session.businessDate}
                      </div>
                    </div>
                    <div className="p-4 rounded-xl bg-white border border-[#E2DBD0]">
                      <div className="text-[12px] text-[#77736D] uppercase">Opened At</div>
                      <div className="font-mono font-semibold text-[#20201E] mt-1">
                        {new Date(preview.session.openedAt).toLocaleString()}
                      </div>
                    </div>
                    <div className="p-4 rounded-xl bg-white border border-[#E2DBD0]">
                      <div className="text-[12px] text-[#77736D] uppercase">Closing Preview Time</div>
                      <div className="font-mono font-semibold text-[#20201E] mt-1">
                        {new Date(preview.previewTimestamp).toLocaleString()}
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
                    {[
                      { label: 'Total Orders', val: preview.orderSummary.totalOrders },
                      { label: 'Completed / Served', val: preview.orderSummary.completedOrders },
                      { label: 'Cancelled', val: preview.orderSummary.cancelledOrders },
                      {
                        label: 'Active / Pending',
                        val:
                          preview.orderSummary.pendingOrders +
                          preview.orderSummary.acceptedOrders +
                          preview.orderSummary.preparingOrders +
                          preview.orderSummary.readyOrders
                      }
                    ].map((card) => (
                      <div key={card.label} className="p-4 rounded-xl bg-white border border-[#E2DBD0]">
                        <div className="text-[12px] text-[#77736D]">{card.label}</div>
                        <div className="font-mono text-2xl font-semibold text-[#20201E] mt-1">
                          {card.val}
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="p-5 rounded-2xl bg-white border border-[#E2DBD0] space-y-2.5 text-[15px]">
                    <div className="flex justify-between">
                      <span className="text-[#77736D]">Total Gross Sales (Non-Cancelled)</span>
                      <span className="font-mono font-semibold">₹{preview.grossSales.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#77736D]">Discounts</span>
                      <span className="font-mono text-[#493528]">- ₹{preview.discounts.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#77736D]">Refunds Processed</span>
                      <span className="font-mono text-rose-700">- ₹{preview.refunds.toFixed(2)}</span>
                    </div>
                    <div className="pt-2.5 border-t border-[#E2DBD0] flex justify-between font-semibold text-[17px]">
                      <span>Net Sales</span>
                      <span className="font-mono text-[#20201E]">₹{preview.netSales.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between text-[#596B45] font-semibold">
                      <span>Total Collected Payments</span>
                      <span className="font-mono">₹{preview.totalCollectedPayments.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between text-amber-800 font-medium">
                      <span>Outstanding Unpaid Bills</span>
                      <span className="font-mono">₹{preview.outstandingPayments.toFixed(2)}</span>
                    </div>
                  </div>
                </div>
              )}

              {/* STEP 2: PAYMENT BREAKDOWN */}
              {step === 1 && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div className="p-5 rounded-2xl bg-white border border-[#E2DBD0] space-y-3">
                    <div className="flex items-center gap-2.5 border-b border-[#E2DBD0] pb-3">
                      <Banknote className="w-5 h-5 text-[#493528]" />
                      <h2 className="font-semibold text-[16px] text-[#20201E]">
                        Cash / Pay at Counter
                      </h2>
                    </div>
                    <div className="space-y-2 text-[14px]">
                      <div className="flex justify-between">
                        <span className="text-[#77736D]">Pay at Counter Paid</span>
                        <span className="font-mono font-semibold">
                          ₹{preview.cashSummary.payAtCounterCollections.toFixed(2)}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[#77736D]">Direct Cash Paid</span>
                        <span className="font-mono font-semibold">
                          ₹{preview.cashSummary.directCashCollections.toFixed(2)}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[#77736D]">Cash Refunds</span>
                        <span className="font-mono text-rose-700">
                          ₹{preview.cashSummary.cashRefunds.toFixed(2)}
                        </span>
                      </div>
                      <div className="pt-2 border-t border-[#E2DBD0] flex justify-between font-semibold text-[15px] text-[#20201E]">
                        <span>Expected Drawer Cash</span>
                        <span className="font-mono text-[#596B45]">
                          ₹{preview.cashSummary.expectedCashCollections.toFixed(2)}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="p-5 rounded-2xl bg-white border border-[#E2DBD0] space-y-3">
                    <div className="flex items-center gap-2.5 border-b border-[#E2DBD0] pb-3">
                      <CreditCard className="w-5 h-5 text-[#596B45]" />
                      <h2 className="font-semibold text-[16px] text-[#20201E]">
                        Online Payments (Gateway)
                      </h2>
                    </div>
                    <div className="space-y-2 text-[14px]">
                      <div className="flex justify-between">
                        <span className="text-[#77736D]">
                          Verified Captures ({preview.onlineSummary.verifiedOnlineCount})
                        </span>
                        <span className="font-mono font-semibold text-[#596B45]">
                          ₹{preview.onlineSummary.verifiedOnlineCollections.toFixed(2)}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[#77736D]">
                          Failed ({preview.onlineSummary.failedPaymentsCount}) — Excluded
                        </span>
                        <span className="font-mono text-rose-700">
                          ₹{preview.onlineSummary.failedPaymentsAmount.toFixed(2)}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[#77736D]">
                          Pending ({preview.onlineSummary.pendingPaymentsCount}) — Excluded
                        </span>
                        <span className="font-mono text-amber-700">
                          ₹{preview.onlineSummary.pendingPaymentsAmount.toFixed(2)}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[#77736D]">Online Refunds</span>
                        <span className="font-mono text-rose-700">
                          - ₹{preview.onlineSummary.onlineRefunds.toFixed(2)}
                        </span>
                      </div>
                      <div className="pt-2 border-t border-[#E2DBD0] flex justify-between font-semibold text-[15px]">
                        <span>Net Online Collections</span>
                        <span className="font-mono text-[#20201E]">
                          ₹{preview.onlineSummary.netOnlineCollections.toFixed(2)}
                        </span>
                      </div>
                    </div>
                    <p className="text-[12px] text-[#77736D] bg-[#F7F4EE] p-2.5 rounded-lg border border-[#E2DBD0]">
                      {preview.onlineSummary.gatewaySettlementNote}
                    </p>
                  </div>
                </div>
              )}

              {/* STEP 3: CASH RECONCILIATION */}
              {step === 2 && (
                <div className="p-5 sm:p-6 rounded-2xl bg-white border border-[#E2DBD0] space-y-5">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
                    <div>
                      <label
                        htmlFor="actual-cash-counted"
                        className="block text-[14px] font-semibold text-[#20201E] mb-1.5"
                      >
                        Actual Cash Counted (₹)
                      </label>
                      <input
                        id="actual-cash-counted"
                        type="number"
                        min={0}
                        step="0.01"
                        value={cashInput}
                        onChange={(e) => setCashInput(e.target.value)}
                        className="w-full px-4 py-3 rounded-xl bg-[#F7F4EE] border border-[#E2DBD0] font-mono text-xl font-semibold text-[#20201E] focus:border-[#596B45] focus:outline-none"
                      />
                    </div>
                    <div className="p-4 rounded-xl bg-[#F7F4EE] border border-[#E2DBD0]">
                      <div className="text-[12px] uppercase text-[#77736D]">Expected Cash</div>
                      <div className="font-mono text-2xl font-semibold text-[#20201E] mt-0.5">
                        ₹{expectedCash.toFixed(2)}
                      </div>
                    </div>
                  </div>

                  <div
                    className={`p-4 rounded-xl border flex flex-wrap items-center justify-between gap-3 ${
                      !isCashValid
                        ? 'bg-rose-50 border-rose-200 text-rose-800'
                        : cashDifference === 0
                          ? 'bg-[#596B45]/10 border-[#596B45]/30 text-[#596B45]'
                          : cashDifference > 0
                            ? 'bg-amber-50 border-amber-200 text-amber-900'
                            : 'bg-rose-50 border-rose-200 text-rose-800'
                    }`}
                  >
                    <div className="font-semibold text-[15px]">
                      {!isCashValid
                        ? 'Enter valid cash amount'
                        : cashDifference === 0
                          ? 'Drawer Balanced (Exact Match)'
                          : cashDifference > 0
                            ? `Cash Excess (+₹${cashDifference.toFixed(2)})`
                            : `Cash Shortage (-₹${Math.abs(cashDifference).toFixed(2)})`}
                    </div>
                    <div className="font-mono text-lg font-bold">
                      {cashDifference >= 0 ? '+' : ''}₹{cashDifference.toFixed(2)}
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="pos-closing-notes"
                      className="block text-[13px] font-semibold text-[#20201E] mb-1.5"
                    >
                      Closing Remarks / Variance Explanation (Optional)
                    </label>
                    <textarea
                      id="pos-closing-notes"
                      rows={2}
                      value={closingNotes}
                      onChange={(e) => setClosingNotes(e.target.value)}
                      placeholder="e.g. Shift drawer counted by Head Cashier; exact change verified."
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#F7F4EE] border border-[#E2DBD0] text-[14px] focus:border-[#596B45] focus:outline-none"
                    />
                  </div>
                </div>
              )}

              {/* STEP 4: FINAL CONFIRMATION */}
              {step === 3 && (
                <div className="space-y-4">
                  <div className="p-4 rounded-xl bg-amber-50 border border-amber-300 text-amber-950 flex items-start gap-3">
                    <AlertTriangle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
                    <div className="space-y-1 text-[14px]">
                      <div className="font-bold">
                        Closing POS will stop new customer orders and payments until the POS is reopened.
                      </div>
                      <p className="text-amber-900">
                        This settlement report will be permanently recorded and locked against modification. Original order and payment transactions remain untouched.
                      </p>
                    </div>
                  </div>

                  <div className="p-5 rounded-2xl bg-white border border-[#E2DBD0] grid grid-cols-2 sm:grid-cols-3 gap-4 text-[14px]">
                    <div>
                      <div className="text-[#77736D]">Session</div>
                      <div className="font-mono font-semibold text-[#20201E]">
                        {preview.session.sessionCode}
                      </div>
                    </div>
                    <div>
                      <div className="text-[#77736D]">Orders</div>
                      <div className="font-mono font-semibold text-[#20201E]">
                        {preview.orderSummary.totalOrders} ({preview.orderSummary.completedOrders} served)
                      </div>
                    </div>
                    <div>
                      <div className="text-[#77736D]">Net Sales</div>
                      <div className="font-mono font-semibold text-[#20201E]">
                        ₹{preview.netSales.toFixed(2)}
                      </div>
                    </div>
                    <div>
                      <div className="text-[#77736D]">Actual Cash Counted</div>
                      <div className="font-mono font-semibold text-[#493528]">
                        ₹{(isCashValid ? parsedCash : 0).toFixed(2)}
                      </div>
                    </div>
                    <div>
                      <div className="text-[#77736D]">Cash Variance</div>
                      <div className="font-mono font-semibold text-[#20201E]">
                        {cashDifference >= 0 ? '+' : ''}₹{cashDifference.toFixed(2)}
                      </div>
                    </div>
                    <div>
                      <div className="text-[#77736D]">Net Online</div>
                      <div className="font-mono font-semibold text-[#596B45]">
                        ₹{preview.onlineSummary.netOnlineCollections.toFixed(2)}
                      </div>
                    </div>
                  </div>

                  <label className="flex items-start gap-3 p-4 rounded-xl bg-white border border-[#E2DBD0] cursor-pointer text-[14px]">
                    <input
                      type="checkbox"
                      checked={acknowledgedWarning}
                      onChange={(e) => setAcknowledgedWarning(e.target.checked)}
                      className="mt-1 w-4 h-4 accent-[#596B45]"
                    />
                    <span className="font-medium text-[#20201E]">
                      I confirm the counted cash amount and approve closing the current POS business session.
                    </span>
                  </label>
                </div>
              )}
            </>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 sm:p-6 bg-white border-t border-[#E2DBD0] flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            disabled={submitting}
            onClick={() => (step === 0 ? onClose() : setStep((s) => Math.max(0, s - 1)))}
            className="btn-editorial-secondary"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{step === 0 ? 'Cancel' : 'Previous'}</span>
          </button>

          {step < 3 ? (
            <button
              type="button"
              disabled={!preview || (step === 2 && !isCashValid)}
              onClick={() => setStep((s) => Math.min(3, s + 1))}
              className="btn-editorial-primary disabled:opacity-45"
            >
              <span>Continue</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              disabled={submitting || !preview || !acknowledgedWarning || !isCashValid}
              onClick={() => void handleFinalize()}
              className="btn-editorial-primary bg-[#20201E] hover:bg-[#493528] disabled:opacity-45"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>{submitting ? 'Finalizing Settlement...' : 'Confirm & Close POS'}</span>
            </button>
          )}
        </div>
      </div>
    </ModalDialog>
  );
};
