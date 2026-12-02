import React, { useState, type ChangeEvent } from 'react';
import { Info, AlertCircle } from 'lucide-react';
import { SignUpProps } from '@/app/includes/types';
import { isValidRsaPin } from '@/app/includes/functions';

interface GuardianFormProps {
  error?: string | null;
  formData:SignUpProps;
  onSave:(data:string)=>void;
  clear:()=>void;
}

export default function GuardianForm({ error,formData,clear,onSave }: GuardianFormProps) {
  const [showTooltip, setShowTooltip] = useState<boolean>(false);

  const handleChange = (
    e: ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) => {
    const { value } = e.target;
    onSave(value);
  };
const HandleRSAValidation = (rsaPin:string)=>{
    return rsaPin;
}

  return (<div
          className="bg-[#bbf7d0] rounded-[20px] p-3 transition-all duration-200"
        >
          <div className="text-[#047857] text-[14px] tracking-tight mb-2 flex ">
             <div className="flex items-center gap-2 mb-2.5 relative">
              <button
                type="button"
                aria-label="RSA PIN Information"
                onClick={() => setShowTooltip((prev) => !prev)}
                onMouseEnter={() => setShowTooltip(true)}
                onMouseLeave={() => setShowTooltip(false)}
                className="text-[#334155] hover:text-[#047857] focus:outline-none transition-colors rounded-full"
              >
                <Info className="w-[19px] h-[19px] stroke-[2]" />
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
            <span className='text-[14px] '>Parent / Guardian Details</span>
          </div>

          {/* Field 2: RSA PIN with Info Icon & Tooltip */}
          <div className="mb-3">
            <input
              id="rsaPin"
              name="rsaPin"
              type="text"
              value={formData.rsaPin}
              maxLength={15}
              onChange={handleChange}
              placeholder="Enter RSA PIN."
              className={`w-full bg-white text-slate-800 placeholder-slate-400 text-base sm:text-[17px] px-4 py-3.5 rounded-xl border transition-all duration-150 shadow-[0_1px_2px_rgba(0,0,0,0.04)] focus:outline-none focus:ring-2 ${
                error
                  ? 'border-red-500 focus:ring-red-400'
                  : 'border-slate-300/90 focus:border-[#047857] focus:ring-[#047857]/25'
              }`}
              onBlur={()=>{
                if(!isValidRsaPin(formData.rsaPin!))
                {
                  clear();
                }else{
                   HandleRSAValidation(formData.rsaPin!) 
                }
              }}
              required
            />
            {error && (
              <p className="mt-1.5 text-sm font-medium text-red-700 flex items-center gap-1.5">
                <AlertCircle className="w-4 h-4 shrink-0" />
                {error}
              </p>
            )}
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