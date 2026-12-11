'use client';
/* eslint-disable react-hooks/exhaustive-deps */
/* eslint-disable @next/next/no-img-element */
import React, { useState, useRef, ChangeEvent, FormEvent, useEffect } from 'react';
import {
  Camera,
  Info,
  Upload,
  CheckCircle2,
  Loader2,
  X,
  FileSignature,
  AlertCircle,
  UserCheck,
  RefreshCw,
} from 'lucide-react';
import useHttpHook from '@/app/includes/useHttpHook';
import BaseSelect from '@/app/components/baseSelect';
import { ItemProps,SignUpProps } from '@/app/includes/types';
import { CameraView } from '../cameraView';
import { base64ToFile, fileToBase64, isValidNigerianMobile } from '@/app/includes/functions';
import { BaseLoader } from '@/app/components/baseLoader';
import ConsentFormButton from '../consentForm';
import NextOfKinButton from '../nextOfButtonKin';
import NextOfKinForm from '../nextOfButtonKin/form';
import ConsentFormModal from '../consentForm/form';
import StateLGAButton from '../stateLga/button';
import StateModal from '../stateLga';
import { SuccessComponent } from '../success';
import GuardianForm from './components/gaurdian';
import { CONSTANT } from '@/app/includes/constants';
import { toPng } from 'html-to-image';
interface MinorRegistrationProps {
  pfaList: ItemProps[];
  jobTypeList: ItemProps[];
}

