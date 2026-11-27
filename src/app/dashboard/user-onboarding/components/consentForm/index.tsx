import { AlertCircle, CheckSquare, FileText, ShieldCheck, Square, X } from "lucide-react";
import { useState } from "react";
import { SignUpProps } from "../../page";
import BaseModal from "@/app/components/baseModal";
interface ConsentFormButtonProps {
    error:string | null;
    formData:SignUpProps | null;
    onOpenConsentForm:(accept:true)=>void;
    accepted?:boolean;
}
const ConsentFormButton = ({error,formData,onOpenConsentForm,accepted}:ConsentFormButtonProps)=>{
    return <div>
                  <button
                    type="button"
                    onClick={() => onOpenConsentForm(true)}
                    className={`w-full py-3 px-4 rounded-lg border flex items-center justify-between text-left transition-all cursor-pointer ${
                      accepted
                        ? 'border-emerald-300 bg-emerald-50/50 text-emerald-950'
                        : !error
                        ? 'border-red-400 bg-red-50/30 text-slate-800'
                        : 'border-slate-300 bg-slate-50/60 hover:bg-slate-100/70 text-slate-800'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <div
                        className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                          accepted
                            ? 'bg-emerald-100 text-[#00965E]'
                            : 'bg-white border border-slate-200 text-slate-600'
                        }`}
                      >
                        <FileText className="w-4 h-4" />
                      </div>
                      <div>
                        <p className="text-[13px] font-semibold">
                          Data & Identity Verification Consent Form{' '}
                          <span className="text-red-500 font-bold">*</span>
                        </p>
                        <p className="text-[11px] text-slate-500">
                          {accepted
                            ? 'Reviewed and accepted by applicant'
                            : 'Click to read and accept terms'}
                        </p>
                      </div>
                    </div>

                    <span
                      className={`text-xs font-semibold px-2.5 py-1 rounded-md shrink-0 ${
                        accepted
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-white border border-slate-200 text-[#00965E]'
                      }`}
                    >
                      {accepted ? 'Accepted' : 'Open Form'}
                    </span>
                  </button>

                  {error && (
                    <p className="mt-1 text-xs text-red-600 flex items-center gap-1">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                      {error}
                    </p>
                  )}

       
       </div>
}
export default ConsentFormButton;