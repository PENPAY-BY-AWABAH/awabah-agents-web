import React, { useState, type ChangeEvent } from 'react';
import { Info, AlertCircle, Loader2, CheckCircle2, RefreshCw } from 'lucide-react';
import { SignUpProps } from '@/app/includes/types';
import { isValidRsaPin } from '@/app/includes/functions';
import useHttpHook from '@/app/includes/useHttpHook';

interface GuardianFormProps {
  error?: string | null;
  formData:SignUpProps;
  onSave:(data:string)=>void;
  clear:()=>void;
}

export default function GuardianForm({ error, formData: _formData, clear, onSave }: GuardianFormProps) {
  const { VerifyRSAPIN, ShowMessage } = useHttpHook();
  const [rsaPin, setRSAPin] = useState<string>("");
  const [showTooltip, setShowTooltip] = useState<boolean>(false);
  const [rsaPinStatus, setRSAPINStatus] = useState<'idle' | 'verifying' | 'verified' | 'error'>('idle');

  const handleChange = (
    e: ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) => {
   const rawValue = String(e.target.value);
    setRSAPin(rawValue)
    HandleRSAValidation(rawValue);
  };

const HandleRSAValidation = (rsaPin:string)=>{
  if(isValidRsaPin(rsaPin)){
  setRSAPINStatus("verifying");
  VerifyRSAPIN(rsaPin).then((res)=>{
    if(res.status)
    {
    setRSAPINStatus("verified");
    onSave(res.data.rsaPin)
    return
    }
    if(!res.data?.exists)
    {
      ShowMessage({status:false,message:"Guardian details not found",position:"center",data:null})
    }
    setRSAPINStatus("error");
  })
}else{
   setRSAPINStatus("error");
}
}

  return (<div
          className="bg-[#bbf7d0] rounded-[20px] p-3 transition-all duration-200"
        >
          <div className="text-[#047857] flex items-center mb-2 gap-1  text-[14px] tracking-tight mb-2 flex ">
             <div className="relative">
              <button
                type="button"
                aria-label="RSA PIN Information"
                onClick={() => setShowTooltip((prev) => !prev)}
                onMouseEnter={() => setShowTooltip(true)}
                onMouseLeave={() => setShowTooltip(false)}
                className="text-[#334155] hover:text-[#047857] fl"
              >
                <Info className="w-[14px] h-[14px] " />
              </button>

              {showTooltip && (
                <div
                  role="tooltip"
                  className="absolute left-0 bottom-full mb-2 z-20 w-72 sm:w-80 p-3 bg-slate-800 text-white text-xs sm:text-sm rounded-xl shadow-lg leading-relaxed"
                >
                  Your <strong>Retirement Savings Account (RSA) PIN</strong> is a
                  unique 12-digit identifier prefixed with &ldquo;PEN&rdquo;
                  issued by your Pension Fund Administrator (PFA).
                  <div className="w-2.5 h-2.5 bg-slate-800 rotate-45 absolute -bottom-1 left-2" />
                </div>
              )}
            </div>
            <div className='flex-grow' >
            <span className='text-[14px] '>Parent / Guardian Details</span>
            </div>
            {isValidRsaPin(rsaPin) && <button
            type="button"
            onClick={()=>{
              setRSAPin("")
              setRSAPINStatus("error");
              if(clear)
              {
                clear();
              }
              }}
                className="text-xs font-medium text-[#00965E] hover:underline flex items-center gap-1 cursor-pointer"
              >
                <RefreshCw className="w-3 h-3" />
                  Change NIN
                 </button>}
          </div>

        <div className="relative flex items-center">
                  <input
                    id="nin-input"
                    type="text"
                    inputMode="numeric"
                    maxLength={15}
                    disabled={rsaPinStatus === 'verified' || rsaPinStatus === 'verifying'}
                    value={rsaPin}
                    onChange={handleChange}
                    placeholder="Enter RSA PIN."
                    className={`w-full h-12 px-4 bg-white pr-28 rounded-lg border text-[15px] transition-all outline-none ${rsaPinStatus === 'verified'
                        ? 'bg-emerald-50/60 border-emerald-500 text-slate-800 font-medium'
                        : rsaPinStatus === 'error'
                          ? 'border-red-400 bg-red-50/30 focus:ring-2 focus:ring-red-200'
                          : 'border-slate-300 bg-white placeholder:text-slate-400 focus:border-[#00965E] focus:ring-2 focus:ring-[#00965E]/15'
                      }`}
                      onBlur={()=>{
                        if(!isValidRsaPin(rsaPin))
                        {
                          ShowMessage({message:"Invalid RSA PIN",data:null,status:false,position:"center"});
                          setRSAPin("")
                        }
                      }}
                  />

                  <div className="absolute right-2 flex items-center">
                    {rsaPinStatus === 'idle' && (
                      <button
                        type="button"
                        onClick={() => HandleRSAValidation(rsaPin)}
                        disabled={(rsaPin || "").length < 15}
                        className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-all ${(rsaPin || "").length === 11
                            ? 'bg-[#00965E] text-white hover:bg-[#007F4F] cursor-pointer shadow-xs'
                            : 'bg-slate-100 text-slate-400 cursor-not-allowed'
                          }`}
                      >
                        Verify
                      </button>
                    )}

                    {rsaPinStatus === 'verifying' && (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-amber-50 text-amber-700 text-xs font-medium">
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        Verifying
                      </span>
                    )}

                    {rsaPinStatus === 'verified' && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-emerald-100 text-emerald-800 text-xs font-semibold">
                        <CheckCircle2 className="w-3.5 h-3.5 text-[#00965E]" />
                        Verified
                      </span>
                    )}

                    {rsaPinStatus === 'error' && (
                      <button
                        type="button"
                        onClick={() => HandleRSAValidation(rsaPin)}
                        className="px-2.5 py-1 rounded-md bg-red-100 text-red-700 hover:bg-red-200 text-xs font-semibold cursor-pointer"
                      >
                        Retry
                      </button>
                    )}
                  </div>
                </div>

          {/* Field 3: Select your Job type */}
            
          {error && (
            <div className="mb-4 flex items-center gap-2 text-[#065f46] bg-white/80 backdrop-blur-xs px-4 py-2.5 rounded-xl border border-[#047857]/20 text-sm font-medium">
              <AlertCircle className="w-4 h-4 shrink-0 text-red-600" />
              {error}
            </div>
          )}
    </div>);
}