export default function MinorRegistration({
  pfaList,
  jobTypeList,
}: MinorRegistrationProps) {
  const { VerifyNIN, ShowMessage, UploadPenCASFiles,SubmitPENCASPPPForm } = useHttpHook();
    const [showConsentModal, setConsentModal] = useState<boolean>(false);
    const [ninStatus, setNinStatus] = useState<'idle' | 'verifying' | 'verified' | 'error'>('idle');
    const [ninError, setNinError] = useState<string | null>(null);
    const [loading, setLoading] = useState<boolean>(false);
    const [showNextOfKin, setShowNextOfKin] = useState<boolean>(false);
    const [showState, setShowState] = useState<boolean>(false);
    const initial = {
      nin: '',
      pfaName: '',
      bvn: '',
      pfaCode: '',
      phoneNumber: '',
      jobTypeCode: '',
      jobTypeName: '',
      avatarBase64: '',
      signatureFile: null,
      documentUploadId: '',
      trackingId: '',
      nextOfKinGender: '',
      nextOfKinEmail: '',
      nextOfKinFirstName: '',
      nextOfKinLastName: '',
      nextOfKinRelationShip: '',
      nextOfKinPhoneNumber: '',
      nextOfKinStreetName: '',
      consentFormBase64: '',
      signatureUrl:''
    };
    const [formData, setFormData] = useState<SignUpProps>(initial);
  
    const [showAvatarTooltip, setShowAvatarTooltip] = useState<boolean>(false);
    const [showNinTooltip, setShowNinTooltip] = useState<boolean>(false);
    const [formErrors, setFormErrors] = useState<Record<string, string>>({});
    const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
    const [showCamra, setShowCamera] = useState<boolean>(false);
    const [showSuccess, setShowSuccess] = useState<boolean>(false);
    const [ninVerifiedData, setNINVerifiedData] = useState<{fullName:string} | null>(null);
    const signatureInputRef = useRef<HTMLInputElement>(null);
    const handleNinChange = (e: ChangeEvent<HTMLInputElement>) => {
      const rawValue = String(e.target.value);
      setFormData({
        ...formData,
        nin: rawValue,
        trackingId: rawValue,
        bvn:""
      })
      setNINVerifiedData({
          fullName:""
        });
       
      if (ninStatus === 'error') {
        setNinStatus('idle');
        setNinError(null);
      }
  
      if (rawValue.length === 11 && ninStatus === 'idle') {
        triggerNinVerification(rawValue);
      }
    };
  
   
    const triggerNinVerification = (ninValue: string) => {
      if (ninValue.length !== 11) {
        setNinStatus('error');
        setNinError('Please enter a valid 11-digit National Identification Number.');
        return;
      }
  
      setNinStatus('verifying');
      setNinError(null);
  
      VerifyNIN(ninValue,true).then((res) => {
        if (!res?.status) {
          setNinStatus('error');
          setNinError(res.message);
          ShowMessage({
            position: "center",
            ...res
          })
          return;
        }
        setNINVerifiedData({
          ...res.data
        });
        setNinStatus('verified');
      })
        .catch(() => {
          setNinStatus('error');
          setNinError('Unable to verify NIN right now. Please try again.');
        });
    };
  
    const handleResetNin = () => {
      setNinStatus('idle');
      setNINVerifiedData(null);
      setNinError(null);
      setFormErrors((prev) => {
        const copy = { ...prev };
        return copy;
      });
  
      setFormData({
        ...initial,
        avatarBase64:formData.avatarBase64
      });
      setNINVerifiedData({
          fullName:""
        });
    };
  
  const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB
  
  const handleSignatureUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const input = e.target;
    const file = input.files?.[0];
    if (!file) return;
  
    const validTypes = ['image/png', 'image/jpeg', 'image/jpg'];
    if (!validTypes.includes(file.type)) {
      setFormErrors((prev) => ({
        ...prev,
        signature: 'Upload a PNG, JPG, or PDF signature file.',
      }));
      input.value = '';
      return;
    }
  
    if (file.size > MAX_FILE_SIZE) {
      setFormErrors((prev) => ({
        ...prev,
        signature: 'Signature file must be 5 MB or smaller.',
      }));
      input.value = '';
      return;
    }
  
    setLoading(true);
    let nextPreviewUrl: string | null = null;
  
    try {
      const base64String = await fileToBase64(file);
      const base64Data = base64String.includes(',')
        ? base64String.split(',')[1]
        : base64String;
  
      const trackingId = `signature-${formData.nin?.trim() || 'temp'}`;
      const body = new FormData();
      body.append('trackingId', trackingId);
      body.append('base64', base64Data);
  
      const uploadRes = await fetch('/api/upload-consent', {
        method: 'POST',
        body,
      });
  
      if (!uploadRes.ok) {
        throw new Error(`Upload request failed with status ${uploadRes.status}`);
      }
  
      const upload = await uploadRes.json();
      if (!upload?.status || !upload?.data?.key) {
        throw new Error('Invalid upload response');
      }
  
      if (file.type.startsWith('image/')) {
        nextPreviewUrl = URL.createObjectURL(file);
      }
  if (formData.signatureUrl?.startsWith('blob:')) {
          URL.revokeObjectURL(formData.signatureUrl);
        }
      setFormData({
          ...formData,
          signatureFile: file,
          signatureUrl: nextPreviewUrl!,
          cloudFlareSignaturePath: upload.data.key,
      });
  
      setFormErrors((prev) => {
        const { signature: _, ...rest } = prev;
        return rest;
      });
    } catch (error) {
      if (nextPreviewUrl) {
        URL.revokeObjectURL(nextPreviewUrl);
      }
      console.error('Signature upload error:', error);
      setFormErrors((prev) => ({
        ...prev,
        signature: 'Failed to upload signature. Please try again.',
      }));
    } finally {
      input.value = '';
      setLoading(false);
    }
  };
  
  const handlePhoneChange = (e: ChangeEvent<HTMLInputElement>) => {
      const cleaned = e.target.value.replace(/[^\d+]/g, '').slice(0, 11);
      setFormData((prev) => ({ ...prev, phoneNumber: cleaned }));
      if (formErrors.phoneNumber) {
        setFormErrors((prev) => {
          const copy = { ...prev };
          delete copy.phoneNumber;
          return copy;
        });
      }
    };
  
  const handleAddressChange = (e: ChangeEvent<HTMLTextAreaElement>) => {
      const cleaned = e.target.value
      setFormData((prev) => ({ ...prev, address: cleaned }));
      if (formErrors.address) {
        setFormErrors((prev) => {
          const copy = { ...prev };
          delete copy.address;
          return copy;
        });
      }
    };
  
    const validateForm = (): boolean => {
      const errors: Record<string, string> = {};
      if (!formData.avatarBase64) {
        errors.avatar = 'Please capture or upload your portrait photo.';
      }

      if (ninStatus !== 'verified') {
        errors.nin = 'Please verify your NIN before proceeding.';
      }

       if (!formData.rsaPin) {
        errors.nin = 'A valid guardian RSA PIN is required.';
      }
      
      if (!formData.pfaCode) {
        errors.pfa = 'Please select your Pension Fund Administrator.';
      }

      if (!formData.phoneNumber || formData.phoneNumber.length < 10) {
        errors.phoneNumber = 'Please enter a valid phone number (at least 10 digits).';
      }

      if (!formData.jobTypeName) {
        errors.jobType = 'Please select your job type.';
      }
      if (!formData.signatureFile ) {
        errors.signature = 'Please upload your signature.';
      }

      if (!formData.nextOfKinFirstName) {
        errors.nextOfkin = 'Please complete the next of kin form.';
      }

      if (!formData.consentFormBase64) {
        errors.consentForm = 'Please read and accept the consent form.';
      }
      if (!formData.stateCode) {
        errors.stateCode = 'Please select your state and lga.';
      }
      if (!formData.address) {
        errors.address = 'Please enter your address.';
      }
  
      setFormErrors(errors);
      return Object.keys(errors).length === 0;
    };
  const thisAvatar = useRef<HTMLImageElement>(null)
  const thisSignature = useRef<HTMLImageElement>(null)
    const handleSubmit = async(e: FormEvent) => {
      e.preventDefault();
      console.log(formData)
      // return;
      if (!validateForm()) return;
      setIsSubmitting(true);
      setLoading(true);
      if(formData.setId)
      {
        // return setShowSuccess(true);
      }
      UploadPenCASFiles({
       consentForm: formData.consentFormFile!,
       portrait: base64ToFile(formData.avatarBase64!,"portrait.png","image/png"),
       signature: formData.signatureFile!,
       nin: formData.nin!,
       phoneNumber: formData.phoneNumber!,
      }).then((res)=>{
        if(res.status)
        {
        setFormData({
          ...formData,
          documentUploadId:res.data?.documentUploadId
        })
        SubmitPENCASPPPForm({
          nin: formData.nin,
          phoneNumber: formData.phoneNumber,
          // emailAddress: formData.email || (`ppp-user-${formData.nin}@yopmail.com`),
          stateCode:formData.stateCode,
          lgaCode:formData.lgaCode,
          address:formData.address,
          pfaCode:formData.pfaCode,
          pfaName:formData.pfaName,
          employerCode:formData.jobTypeCode,
          documentUploadId:res.data?.documentUploadId,
          userType:"minor",
          rsaPin:formData.rsaPin
      }).then((res)=>{
        setLoading(false);
        setIsSubmitting(false)
        if(res.status)
        {
          setFormData({
          ...formData,
          ...res.data
        })
        setShowSuccess(true)
        }else{
          ShowMessage({position:"center",...res})
        }
      })
        }else{
          setLoading(false);
          setIsSubmitting(false)
        }
      })
    };
  
    useEffect(() => {
         const base64 = localStorage.getItem(CONSTANT.LocalStore.avatarBase64);
         if(base64)
         {
           setFormData({
             ...formData,
             avatarBase64:base64
           })
         }
     }, []);
     
      useEffect(() => {
         if(thisAvatar.current)
         {
         try {
           setLoading(true)
           toPng(thisAvatar.current, {
             cacheBust: true,
             pixelRatio: 2, 
             backgroundColor: "#ffffff",
           }).then(async(dataUrl)=>{
              setLoading(false)
             if(dataUrl)
             {
              const photoFile = base64ToFile(dataUrl,"portrait.png","image/png");
              console.log(photoFile);
              setFormData({
                 ...formData,
                 avatarBase64:dataUrl,
                 photoFile
               })
               const trackingId = `photo-${formData?.nin}`;
    const base64Data = dataUrl.includes(",")
      ? dataUrl.split(",")[1]
      : dataUrl;
    const body = new FormData();
    body.append("trackingId", trackingId);
    body.append("base64", base64Data);
    const uploadRes = await fetch("/api/upload-consent", {
      method: "POST",
      body,
    });

    if (uploadRes.ok) {
      const upload = await uploadRes.json();
      console.log(upload)
    }
             }
           })
         } catch (error) {
           console.error("Failed to export image:", error);
         }
         }
       }, [formData.avatarBase64,thisAvatar]);
     
         useEffect(() => {
         if(thisSignature.current)
         {
         try {
           setLoading(true)
           toPng(thisSignature.current, {
             cacheBust: true,
             pixelRatio: 2, 
             backgroundColor: "#ffffff",
           }).then(async(dataUrl)=>{
              setLoading(false)
             if(dataUrl)
             {
               console.log(dataUrl);
              const signatureFile = base64ToFile(dataUrl,"signature.png","image/png");
              setFormData({
                 ...formData,
                 signatureFile
               })
                   const trackingId = `photo-${formData?.nin}`;
                   const base64Data = dataUrl.includes(",")
                     ? dataUrl.split(",")[1]
                     : dataUrl;
                   const body = new FormData();
                   body.append("trackingId", trackingId);
                   body.append("base64", base64Data);
                   const uploadRes = await fetch("/api/upload-consent", {
                     method: "POST",
                     body,
                   });
               
                   if (uploadRes.ok) {
                     const upload = await uploadRes.json();
                     console.log(upload)
                   }
             }
           }).finally(()=>{
             setLoading(false)
           })
         } catch (error) {
           console.error("Failed to export image:", error);
         }
         }
       }, [formData?.signatureUrl,thisSignature]);

    return (
      <div className="py-5 pb-[150px] ">
        {loading && <BaseLoader modal size={'sm'} color={'green'} />}
        <div className="w-full max-w-md bg-white m-auto py-3 transition-all duration-300">
          <form 
          onSubmit={handleSubmit}
           noValidate>
            <div>
                           <div className="flex items-center justify-between mb-2">
                             <label
                               htmlFor="nin-input"
                               className="flex items-center gap-1.5 text-[14px] font-semibold text-[#2D3748]"
                             >
                               <button
                                 type="button"
                                 onClick={() => setShowNinTooltip((prev) => !prev)}
                                 aria-label="NIN information"
                                 className="text-slate-500 hover:text-slate-700 cursor-pointer"
                               >
                                 <Info className="w-4 h-4 stroke-[1.8]" />
                               </button>
                               <span>
                                 NIN (National Identification Number){' '}
                                 <span className="text-red-500 font-bold">*</span>
                               </span>
                             </label>
           
                             {ninStatus === 'verified' && (
                               <button
                                 type="button"
                                 onClick={handleResetNin}
                                 className="text-xs font-medium text-[#00965E] hover:underline flex items-center gap-1 cursor-pointer"
                               >
                                 <RefreshCw className="w-3 h-3" />
                                 Change NIN
                               </button>
                             )}
                           </div>
           
                           {showNinTooltip && (
                             <div className="mb-2.5 p-2.5 bg-slate-100 border border-slate-200 rounded-lg text-xs text-slate-600 flex items-start justify-between gap-2">
                               <span>
                                 Dial <strong>*346#</strong> on your registered phone number to retrieve your
                                 11-digit NIMC NIN.
                               </span>
                               <button
                                 type="button"
                                 onClick={() => setShowNinTooltip(false)}
                                 className="text-slate-400 hover:text-slate-600"
                               >
                                 <X className="w-3.5 h-3.5" />
                               </button>
                             </div>
                           )}
           
                           <div className="relative flex items-center">
                             <input
                               id="nin-input"
                               type="text"
                               inputMode="numeric"
                               maxLength={11}
                               disabled={ninStatus === 'verified' || ninStatus === 'verifying'}
                               value={formData.nin}
                               onChange={handleNinChange}
                               placeholder="Enter NIN."
                               className={`w-full h-12 px-4 pr-28 rounded-lg border text-[15px] transition-all outline-none ${ninStatus === 'verified'
                                   ? 'bg-emerald-50/60 border-emerald-500 text-slate-800 font-medium'
                                   : ninStatus === 'error'
                                     ? 'border-red-400 bg-red-50/30 focus:ring-2 focus:ring-red-200'
                                     : 'border-slate-300 bg-white placeholder:text-slate-400 focus:border-[#00965E] focus:ring-2 focus:ring-[#00965E]/15'
                                 }`}
                             />
           
                             <div className="absolute right-2 flex items-center">
                               {ninStatus === 'idle' && (
                                 <button
                                   type="button"
                                   onClick={() => triggerNinVerification(formData.nin!)}
                                   disabled={(formData.nin || "").length < 11}
                                   className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-all ${(formData.nin || "").length === 11
                                       ? 'bg-[#00965E] text-white hover:bg-[#007F4F] cursor-pointer shadow-xs'
                                       : 'bg-slate-100 text-slate-400 cursor-not-allowed'
                                     }`}
                                 >
                                   Verify
                                 </button>
                               )}
           
                               {ninStatus === 'verifying' && (
                                 <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-amber-50 text-amber-700 text-xs font-medium">
                                   <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                   Verifying
                                 </span>
                               )}
           
                               {ninStatus === 'verified' && (
                                 <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-emerald-100 text-emerald-800 text-xs font-semibold">
                                   <CheckCircle2 className="w-3.5 h-3.5 text-[#00965E]" />
                                   Verified
                                 </span>
                               )}
           
                               {ninStatus === 'error' && (
                                 <button
                                   type="button"
                                   onClick={() => triggerNinVerification(formData.nin!)}
                                   className="px-2.5 py-1 rounded-md bg-red-100 text-red-700 hover:bg-red-200 text-xs font-semibold cursor-pointer"
                                 >
                                   Retry
                                 </button>
                               )}
                             </div>
                           </div>
           
                           {ninStatus === 'error' && ninError ? (
                             <p className="mt-1.5 text-xs text-red-600 flex items-center gap-1">
                               <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                               {ninError}
                             </p>
                           ) : (
                             ninStatus !== 'verified' && (
                               <div className="mt-1.5 flex items-center justify-between text-xs text-slate-400">
                                 <span>Enter 11-digit NIN to unlock remaining fields</span>
                                 <span className="font-mono">{(formData.nin || "").length}/11</span>
                               </div>
                             )
                           )}
                           {formErrors.nin && ninStatus !== 'verified' && (
                             <p className="mt-1 text-xs text-red-600">{formErrors.nin}</p>
                           )}
                         </div>
           
                         {ninStatus === 'verified' && ninVerifiedData && (
                           <div className="px-2 py-1 mt-3 rounded-xl bg-emerald-50/90 border border-emerald-200 flex items-center gap-3">
                             <div className="w-8 h-8 rounded-full bg-emerald-100 text-[#00965E] flex items-center justify-center shrink-0">
                               <UserCheck className="w-4 h-4" />
                             </div>
                             <div className="text-xs space-y-0.5 flex-1">
                               <div className="flex items-center justify-between">
                                 <span className="font-bold text-emerald-950 uppercase tracking-wide">
                                   {ninVerifiedData.fullName}
                                 </span>
                                 <span className="text-[11px] font-medium text-emerald-700 bg-emerald-100/80 px-2 py-0.5 rounded-full">
                                   NIMC Match
                                 </span>
                               </div>
                             </div>
                           </div>
                         )} 
   <div className="flex flex-col items-center mb-7 m-auto">
              {ninStatus === 'verified' &&<div className="relative pt-5">
                <div
                  onClick={() => setShowCamera(true)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => e.key === 'Enter' && setShowCamera(true)}
                  aria-label="Upload profile photo"
                  className="w-32 h-32 rounded-[16px]  border-[3px] border-[#00A859] bg-[#DCE4E8] overflow-hidden flex items-end justify-center cursor-pointer group relative shadow-xs transition-transform duration-200 hover:scale-[1.02]"
                >
                  {formData?.signatureUrl &&<img
                  ref={thisSignature}
                  src={formData?.signatureUrl}
                  alt="Signature preview"
                  className='h-[80%] w-full bg-white object-cover absolute top-0 z-[0]'
                  />}
                  {formData.avatarBase64 ? (
                    <img
                      src={formData.avatarBase64}
                      alt="Applicant portrait"
                      className="w-full h-full object-cover absolute top-0 z-[1]"
                      ref={thisAvatar}
                    />
                  ) : (
                    <svg
                      viewBox="0 0 128 128"
                      className="w-full h-full text-[#8B9AA4]"
                      fill="currentColor"
                      aria-hidden="true"
                    >
                      <path d="M64 14c-15.5 0-27 11.2-27 27.5 0 2.5.4 5.2 1 7.6-1.8.8-2.8 3.2-2.2 6.4.6 3.1 2.4 5.2 4.3 5.5 2.4 6.8 6.8 12.1 12.3 15v7.5c0 3.2-2.1 6-5.2 7.1L24 98.8c-6.5 2.3-11 8.4-11 15.3V128h102v-13.9c0-6.9-4.5-13-11-15.3l-23.2-8.2c-3.1-1.1-5.2-3.9-5.2-7.1V76c5.5-2.9 9.9-8.2 12.3-15 1.9-.3 3.7-2.4 4.3-5.5.6-3.2-.4-5.6-2.2-6.4.6-2.4 1-5.1 1-7.6C91 25.2 79.5 14 64 14z" />
                    </svg>
                  )}
  
                  <div className="absolute inset-0 bg-black/25 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                    <span className="text-white text-xs font-medium bg-black/60 px-2.5 py-1 rounded-full">
                      Change Photo
                    </span>
                  </div>
                </div>
  
                <button
                  type="button"
                  onClick={() => setShowAvatarTooltip((prev) => !prev)}
                  onMouseEnter={() => setShowAvatarTooltip(true)}
                  onMouseLeave={() => setShowAvatarTooltip(false)}
                  aria-label="Photo upload guidelines"
                  className=" absolute -bottom-2.5 -right-2.5 z-10  -left-2 w-8 h-8 rounded-full bg-white text-slate-500 hover:text-slate-800 flex items-center justify-center shadow-xs border border-slate-200 transition-colors cursor-pointer"
                >
                  <Info className="w-5 h-5 stroke-[1.8]" />
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    setShowCamera(true)
                  }}
                  title={formData.avatarBase64 ? 'Change photo' : 'Upload or take photo'}
                  aria-label={formData.avatarBase64  ? 'Change photo' : 'Upload photo'}
                  className={`absolute -bottom-2.5 -right-2.5 z-10 flex items-center justify-center rounded-full bg-emerald-600 hover:bg-emerald-700 text-white border-2 border-white shadow-md shadow-emerald-600/25 hover:shadow-lg hover:scale-105 active:scale-95 transition-all cursor-pointer w-8 h-8`}
                >
                  <Camera className={'w-4 h-4'} />
                </button>
                {showAvatarTooltip && (
                  <div className="absolute left-1/2 -translate-x-1/2 top-full mt-3 w-64 bg-slate-900 text-white text-xs rounded-lg p-3 shadow-lg z-20 leading-relaxed">
                    Snap a clear passport photograph on a plain background. Face must be
                    fully visible without sunglasses or hats.
                  </div>
                )}
              </div>}
              {formErrors.avatar && (
                <p className="text-xs text-red-600 mt-2 flex items-center gap-1">
                  <AlertCircle className="w-3.5 h-3.5" />
                  {formErrors.avatar}
                </p>
              )}
            </div>
            {!formData.avatarBase64 && ninStatus === "verified" && <div className="mt-6 rounded-2xl bg-amber-50/70 border border-amber-200/75 p-4 transition-all">
              <div className="flex items-start gap-3">
                <div className="p-2 rounded-xl bg-amber-100/80 text-amber-700 shrink-0 mt-0.5">
                  <AlertCircle className="w-4 h-4" />
                </div>
  
                <div className="flex-1 min-w-0">
                  <h3 className="text-xs sm:text-sm font-semibold text-amber-950">
                    Photo Requirements
                  </h3>
                  <p className="text-xs text-amber-900/80 mt-0.5 leading-relaxed">
                    Snap a clear passport photograph that meets biometric standards:
                  </p>
  
                  {/* Scannable Pill Badges for the 3 Core Rules */}
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/90 border border-amber-200/80 text-[11px] font-medium text-amber-950 shadow-2xs">
                      <CheckCircle2 className="w-3 h-3 text-emerald-600 shrink-0" />
                      Plain background
                    </span>
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/90 border border-amber-200/80 text-[11px] font-medium text-amber-950 shadow-2xs">
                      <CheckCircle2 className="w-3 h-3 text-emerald-600 shrink-0" />
                      Face fully visible
                    </span>
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/90 border border-amber-200/80 text-[11px] font-medium text-amber-950 shadow-2xs">
                      <CheckCircle2 className="w-3 h-3 text-emerald-600 shrink-0" />
                      No sunglasses or hats
                    </span>
                  </div>
                </div>
              </div>
            </div>}
            {formData.avatarBase64 && (
              <div className="space-y-5 m-auto">
              {ninStatus === 'verified' &&<GuardianForm 
                    clear={()=>{
                      setFormData({...formData,
                        rsaPin:""})
                      setFormErrors((prev)=>{
                        delete prev.rsaPin;
                        return prev;
                      }) 
                    }}
                    formData={formData}
                    onSave={(pin)=>{
                      setFormData({...formData,rsaPin:pin})
                       setFormErrors((prev)=>{
                        delete prev.rsaPin;
                        return prev;
                      }) 
                    }}
                    error={formErrors.rsaPin}
                    />}
                {/* Progressively Disclosed Fields */}
                {ninStatus === 'verified' && formData.rsaPin && (
                  <div className="space-y-5 pt-1">
                    {/* PFA */}
                    <div>
                      <label
                        htmlFor="pfa-select"
                        className="block text-start text-[14px] font-semibold text-[#2D3748] mb-2"
                      >
                        Pension Fund Administrator (PFA){' '}
                        <span className="text-red-500 font-bold">*</span>
                      </label>
                      <div className="relative text-start">
                        <BaseSelect
                          list={pfaList}
                          custom
                          value={formData.pfaName || ''}
                          onValueChange={({ name, code }) => {
                            setFormData((prev) => ({
                              ...prev,
                              pfaCode: code,
                              pfaName: name,
                            }));
                            setFormErrors((prev) => {
                              const copy = { ...prev };
                              delete copy.pfa;
                              return copy;
                            });
                          }}
                          left
                          name="pfaList"
                          placeholder='Pension Fund Administrator (PFA)'
                        />
                      </div>
                      {formErrors.pfa && (
                        <p className="mt-1 text-xs text-red-600">{formErrors.pfa}</p>
                      )}
                    </div>
  
                    {/* Phone Number */}
                    <div>
                      <label
                        htmlFor="phone-input"
                        className="block text-start text-[14px] font-semibold text-[#2D3748] mb-2"
                      >
                        Phone Number <span className="text-red-500 font-bold">*</span>
                      </label>
                      <input
                        id="phone-input"
                        type="tel"
                        value={formData.phoneNumber}
                        onChange={handlePhoneChange}
                        maxLength={11}
                        placeholder="Enter phone number."
                        className={`w-full h-12 px-4 rounded-lg border text-[15px] outline-none transition-all ${formErrors.phoneNumber
                            ? 'border-red-400 focus:ring-2 focus:ring-red-200'
                            : 'border-slate-300 bg-white placeholder:text-slate-400 focus:border-[#00965E] focus:ring-2 focus:ring-[#00965E]/15'
                          }`}
                        onBlur={() => {
                          if (formData.phoneNumber && !isValidNigerianMobile(formData.phoneNumber)) {
                            setFormData((prev) => ({
                              ...prev,
                              phoneNumber: '',
                            }));
                            ShowMessage({
                              position: 'center',
                              status: false,
                              message: 'Invalid Phone number!',
                              data: null,
                            });
                          }
                        }}
                      />
                      {formErrors.phoneNumber && (
                        <p className="mt-1 text-xs text-red-600">{formErrors.phoneNumber}</p>
                      )}
                    </div>

                    {/* Phone Number */}
                    <div>
                      <label
                        htmlFor="phone-input"
                        className="block text-start text-[14px] font-semibold text-[#2D3748] mb-2"
                      >
                       Address <span className="text-red-500 font-bold">*</span>
                      </label>
                      <textarea
                        id="address-input"
                        value={formData.address}
                        maxLength={99}
                        rows={2}
                        onChange={(e)=>handleAddressChange(e)}
                        placeholder="Enter address."
                        className={`w-full px-4 py-2.5 rounded-lg border text-[15px] outline-none transition-all resize-none ${
                          formErrors.address
                            ? 'border-red-400 focus:ring-2 focus:ring-red-200'
                            : 'border-slate-300 bg-white placeholder:text-slate-400 focus:border-[#00965E] focus:ring-2 focus:ring-[#00965E]/15'
                        }`}
                      >
                        {formData.address}
                      </textarea>
                      {formErrors.address && (
                        <p className="mt-1 text-xs text-red-600">{formErrors.address}</p>
                      )}
                    </div>
                 
                    {/* Job Type */}
                    <div>
                      <label
                        htmlFor="job-type-select"
                        className="block text-[14px] text-start font-semibold text-[#2D3748] mb-2"
                      >
                        Select your Job type <span className="text-red-500 font-bold">*</span>
                      </label>
                      <div className="relative text-start">
                        <BaseSelect
                          list={jobTypeList}
                          placeholder="Select Your job type"
                          custom
                          value={formData.jobTypeName || ''}
                          onValueChange={({ name, code }) => {
                            setFormData((prev) => ({
                              ...prev,
                              jobTypeCode: code,
                              jobTypeName: name,
                            }));
                            setFormErrors((prev) => {
                              const copy = { ...prev };
                              delete copy.jobType;
                              return copy;
                            });
                          }}
                          left
                          name="jobTypeList"
                        />
                      </div>
                      {formErrors.jobType && (
                        <p className="mt-1 text-xs text-red-600">{formErrors.jobType}</p>
                      )}
                    </div>
                  <StateLGAButton 
                  formData={formData}
                  formErrors={formErrors.stateCode}
                  handleOpenLocationModal={()=>{
                    setShowState(true)
                  }}
                  />
                    {/* Upload Signature Button / Preview */}
                                     <div>
                                       <input
                                         ref={signatureInputRef}
                                         type="file"
                                         accept="image/png,image/jpeg,application/pdf"
                                         onChange={handleSignatureUpload}
                                         className="hidden"
                                       />
                   
                                       {!formData.signatureFile ? (
                                         <button
                                           type="button"
                                           onClick={() => signatureInputRef.current?.click()}
                                           className={`w-full h-12 px-4 rounded-lg border bg-white hover:bg-slate-50 active:bg-slate-100 flex items-center justify-center gap-2.5 text-[15px] font-medium text-slate-900 transition-colors cursor-pointer ${formErrors.signature ? 'border-red-400' : 'border-slate-300'
                                             }`}
                                         >
                                           <Upload className="w-5 h-5 stroke-[2]" />
                                           <span>Upload Signature</span>
                                         </button>
                                       ) : (
                                         <div className="w-full p-3 rounded-lg border border-emerald-300 bg-emerald-50/40 flex items-center justify-between gap-3">
                                           <div className="flex items-center gap-3 min-w-0">
                                             {formData.signatureUrl ? (
                                               <img
                                                 src={formData.signatureUrl}
                                                 alt="Signature preview"
                                                 className="h-9 object-cover w-16 object-contain bg-white rounded border border-slate-200 "
                                               />
                                             ) : (
                                               <div className="w-9 h-9 rounded bg-emerald-100 text-[#00965E] flex items-center justify-center shrink-0">
                                                 <FileSignature className="w-5 h-5" />
                                               </div>
                                             )}
                                             <div className="min-w-0">
                                               <p className="text-xs font-semibold text-slate-800 truncate">
                                                 {formData.signatureFile.name}
                                               </p>
                                               <p className="text-[11px] text-emerald-700">Signature attached</p>
                                             </div>
                                           </div>
                   
                                           <button
                                             type="button"
                                             onClick={() =>
                                               setFormData((prev) => ({
                                                 ...prev,
                                                 signatureFile: null,
                                                 signatureUrl: "",
                                               }))
                                             }
                                             aria-label="Remove signature"
                                             className="p-1.5 text-slate-400 hover:text-red-600 rounded-md transition-colors cursor-pointer"
                                           >
                                             <X className="w-4 h-4" />
                                           </button>
                                         </div>
                                       )}
                   
                                       {formErrors.signature && (
                                         <p className="mt-1 text-xs text-red-600">{formErrors.signature}</p>
                                       )}
                                     </div>
                    {formData.signatureUrl && <NextOfKinButton
                      formData={formData}
                      openModal={() => setShowNextOfKin(true)}
                      error={formErrors.nextOfkin}
                    />}
                    {formData?.signatureUrl && String(formData.phoneNumber).length >= 11 && <ConsentFormButton
                      error={formErrors.consentForm}
                      formData={formData}
                      onOpenForm={()=>{
                        setConsentModal(true)
                      }}
                    />}
                    {/* Submit */}
                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className="w-full h-12 rounded-lg bg-[#00965E] hover:bg-[#007F4F] disabled:opacity-60 text-white font-semibold text-sm transition-colors cursor-pointer"
                    >
                      {isSubmitting ? 'Submitting...' : 'Complete Registration'}
                    </button>
                  </div>
                )}
              </div>
            )}
          </form>
        </div>
        
       {showCamra && <CameraView
               onChange={(file, base64) => {
                 setFormData({
                   ...formData,
                   avatarBase64:base64,
                   photoFile:base64ToFile(base64,"portrait.png","image/png")
                 })
                 localStorage.setItem(CONSTANT.LocalStore.avatarBase64,base64)
                 setShowCamera(false)
               }}
               onClose={() => {
                 setShowCamera(false)
               }}
             />}
        {showNextOfKin && <NextOfKinForm
          onClose={() => setShowNextOfKin(false)}
          formData={formData}
          onSave={(data) => {
          setFormData({ ...formData, ...data })
          setFormErrors((prev)=>{
            delete prev.nextOfkin;
            return prev;
          })
          setShowNextOfKin(false)
        }}
        />}
          {showConsentModal && <ConsentFormModal 
             formData={formData}
             onClose={()=>{
               setConsentModal(false)
             }}
             onSave={(data,base64,file)=>{
               setFormData({ ...formData, 
                 consentFormBase64:data,
                 consentFormFile:file 
               })
               console.log(base64);
               setConsentModal(false)
             }}
             />}
        {showState && <StateModal 
       onClose={()=>{
          setShowState(false)
        }}
        save={(data)=>{
            setFormData({ ...formData,...data})
            setShowState(false);
        }}
        formData={formData}
        />}
        {showSuccess && <SuccessComponent 
        formData={formData}
        onClose={()=>setShowSuccess(false)}
        />} 
      </div>
    );
  }