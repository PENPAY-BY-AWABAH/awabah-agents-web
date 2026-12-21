import React, { useState, useMemo, FormEvent } from 'react';
import {
  ChevronLeft,
  ShieldCheck,
  Info,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Sparkles,
  Lock,
  ArrowRight,
  Check,
  X,
} from 'lucide-react';

export interface RsaFundingScreenProps {
  minAmount?: number;
  presetAmounts?: readonly number[];
  onBack?: () => void;
  onValidateSuccess?: (amount: number) => void;
}

export interface PresetAmountOption {
  value: number;
  label: string;
}

/**
 * Discriminated union representing the live validation state of the deposit input.
 */
export type ValidationStatus = 'idle' | 'invalid' | 'valid';

export default function ReturningUserRemit({
  minAmount = 1000,
  presetAmounts = [1000, 2500, 5000, 10000],
  onBack,
  onValidateSuccess
}: RsaFundingScreenProps): React.ReactElement {
  // Raw numeric string state (digits only) to prevent cursor jumping and ensure clean formatting
  const [rawAmount, setRawAmount] = useState<string>('');
  const [isTouched, setIsTouched] = useState<boolean>(false);
  const [isLoading, _setIsLoading] = useState<boolean>(false);
  const [showSuccessModal, setShowSuccessModal] = useState<boolean>(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Build strongly-typed preset amount options
  const presetOptions: PresetAmountOption[] = useMemo(
    () =>
      presetAmounts.map((value: number) => ({
        value,
        label: `₦${value.toLocaleString('en-NG')}`,
      })),
    [presetAmounts]
  );

  // Parse numeric value safely
  const numericAmount: number = useMemo(() => {
    const parsed = parseInt(rawAmount, 10);
    return Number.isNaN(parsed) ? 0 : parsed;
  }, [rawAmount]);

  // Format numeric value with commas for display (e.g., "1000" -> "1,000")
  const formattedDisplayAmount: string = useMemo(() => {
    if (!rawAmount) return '';
    return numericAmount.toLocaleString('en-NG');
  }, [rawAmount, numericAmount]);

  // Derived validation status and boolean helpers
  const validationStatus: ValidationStatus = useMemo(() => {
    if (numericAmount >= minAmount) return 'valid';
    if (isTouched && rawAmount.length > 0 && numericAmount < minAmount) return 'invalid';
    return 'idle';
  }, [numericAmount, minAmount, isTouched, rawAmount.length]);

  const isValidAmount: boolean = validationStatus === 'valid';
  const showError: boolean = validationStatus === 'invalid';

  // Trigger temporary subtle toast notification
  const triggerToast = (msg: string): void => {
    setToastMessage(msg);
    window.setTimeout(() => {
      setToastMessage((prev: string | null) => (prev === msg ? null : prev));
    }, 3200);
  };

  // Handle typing in the currency input
  const handleAmountChange = (e: React.ChangeEvent<HTMLInputElement>): void => {
    const digitsOnly: string = e.target.value.replace(/\D/g, '');
    // Cap input length to prevent absurd numbers (up to 999,999,999)
    if (digitsOnly.length <= 9) {
      setRawAmount(digitsOnly);
      if (!isTouched && digitsOnly.length > 0) {
        setIsTouched(true);
      }
    }
  };

  // Handle clicking a quick-select preset amount pill
  const handlePresetClick = (preset: number): void => {
    setRawAmount(String(preset));
    setIsTouched(true);
  };

  // Handle Back button interaction
  const handleBack = (): void => {
    if (onBack) {
      onBack();
    } else {
      triggerToast('Navigated back to RSA PIN generation summary');
    }
  };

  // Close confirmation modal & notify user
  const handleCloseModal = (): void => {
    setShowSuccessModal(false);
    triggerToast(`RSA PIN activated with ₦${numericAmount.toLocaleString('en-NG')} deposit`);
  };

  return (
    <div className="min-h-screen w-full bg-white pb-[100px] text-slate-900 flex flex-col items-center justify-center sm:py-8 sm:px-3 font-sans antialiased selection:bg-emerald-100 selection:text-emerald-900">
       <header className="fixed w-full top-0 z-[1] bg-white backdrop-blur-md border-b border-slate-100 px-3 py-4 flex items-center justify-between">
          <button
            type="button"
            onClick={handleBack}
            className="group inline-flex items-center gap-2 text-slate-700 hover:text-slate-950 active:scale-[0.98] transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 rounded-full pr-2 py-1"
            aria-label="Go back"
          >
            <span className="w-9 h-9 rounded-full bg-slate-100 group-hover:bg-slate-200/80 group-active:bg-slate-200 flex items-center justify-center transition-colors">
              <ChevronLeft className="w-5 h-5 text-slate-700 group-hover:-translate-x-0.5 transition-transform" />
            </span>
            <span className="text-[15px] font-semibold tracking-tight">Back</span>
          </button>

          {/* Trust & Regulatory Badge */}
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50/90 border border-emerald-200/70 text-emerald-800">
            <ShieldCheck className="w-3.5 h-3.5 text-[#009A5B] shrink-0" />
            <span className="text-[11px] font-semibold tracking-wide uppercase">
              PENCOM Regulated
            </span>
          </div>
        </header>
      {/* Subtle Top Toast Feedback */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed top-4 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2.5 bg-slate-900 text-white text-xs sm:text-sm font-medium px-4 py-2.5 rounded-full shadow-lg shadow-slate-900/15 border border-slate-800"
        >
          <span className="w-2 h-2 rounded-full bg-emerald-400 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Mobile App Viewport Shell */}
      <div className="w-full  min-h-screen sm:min-h-[760px] bg-slate-50/70 sm:bg-white sm:rounded-[32px] sm:border sm:border-slate-200/80 sm:shadow-[0_24px_60px_-15px_rgba(15,23,42,0.08)] flex flex-col justify-between overflow-hidden relative">
        {/* Main Content Area */}
        <main className="flex-grow pt-[100px] pb-[100px] flex flex-col">
          {/* 2. Main Card Container */}
          <div className="bg-white rounded-3xl border border-slate-200/80 shadow-[0_8px_30px_rgb(0,0,0,0.03)] p-5 sm:p-7 flex-1 flex flex-col justify-between">
            <div>
              {/* 3. Header & Helpful Subtitle */}
              <div className="text-center mb-6">
                <h1 className="text-2xl sm:text-[26px] font-bold text-slate-900 tracking-tight leading-snug">
                  Fill in the details to pay
                </h1>
                <p className="mt-1.5 text-sm text-slate-500 leading-relaxed max-w-[310px] mx-auto">
                  Fund your Retirement Savings Account (RSA) to complete PIN activation
                </p>
              </div>

              {/* 4. Upgraded PENCOM Activation Requirement Callout Banner */}
              <div
                role="region"
                aria-label="PENCOM Activation Requirement"
                className="relative overflow-hidden rounded-2xl bg-amber-50/85 border border-amber-200/90 p-4 mb-7 shadow-[0_2px_10px_-3px_rgba(245,158,11,0.12)]"
              >
                {/* Crisp left accent bar */}
                <div className="absolute left-0 top-0 bottom-0 w-1 bg-amber-500" />

                <div className="flex items-start gap-3.5">
                  <div className="w-8 h-8 rounded-xl bg-amber-100 border border-amber-200/80 flex items-center justify-center shrink-0 mt-0.5">
                    <Info className="w-4 h-4 text-amber-700" strokeWidth={2.25} />
                  </div>

                  <div className="space-y-1">
                    <h2 className="text-[13px] font-bold text-amber-950 tracking-tight">
                      PENCOM Activation Requirement
                    </h2>
                    <p className="text-[13px] text-amber-900/90 leading-relaxed">
                      PENCOM mandates that all generated RSA PINs must be funded with at least{' '}
                      <span className="font-bold text-amber-950 bg-amber-200/50 px-1.5 py-0.5 rounded">
                        ₦{minAmount.toLocaleString('en-NG')}
                      </span>{' '}
                      before the PIN is issued to the user.
                    </p>
                  </div>
                </div>
              </div>

              {/* 5. Enhanced Amount Input Form */}
              <form onSubmit={(e:FormEvent)=>{
                e.preventDefault()
                if(onValidateSuccess)
                {
                onValidateSuccess(Number(rawAmount))
                }
              }} noValidate className="space-y-5">
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label
                      htmlFor="rsa-funding-amount"
                      className="text-sm font-semibold text-slate-800 flex items-center gap-1"
                    >
                      <span>Amount</span>
                      <span className="text-rose-500 font-bold" aria-hidden="true">
                        *
                      </span>
                    </label>

                    <span className="text-xs font-medium text-slate-400">
                      Min. ₦{minAmount.toLocaleString('en-NG')}
                    </span>
                  </div>

                  {/* Input Group with Leading Naira Badge & Trailing Validation Icon */}
                  <div
                    className={`relative flex items-center rounded-2xl border bg-white transition-all duration-200 ${
                      showError
                        ? 'border-rose-400 ring-4 ring-rose-500/10'
                        : isValidAmount
                        ? 'border-[#009A5B] ring-4 ring-emerald-500/10'
                        : 'border-slate-200 focus-within:border-[#009A5B] focus-within:ring-4 focus-within:ring-emerald-500/10 hover:border-slate-300'
                    }`}
                  >
                    {/* Leading Currency Badge */}
                    <div
                      className={`pl-3.5 pr-3 py-3.5 flex items-center justify-center border-r transition-colors ${
                        showError
                          ? 'border-rose-100 text-rose-600'
                          : isValidAmount
                          ? 'border-emerald-100 text-[#009A5B]'
                          : 'border-slate-100 text-slate-500'
                      }`}
                    >
                      <span className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-slate-100/90 font-bold text-base text-slate-700">
                        ₦
                      </span>
                    </div>

                    <input
                      id="rsa-funding-amount"
                      type="text"
                      inputMode="numeric"
                      autoComplete="off"
                      placeholder="Enter Amount"
                      value={formattedDisplayAmount}
                      onChange={handleAmountChange}
                      onBlur={() => setIsTouched(true)}
                      aria-invalid={showError}
                      aria-describedby="amount-feedback"
                      className="w-full py-3.5 px-3.5 text-lg font-semibold text-slate-900 placeholder:text-slate-400 placeholder:font-normal bg-transparent focus:outline-none tracking-tight"
                    />

                    {/* Trailing Live Validation Status Icon */}
                    <div className="pr-3.5 flex items-center shrink-0">
                      {isValidAmount && (
                        <span
                          title="Minimum PENCOM funding requirement met"
                          className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-emerald-50 text-[#009A5B]"
                        >
                          <CheckCircle2 className="w-5 h-5" />
                        </span>
                      )}
                      {showError && (
                        <span
                          title="Amount below minimum threshold"
                          className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-rose-50 text-rose-500"
                        >
                          <AlertCircle className="w-5 h-5" />
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Live Validation Inline Message */}
                  <div id="amount-feedback" className="min-h-[22px] mt-1.5 px-0.5">
                    {showError ? (
                      <p className="text-xs font-medium text-rose-600 flex items-center gap-1.5">
                        <span>
                          Minimum initial deposit required by PENCOM is{' '}
                          <strong className="font-semibold">
                            ₦{minAmount.toLocaleString('en-NG')}
                          </strong>
                          .
                        </span>
                      </p>
                    ) : isValidAmount ? (
                      <p className="text-xs font-medium text-[#009A5B] flex items-center gap-1.5">
                        <span>Eligible for instant RSA PIN activation & issuance.</span>
                      </p>
                    ) : (
                      <p className="text-xs text-slate-400">
                        Select a quick amount below or type a custom figure.
                      </p>
                    )}
                  </div>

                  {/* Quick-Select Preset Amount Pills */}
                  <div className="mt-3">
                    <div className="grid grid-cols-4 gap-2">
                      {presetOptions.map((option: PresetAmountOption) => {
                        const isSelected: boolean = numericAmount === option.value;
                        return (
                          <button
                            key={option.value}
                            type="button"
                            onClick={() => handlePresetClick(option.value)}
                            className={`py-2 px-1.5 rounded-xl text-xs font-semibold border transition-all active:scale-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${
                              isSelected
                                ? 'bg-emerald-50 border-[#009A5B] text-[#009A5B] shadow-xs'
                                : 'bg-slate-50/80 border-slate-200/80 text-slate-600 hover:bg-slate-100 hover:border-slate-300 hover:text-slate-900'
                            }`}
                          >
                            {option.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* 6. Primary CTA Button */}
                <div className="pt-2">
                  <button
                    type="submit"
                    disabled={!isValidAmount || isLoading}
                    className={`w-full py-4 px-6 rounded-2xl font-semibold text-[15px] tracking-tight flex items-center justify-center gap-2.5 transition-all duration-200 focus:outline-none focus-visible:ring-4 focus-visible:ring-emerald-500/30 ${
                      isValidAmount && !isLoading
                        ? 'bg-[#009A5B] hover:bg-[#00854E] active:scale-[0.99] text-white shadow-[0_10px_24px_-6px_rgba(0,154,91,0.45)] cursor-pointer'
                        : isLoading
                        ? 'bg-[#009A5B] text-white cursor-wait opacity-95'
                        : 'bg-slate-200/80 text-slate-400 cursor-not-allowed shadow-none'
                    }`}
                  >
                    {isLoading ? (
                      <>
                        <Loader2 className="w-5 h-5 animate-spin" />
                        <span>Validating RSA PIN...</span>
                      </>
                    ) : (
                      <>
                        <span>Validate RSA PIN</span>
                        {isValidAmount && <ArrowRight className="w-4 h-4 opacity-90" />}
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>

            {/* 7. Subtle Footer Note */}
            <div className="mt-8 pt-4 border-t border-slate-100 flex flex-col items-center text-center gap-2">
              <div className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500">
                <Sparkles className="w-3.5 h-3.5 text-[#009A5B] shrink-0" />
                <span>Instant RSA PIN issuance upon funding confirmation</span>
              </div>
              <div className="inline-flex items-center gap-1 text-[11px] text-slate-400">
                <Lock className="w-3 h-3 shrink-0" />
                <span>256-bit SSL Encrypted • NDPR Compliant</span>
              </div>
            </div>
          </div>
        </main>
      </div>

      {/* Confirmation Modal on Successful Validation */}
      {showSuccessModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs"
        >
          <div className="w-full max-w-[380px] bg-white rounded-3xl border border-slate-100 shadow-2xl p-6 text-center relative">
            <button
              type="button"
              onClick={handleCloseModal}
              aria-label="Close confirmation dialog"
              className="absolute top-4 right-4 w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-500 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="w-14 h-14 rounded-2xl bg-emerald-50 border border-emerald-200/80 text-[#009A5B] flex items-center justify-center mx-auto mb-4 shadow-xs">
              <Check className="w-7 h-7" strokeWidth={2.5} />
            </div>

            <h3 id="modal-title" className="text-xl font-bold text-slate-900 tracking-tight">
              Funding Verified!
            </h3>
            <p className="mt-1.5 text-sm text-slate-500 leading-relaxed">
              Your initial deposit of{' '}
              <span className="font-bold text-slate-900">
                ₦{numericAmount.toLocaleString('en-NG')}
              </span>{' '}
              meets the PENCOM mandate. Your RSA PIN is ready for issuance.
            </p>

            <div className="mt-5 p-3.5 rounded-2xl bg-slate-50 border border-slate-200/70 flex items-center justify-between text-xs">
              <span className="text-slate-500 font-medium">Activation Status</span>
              <span className="inline-flex items-center gap-1.5 font-semibold text-[#009A5B]">
                <span className="w-2 h-2 rounded-full bg-[#009A5B]" />
                PENCOM Cleared
              </span>
            </div>

            <button
              type="button"
              onClick={handleCloseModal}
              className="mt-6 w-full py-3.5 px-5 rounded-2xl bg-[#009A5B] hover:bg-[#00854E] text-white font-semibold text-sm shadow-md shadow-emerald-600/20 transition-all active:scale-[0.99]"
            >
              Proceed to Issue RSA PIN
            </button>
          </div>
        </div>
      )}
    </div>
  );
}