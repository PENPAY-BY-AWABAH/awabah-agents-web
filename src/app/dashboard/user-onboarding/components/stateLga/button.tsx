/* eslint-disable @typescript-eslint/no-explicit-any */
import { SignUpProps } from "@/app/includes/types";
import { AlertCircle, MapPin } from "lucide-react";

interface StateLGAProps {
handleOpenLocationModal:()=>void;
formData:SignUpProps;
formErrors:any;
}
const StateLGAButton = ({handleOpenLocationModal,formData,formErrors}:StateLGAProps)=>{
    return  <div>
                  <button
                    type="button"
                    onClick={()=>handleOpenLocationModal()}
                    className={`w-full py-3 px-4 rounded-lg border flex items-center justify-between text-left transition-all cursor-pointer ${
                      formData.stateCode && formData.lgaCode
                        ? 'border-emerald-300 bg-emerald-50/50 text-emerald-950'
                        : formErrors
                        ? 'border-red-400 bg-red-50/30 text-slate-800'
                        : 'border-slate-300 bg-slate-50/60 hover:bg-slate-100/70 text-slate-800'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div
                        className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                           formData.stateCode && formData.lgaCode
                            ? 'bg-emerald-100 text-[#00965E]'
                            : 'bg-white border border-slate-200 text-slate-600'
                        }`}
                      >
                        <MapPin className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-[13px] font-semibold">
                          State & LGA of Residence{' '}
                          <span className="text-red-500 font-bold">*</span>
                        </p>
                        <p className="text-[11px] text-slate-500 truncate">
                          { formData.stateCode && formData.lgaCode
                            ? `${formData.lgaName}, ${formData.stateName}`
                            : 'Click to pick your State and Local Government Area'}
                        </p>
                      </div>
                    </div>

                    <span
                      className={`text-xs font-semibold px-2.5 py-1 rounded-md shrink-0 ml-2 ${
                        formData.stateCode && formData.lgaCode
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-white border border-slate-200 text-[#00965E]'
                      }`}
                    >
                      {formData.stateCode && formData.lgaCode ? 'Change' : 'Pick State & LGA'}
                    </span>
                  </button>

                  {formErrors && (
                    <p className="mt-1 text-xs text-red-600 flex items-center gap-1">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                      {formErrors}
                    </p>
                  )}
                </div>
}
export default StateLGAButton;