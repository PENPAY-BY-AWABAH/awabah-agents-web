"use client"
/* eslint-disable  react-hooks/exhaustive-deps */
import React, { FormEvent, useCallback, useEffect, useMemo, useState } from 'react';
import { Info, ArrowRight, Lock, CreditCard, CheckCircle2, User, Building2, X, CheckCircle } from 'lucide-react';
import { SignUpProps } from '@/app/includes/types';
import { Base64Decode, ReturnComma } from '@/app/includes/functions';
import useHttpHook from '@/app/includes/useHttpHook';
import { BaseLoader } from '@/app/components/baseLoader';
import { PaymentOptionsModal } from '@/app/dashboard/remit/components/payment_option_modal';
import { CONSTANT } from '@/app/includes/constants';

const MIN_FUNDING_AMOUNT = 1000;
const MAX_PIN_RETRIES = 8;

function parseAmount(value: string | number): number {
  const cleaned = String(value ?? '').replace(/[, ]/g, '').trim();
  const parsed = Number(cleaned);
  return Number.isFinite(parsed) ? parsed : 0;
}

export default function NONPINComponent({
  formData,
  onClose,
}: {
  formData: SignUpProps;
  onClose: () => void;
}) {
  const { HandleGenerateRSAPIN, ShowMessage, remitMicroPension } = useHttpHook();

  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(false);
  const [amount, setAmount] = useState<string>('1000');
  const [data, setData] = useState<SignUpProps>(formData);
  const [error, setError] = useState<string>('');
  const [stage, setStage] = useState<'loading' | 'failed' | 'success'>('loading');
  const [isSubmitted, setIsSubmitted] = useState<boolean>(false);
  const [showPaymentOptions, setShowPaymentOptions] = useState<boolean>(false);

  useEffect(() => {
    setData(formData);
  }, [formData]);

  useEffect(() => {
    let isCancelled = false;
    let timeoutId: ReturnType<typeof setTimeout> | undefined;

    const attemptPinGeneration = (retryCount: number) => {
      if (isCancelled) return;
      setStage('loading');
      HandleGenerateRSAPIN({
        nin: formData.nin!,
        setId: formData.setId!,
        type: formData.userIsMinor ? 'minor' : 'adult',
      }).then((res) => {
          if (isCancelled) return;
          if(String(res.message).toUpperCase().includes("FAILED"))
          {
            setStage('failed'); 
            return;
          }
          if (!res?.status && String(res.message).toUpperCase().includes("PROCESSING")) {
            if(retryCount < MAX_PIN_RETRIES){
            timeoutId = setTimeout(() => {
              attemptPinGeneration(retryCount + 1);
            }, 2000);
            return;
          }else{
            setStage('failed'); 
          }
          }else{
             if(!res?.status && String(res.message).toUpperCase().includes("VALIDATION FAILED")){
              setStage('failed'); 
              ShowMessage({
              position: 'center',
              status: false,
              message: res.message,
              data: null,
            });
              return;
             }
          }
          
          if (res?.status && res?.data?.spin) {
            const decodedPin = Base64Decode(res.data.spin);
            setData((prev) => ({
              ...prev,
              ...formData,
              rsaPin: decodedPin,
              trackingId: res.data?.trackingId || '',
            }));
            setStage('success');
            localStorage.setItem(`${formData.nin}`,decodedPin);
            localStorage.removeItem(CONSTANT.LocalStore.nextOfKin);
            // call pfc
            handleCallPFC(res.data?.trackingId || '')
            // call pfa
            handleCallPFA(res.data?.trackingId || '')
          } else {
            setStage('failed');
            ShowMessage({
              position: 'center',
              status: false,
              message: res?.message || 'Unable to generate RSA PIN. Please try again.',
              data: null,
            });
            onClose();
          }
        }).catch(() => {
          if(stage === "success")
          {
            return ;
          }
          if (isCancelled) return;
          if (retryCount < MAX_PIN_RETRIES) {
            timeoutId = setTimeout(() => {
              attemptPinGeneration(retryCount + 1);
            }, 1000);
          } else {
            setStage('failed');
            ShowMessage({
              position: 'center',
              status: false,
              message: 'Network error while generating RSA PIN.',
              data: null,
            });
            onClose();
          }
        });
    };

    attemptPinGeneration(0);

    return () => {
      isCancelled = true;
      if (timeoutId) clearTimeout(timeoutId);
    };
  }, [formData]);

  const numericAmount = useMemo(() => parseAmount(amount), [amount]);
  const total = useMemo(() => numericAmount, [numericAmount]);
  const handleCallPFC = (trackingId:string)=>{ 
    fetch(`http://api.awabah.com/v1/admin-awabah-pushtopfc`,{
      method:"POST",
      body:JSON.stringify({
        trackingId: trackingId,
      }),
    })
  }
 // call pfa
  const handleCallPFA = (trackingId:string)=>{
      fetch(`http://api.awabah.com/v1/admin-awabah-pushtopfa`,{
      method:"POST",
      body:JSON.stringify({
        trackingId: trackingId
      }),
    })
  }

  const handleConfirmPayment = (e: FormEvent) => {
    e.preventDefault();
    if (numericAmount < MIN_FUNDING_AMOUNT) {
      setError(`Minimum initial funding amount is ₦${ReturnComma(String(MIN_FUNDING_AMOUNT))}.`);
      return;
    }
    setError('');
    setIsSubmitted(true);
  };

  const resetAndCloseModal = useCallback(() => {
    setIsModalOpen(false);
    setIsSubmitted(false);
    setShowPaymentOptions(false);
    setError('');
  }, []);

  const handlePayNow = useCallback((option: string, rawAmount: number) => {
      const phone = String(data.phoneNumber ?? formData.phoneNumber ?? '').trim();
      const pin = data.rsaPin ?? formData.rsaPin;
      const firstName = data.firstName ?? formData.firstName ?? '';
      const lastName = data.lastName ?? formData.lastName ?? '';
      const providerId = data.pfaCode ?? formData.pfaCode;
      const finalAmount = rawAmount > 0 ? rawAmount : numericAmount;

      if (phone.length !== 11) {
        ShowMessage({
          status: false,
          message: 'Phone number must be 11 digits',
          data: null,
          position: 'center',
        });
        return;
      }

      if (finalAmount < MIN_FUNDING_AMOUNT) {
        ShowMessage({
          status: false,
          message: `Minimum amount is ₦${ReturnComma(String(MIN_FUNDING_AMOUNT))}`,
          data: null,
          position: 'center',
        });
        return;
      }

      setLoading(true);
      const webhook = window.location.href.split('?')[0];

      remitMicroPension({
        phoneNumber: phone,
        callback_url: webhook,
        paymentOption: option,
        fullName: `${firstName} ${lastName}`.trim(),
        amount: String(amount).replace(/[, ]/g,''),
        providerId: providerId!,
        rsaPin: pin!,
      })
        .then((res) => {
          if (res?.status && res?.data?.paymentUrl) {
            setShowPaymentOptions(false);
            window.location.assign(res.data.paymentUrl);
          } else {
            setLoading(false);
            ShowMessage({
              status: false,
              message: res?.message || 'Unable to initiate payment.',
              data: null,
              position: 'center',
            });
          }
        })
        .catch(() => {
          setLoading(false);
          ShowMessage({
            status: false,
            message: 'Failed to connect to payment service.',
            data: null,
            position: 'center',
          });
        });
    },
    [data, formData, numericAmount, remitMicroPension, ShowMessage]
  );

  if (stage === 'loading' || loading) {
    return <BaseLoader modal text="" size="md" color="green" />;
  }

  const displayFirstName = data.firstName ?? formData.firstName ?? '';
  const displayLastName = data.lastName ?? formData.lastName ?? '';
  const displayPfaName = data.pfaName ?? formData.pfaName ?? '';

  return (
    <div className="fixed inset-0 z-10 min-h-screen bg-slate-50 text-slate-900 font-sans antialiased flex flex-col justify-between selection:bg-emerald-100 selection:text-emerald-900">
      <main className="flex-grow flex items-center justify-center p-4 sm:p-6">
        <div className="w-full max-w-md bg-white rounded-3xl shadow-xl shadow-slate-200/60 border border-slate-100 overflow-hidden transition-all duration-300">
          {/* Top Progress Bar */}
          <div className="bg-slate-50/80 px-6 py-4 border-b border-slate-100 flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Final Step
              </span>
            </div>
            <div className="flex space-x-1.5">
              <div className="h-1.5 w-6 rounded-full bg-emerald-600" />
              <div className="h-1.5 w-6 rounded-full bg-emerald-600" />
              <div className="h-1.5 w-6 rounded-full bg-emerald-600 animate-pulse" />
            </div>
          </div>

          {/* Card Content */}
          <div className="p-6 sm:p-8 text-center">
            <div className="relative mx-auto w-48 h-40 mb-6 flex items-center justify-center">
              <div className="absolute inset-0 bg-emerald-100/60 rounded-full blur-2xl transform scale-75" />
              <svg
                className="relative w-44 h-36 drop-shadow-sm"
                viewBox="0 0 220 180"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <rect x="28" y="24" width="164" height="110" rx="16" fill="#F8FAFC" stroke="#E2E8F0" strokeWidth="2" />
                <circle cx="52" cy="46" r="6" fill="#CBD5E1" />
                <circle cx="70" cy="46" r="6" fill="#CBD5E1" />
                <rect x="46" y="66" width="54" height="8" rx="4" fill="#E2E8F0" />
                <rect x="46" y="82" width="38" height="8" rx="4" fill="#E2E8F0" />

                <g transform="translate(65, 42)">
                  <rect x="0" y="0" width="115" height="74" rx="12" fill="url(#cardGrad)" />
                  <rect x="14" y="18" width="18" height="14" rx="3" fill="#FDE68A" fillOpacity="0.9" />
                  <circle cx="18" cy="52" r="3" fill="white" fillOpacity="0.9" />
                  <circle cx="28" cy="52" r="3" fill="white" fillOpacity="0.9" />
                  <circle cx="38" cy="52" r="3" fill="white" fillOpacity="0.9" />
                  <circle cx="48" cy="52" r="3" fill="white" fillOpacity="0.9" />
                  <rect x="60" y="49" width="36" height="6" rx="3" fill="white" fillOpacity="0.4" />
                  <path d="M75 0C95 25 85 55 115 74V0H75Z" fill="white" fillOpacity="0.08" />
                </g>

                <g transform="translate(145, 92)">
                  <circle cx="22" cy="22" r="22" fill="white" stroke="#D1FAE5" strokeWidth="3" />
                  <circle cx="22" cy="22" r="16" fill="#10B981" />
                  <path
                    d="M15.5 22.5L19.5 26.5L28.5 17.5"
                    stroke="white"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </g>

                <g transform="translate(32, 96)">
                  <circle cx="18" cy="18" r="18" fill="#FEF3C7" stroke="#F59E0B" strokeWidth="2" />
                  <text
                    x="18"
                    y="23"
                    textAnchor="middle"
                    fill="#D97706"
                    fontFamily="Inter, sans-serif"
                    fontWeight="700"
                    fontSize="14"
                  >
                    ₦
                  </text>
                </g>

                <defs>
                  <linearGradient id="cardGrad" x1="0" y1="0" x2="115" y2="74" gradientUnits="userSpaceOnUse">
                    <stop stopColor="#059669" />
                    <stop offset="1" stopColor="#064E3B" />
                  </linearGradient>
                </defs>
              </svg>
            </div>

            <div className="space-y-2 mb-6">
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
                Congratulations!
              </h1>
              <p className="text-slate-600 text-base sm:text-lg leading-relaxed max-w-xs mx-auto">
                You are one step away from receiving your{' '}
                <span className="font-semibold text-slate-800">RSA PIN</span>.
              </p>
            </div>

            <div className="bg-amber-50/80 border border-amber-200/80 rounded-2xl p-4 mb-7 text-left flex items-start space-x-3.5">
              <div className="flex-shrink-0 mt-0.5">
                <div className="w-6 h-6 rounded-full bg-amber-100 flex items-center justify-center text-amber-700">
                  <Info className="w-4 h-4" />
                </div>
              </div>
              <div className="text-xs sm:text-sm text-amber-900 leading-relaxed">
                <p className="font-semibold text-amber-950 mb-0.5">PENCOM Activation Requirement</p>
                <p className="text-amber-800/90">
                  PENCOM mandates that all generated RSA PINs must be funded with at least{' '}
                  <span className="font-bold text-amber-950">₦1,000</span> before the PIN is issued to the user.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                setIsSubmitted(false);
                setError('');
                setIsModalOpen(true);
              }}
              className="w-full group relative flex items-center justify-center py-3.5 px-6 rounded-2xl text-white font-semibold text-base bg-emerald-600 hover:bg-emerald-700 active:scale-[0.99] transition-all duration-200 shadow-lg shadow-emerald-600/25 focus:outline-none focus:ring-4 focus:ring-emerald-500/30 cursor-pointer"
            >
              <span>Continue to Payment</span>
              <ArrowRight className="w-5 h-5 ml-2 transform group-hover:translate-x-1 transition-transform" />
            </button>

            <div>
              <button
                type="button"
                onClick={onClose}
                className="mt-5 cursor-pointer mx-auto flex items-center justify-center space-x-2 text-[16px] text-green-600 hover:underline"
              >
                <span>Start a new registration</span>
              </button>
            </div>

            <div className="mt-5 flex items-center justify-center space-x-2 text-xs text-slate-400">
              <Lock className="w-3.5 h-3.5 text-emerald-600" />
              <span>Secured & Regulated Pension Contribution</span>
            </div>
          </div>
        </div>
      </main>

      {isModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4 transition-opacity"
          onClick={resetAndCloseModal}
        >
          <div
            className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-7 shadow-2xl border border-slate-100 text-left transform transition-all relative"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => {
                if (isSubmitted) {
                  setIsSubmitted(false);
                  return;
                }
                resetAndCloseModal();
              }}
              aria-label="Close modal"
              className="absolute top-5 right-5 w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 flex items-center justify-center transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            {!isSubmitted ? (
              <>
                <div className="flex items-center space-x-3 mb-5">
                  <div className="w-11 h-11 rounded-2xl bg-emerald-100 text-emerald-600 flex items-center justify-center flex-shrink-0">
                    <CreditCard className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-slate-900">Proceeding to Gateway</h3>
                    <p className="text-xs text-slate-500">Confirm your details to fund your RSA PIN</p>
                  </div>
                </div>

                <form onSubmit={handleConfirmPayment} className="space-y-4">
                  <div>
                    <span className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Full Name
                    </span>
                    <div className="relative">
                      <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <div className="w-full flex items-center h-[45px] pl-10 pr-9 py-2.5 gap-2 text-sm rounded-xl border border-slate-200 bg-slate-50/50">
                        <span>{displayFirstName}</span>
                        <span>{displayLastName}</span>
                      </div>
                      <CheckCircle className="w-4 h-4 text-green-600 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    </div>
                  </div>

                  <div>
                    <span className="block text-xs font-semibold text-slate-700 mb-1.5">
                      PFA Name
                    </span>
                    <div className="relative">
                      <Building2 className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <div className="w-full flex items-center h-[45px] pl-10 pr-9 py-2.5 text-sm rounded-xl border border-slate-200 bg-slate-50/50">
                        {displayPfaName}
                      </div>
                      <CheckCircle className="w-4 h-4 text-green-600 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label htmlFor="amount" className="block text-xs font-semibold text-slate-700">
                        Funding Amount (₦)
                      </label>
                      <span className="text-[11px] font-medium text-amber-700 bg-amber-50 px-2 py-0.5 rounded-md border border-amber-200/60">
                        Min: ₦{ReturnComma(String(MIN_FUNDING_AMOUNT))}
                      </span>
                    </div>
                    <div className="relative">
                      <span className="text-slate-500 font-semibold text-sm absolute left-3.5 top-1/2 -translate-y-1/2">
                        ₦
                      </span>
                      <input
                        id="amount"
                        type="text"
                        inputMode="numeric"
                        value={amount}
                        onChange={(e) => {
                          const digitsOnly = e.target.value.replace(/[^0-9]/g, '');
                          setAmount(digitsOnly ? ReturnComma(digitsOnly) : '');
                        }}
                        placeholder="1,000"
                        className="w-full pl-8 pr-3.5 py-2.5 text-sm font-semibold text-slate-900 rounded-xl border border-slate-200 bg-slate-50/50 focus:bg-white focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/15 outline-none transition-all"
                      />
                    </div>
                    {numericAmount > 0 && (
                      <p className="mt-1.5 text-[11px] text-slate-500 flex justify-between">
                        <span>Total with charges:</span>
                        <span className="font-semibold text-slate-700">
                          ₦{ReturnComma(String(total))}
                        </span>
                      </p>
                    )}
                  </div>

                  {error && (
                    <p className="text-xs font-medium text-rose-600 bg-rose-50 border border-rose-200/70 rounded-xl px-3 py-2">
                      {error}
                    </p>
                  )}

                  <div className="pt-2 flex flex-col sm:flex-row gap-2.5">
                    <button
                      type="button"
                      onClick={resetAndCloseModal}
                      className="w-full sm:w-1/3 py-2.5 px-4 rounded-xl border border-slate-200 text-slate-600 text-sm font-medium hover:bg-slate-50 transition-colors cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="w-full sm:w-2/3 py-2.5 px-4 rounded-xl bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700 shadow-md shadow-emerald-600/20 transition-all cursor-pointer"
                    >
                      Pay ₦{ReturnComma(String(numericAmount))}
                    </button>
                  </div>
                </form>
              </>
            ) : (
              <div className="text-center py-2">
                <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto mb-3">
                  <CheckCircle2 className="w-6 h-6" />
                </div>
                <h3 className="text-lg font-bold text-slate-900 mb-1">Redirecting to Payment...</h3>
                <p className="text-xs text-slate-500 mb-4">
                  Your RSA funding request has been prepared with the details below:
                </p>
                <div className="bg-slate-50 rounded-2xl p-3.5 text-left text-xs space-y-2 border border-slate-100 mb-5">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Full Name:</span>
                    <span className="font-semibold text-slate-800 flex gap-1.5 items-center">
                      <span>{displayFirstName}</span>
                      <span>{displayLastName}</span>
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">PFA Name:</span>
                    <span className="font-semibold text-slate-800">{displayPfaName}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Funding Amount:</span>
                    <span className="font-semibold text-slate-800">
                      ₦{ReturnComma(String(numericAmount))}
                    </span>
                  </div>
                  <div className="flex justify-between border-t border-slate-200/70 pt-2">
                    <span className="text-slate-500">Total Payable:</span>
                    <span className="font-bold text-emerald-700">
                      ₦{ReturnComma(String(total))}
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowPaymentOptions(true)}
                  className="w-full py-2.5 px-4 rounded-xl bg-slate-900 text-white text-sm font-medium hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  Go to Payment
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {showPaymentOptions && (
        <PaymentOptionsModal
          zIndex={50}
          onClose={() => setShowPaymentOptions(false)}
          details={{
            amount: String(total),
            firstTransaction: true,
          }}
          onPayment={(gateway: string) => {
            handlePayNow(gateway, total);
          }}
        />
      )}
    </div>
  );
}