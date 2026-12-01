import { SignUpProps } from "@/app/includes/types";
import { AlertCircle, CheckCircle2, Info, Loader2, RefreshCw, X } from "lucide-react";
import { useState } from "react";
interface NINVerificationInput {
ninStatus:"verified"|"verifying"|"failed"|"idle";
bvnStatus:"verified"|"verifying"|"failed"|"idle";
bvnError:"",
formData:SignUpProps;
}
export default function VerificationInputs({ninStatus,bvnStatus,formData,bvnError}:NINVerificationInput){
   const [showBvnTooltip,setShowBvnTooltip] = useState<boolean>(false);
   const handleResetBvn = ()=>{

   }
   const handleBvnChange = ()=>{

   }
   const triggerBvnVerification=()=>{
    
   }
    return  <div >
    {ninStatus === 'verified' && (
              <div className="animate-fadeIn">
                <div className="flex items-center justify-between mb-2">
                  <label
                    htmlFor="bvn-input"
                    className="flex items-center gap-1.5 text-[14px] font-semibold text-[#2D3748]"
                  >
                    <button
                      type="button"
                      onClick={() => setShowBvnTooltip((prev) => !prev)}
                      aria-label="BVN information"
                      className="text-slate-500 hover:text-slate-700 cursor-pointer"
                    >
                      <Info className="w-4 h-4 stroke-[1.8]" />
                    </button>
                    <span>
                      BVN (Bank Verification Number){' '}
                      <span className="text-red-500 font-bold">*</span>
                    </span>
                  </label>

                  {bvnStatus === 'verified' && (
                    <button
                      type="button"
                      onClick={handleResetBvn}
                      className="text-xs font-medium text-[#00965E] hover:underline flex items-center gap-1 cursor-pointer"
                    >
                      <RefreshCw className="w-3 h-3" />
                      Change BVN
                    </button>
                  )}
                </div>

                {showBvnTooltip && (
                  <div className="mb-2.5 p-2.5 bg-slate-100 border border-slate-200 rounded-lg text-xs text-slate-600 flex items-start justify-between gap-2">
                    <span>
                      Dial <strong>*565*0#</strong> on your bank-registered phone number to retrieve
                      your 11-digit BVN.
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowBvnTooltip(false)}
                      className="text-slate-400 hover:text-slate-600"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}

                <div className="relative flex items-center">
                  <input
                    id="bvn-input"
                    type="text"
                    inputMode="numeric"
                    maxLength={11}
                    disabled={bvnStatus === 'verified' || bvnStatus === 'verifying'}
                    value={formData.bvn}
                    onChange={handleBvnChange}
                    placeholder="Enter BVN."
                    className={`w-full h-12 px-4 pr-32 rounded-lg border text-[15px] transition-all outline-none ${
                      bvnStatus === 'verified'
                        ? 'bg-emerald-50/60 border-emerald-500 text-slate-800 font-medium'
                        : bvnStatus === 'failed'
                        ? 'border-red-500 bg-red-50/40 text-red-950 focus:ring-2 focus:ring-red-200'
                        : 'border-slate-300 bg-white placeholder:text-slate-400 focus:border-[#00965E] focus:ring-2 focus:ring-[#00965E]/15'
                    }`}
                  />

                  {/* Inline Action / Status Badge inside BVN field */}
                  <div className="absolute right-2 flex items-center">
                    {bvnStatus === 'idle' && (
                      <button
                        type="button"
                        onClick={() => triggerBvnVerification()}
                        disabled={(formData.bvn || "").length < 11}
                        className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-all ${
                          (formData.bvn || "").length === 11
                            ? 'bg-[#00965E] text-white hover:bg-[#007F4F] cursor-pointer shadow-xs'
                            : 'bg-slate-100 text-slate-400 cursor-not-allowed'
                        }`}
                      >
                        Verify
                      </button>
                    )}

                    {bvnStatus === 'verifying' && (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-amber-50 text-amber-700 text-xs font-medium">
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        Verifying
                      </span>
                    )}

                    {bvnStatus === 'verified' && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-emerald-100 text-emerald-800 text-xs font-semibold">
                        <CheckCircle2 className="w-3.5 h-3.5 text-[#00965E]" />
                        Verified
                      </span>
                    )}

                    {bvnStatus === 'failed' && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-red-100 text-red-700 text-xs font-semibold">
                        <AlertCircle className="w-3.5 h-3.5 text-red-600" />
                        Failed
                      </span>
                    )}
                  </div>
                </div>

                {/* BVN Failed Alert Card */}
                {bvnStatus === 'failed' && (
                  <div className="mt-3 p-3.5 rounded-xl bg-red-50 border border-red-200 space-y-2.5 animate-fadeIn">
                    <div className="flex items-start gap-2.5">
                      <div className="w-7 h-7 rounded-full bg-red-100 text-red-600 flex items-center justify-center shrink-0 mt-0.5">
                        <AlertCircle className="w-4 h-4" />
                      </div>
                      <div className="text-xs flex-1">
                        <p className="font-bold text-red-900">BVN Verification Failed</p>
                        <p className="text-red-700 mt-0.5 leading-relaxed">
                          {bvnError ||
                            'Unable to verify your BVN details. Ensure your BVN matches your NIN registration name and date of birth.'}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center justify-end gap-2 pt-1 border-t border-red-200/70">
                      <button
                        type="button"
                        onClick={() => {
                        //   setFormData((prev) => ({ ...prev, bvn: '' }));
                        //   setBvnStatus('idle');
                        //   setBvnError(null);
                        }}
                        className="px-3 py-1.5 rounded-lg text-xs font-medium text-red-700 hover:bg-red-100/80 transition-colors cursor-pointer"
                      >
                        Clear BVN
                      </button>
                      <button
                        type="button"
                        onClick={() => triggerBvnVerification()}
                        className="px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                        Retry BVN Check
                      </button>
                    </div>
                  </div>
                )}

                {/* BVN Helper counter & Simulate Failure Trigger */}
                {bvnStatus !== 'verified' && bvnStatus !== 'failed' && (
                  <div className="mt-1.5 flex items-center justify-between text-xs text-slate-400">
                    <button
                      type="button"
                      onClick={() => {
                        // const sampleFailBvn =
                        //   formData.bvn.length === 11 ? formData.bvn : '11111111111';
                        // setFormData((prev) => ({ ...prev, bvn: sampleFailBvn }));
                        // triggerBvnVerification(sampleFailBvn, true);
                      }}
                      className="text-red-500/80 hover:text-red-600 hover:underline cursor-pointer"
                    >
                      Simulate BVN Failed
                    </button>
                    <span className="font-mono">{formData.bvn!.length}/11</span>
                  </div>
                )}
              </div>
            )}
    </div>
}