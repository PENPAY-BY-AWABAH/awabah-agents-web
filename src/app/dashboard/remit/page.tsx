/* eslint-disable react-hooks/exhaustive-deps */
/* eslint-disable @typescript-eslint/no-explicit-any */
"use client"
import { BackIcon } from "@/app/assets/back-icon";
import { useRouter } from "next/navigation";
import { FormEvent, useEffect, useState } from "react";
import BaseInput from "@/app/components/baseInput";
import BaseSelect from "@/app/components/baseSelect";
import useHttpHook from "@/app/includes/useHttpHook";
import { ItemProps } from "@/app/includes/types";
import { ReturnAllFloatNumbers, ReturnAllNumbers } from "@/app/includes/functions";
import BaseButton from "@/app/components/baseButton";
import { PaymentVericationModal } from "./components/payment_verification_modal";
import { CONSTANT, ROUTES } from "@/app/includes/constants";
import { BaseLoader } from "@/app/components/baseLoader";
import { PaymentOptionsModal } from "./components/payment_option_modal";
import BaseModal from "@/app/components/baseModal";
import ConfirmPaymentAmountModal from "../components/confirmPaymentAmountModal";
import { Info } from "lucide-react";
import ReturningUserRemit from "./components/returnUser";
export interface PaymentProp {
    rsaPin?: string;
    pfaName?: string;
    amount?: string;
    providerId?: string;
    isValid?: boolean;
    fullName?: string;
    phoneNumber?: string;
    refNo?:string;
    blockFields?:boolean;
    firstTransaction?: boolean;
}
interface ListOfPfa {
    id: string;
    name: string;
    provderId: string;
    createdAt: string;
}
export interface PaymentResponseProp {
    status?: boolean;
    loading?: boolean;
    id?: string;
    memo?: string;
    amount?: string;
    email?: string;
    reference?: string;
    createdAt?: string;
    paymentUrl?: string;
    paymentRef?: string;
    phoneNumber?: string;
    fullName?:string;
    refNo?:string;
    rsaPin?:string;
    providerName?:string;
    firstTransaction?: boolean;
}
export interface ValidationProp {
    name?: string;
    pfaCode?: string;
    providerCode?: string;
    providerName?: string;
    rsaPin?: string;
}
const Page = () => {
    const [listOfPfa, setListOfPfa] = useState<ListOfPfa[]>([])
    const navigate = useRouter();
    const { getProviders, validateRSA,ShowMessage, remitMicroPension, verifyTransaction } = useHttpHook();
    const [loading, setLoading] = useState<boolean>(false);
    const [message, setMessage] = useState<string>("");
    const [showPaymentOption, setShowPaymentOption] = useState<boolean>(false);
    const [formData, setFormData] = useState<PaymentProp>(
        {
            rsaPin: "",
            pfaName: "",
            providerId: "",
            amount: "",
            fullName: "",
            isValid: false,
            firstTransaction:false
        }
    )
    const getListOfProvider = () => {
        getProviders().then((res) => {
            if (res.status) {
                setListOfPfa(res.data);
            }
        })
    }
    const [paymentDetails, setPaymentDetails] = useState<PaymentResponseProp | null>(null);
    const getUrlParams = (queryParams: URLSearchParams) => {
        // Get individual values
        const verifyPayment = queryParams.get('veriy_payment');
        const trxref = queryParams.get('trxref');
        const reference = queryParams.get('reference');
        return { verifyPayment, trxref, reference };
    };
    useEffect(() => {
        getListOfProvider();
    }, [])

    useEffect(() => {
    const queryParams = new URLSearchParams(window.location.search);
        const urlParams = getUrlParams(queryParams);
        if (urlParams.reference !== null) {
            setPaymentDetails({
                ...paymentDetails,
                status: false,
                loading: true
            })
        const reference = String(urlParams.reference).split("?").filter((a,i)=>i === 0).join("")
            verifyTransaction({ reference }).then((res) => {
                setPaymentDetails({
                    ...res.data,
                    status: res.status,
                    loading: false
                })
                if(res.status)
                {
                    localStorage.removeIteme(CONSTANT.LocalStore.remit);
                }else{
                    setMessage(res.message)
                }
            })

        }
    }, []);
const [_showPreview,_setShowPreview] = useState<boolean>(false);
const [listValidation,setListValidation] = useState<ValidationProp[]>([]);
    const handleSubmit = (e: FormEvent) => {
        e.preventDefault();
  if (!formData.isValid) {
            setLoading(true)
            localStorage.setItem(CONSTANT.LocalStore.remit,JSON.stringify(formData))
            validateRSA({
                rsaPin: formData.rsaPin,
                providerId:String(formData.rsaPin).includes("AWA")?"awabah":formData.providerId
            }).then((res) => {
                setLoading(false)
                if (res.status) {
                    if(res.data?.list?.length > 1)
                    {
                    return setListValidation(res.data?.list || []);
                    }
                     if(res.data?.rsaDetail?.name)
                    {
                        res.data.name = res.data?.rsaDetail?.name;
                    }
                     if(res.data?.name)
                    {
                        res.data.name = res.data?.name;
                    }
                    const  data = {
                        ...formData,
                        fullName:res.data?.name,
                        isValid: true,
                        ...res.data,
                        // A registered phone number was entered: continue with the RSA PIN found for it (BAH-400).
                        ...(res.data?.resolvedFromPhone && res.data?.rsaPin ? { rsaPin: String(res.data.rsaPin) } : {})
                    }
                    setFormData(data);
                }
            })
        } else {
            if(parseFloat(String(formData.amount)) < 3000)
            {
                // return ShowMessage({status:false,message:"Oops! the minimum amount is N3,000",data:null,position:"center"})
            }
            setConfirmPaymentOpen(true)
        }
    }
    const [confirmPaymentOpen,setConfirmPaymentOpen] = useState<boolean>(false);
    useEffect(()=>{
     const data = localStorage.getItem(CONSTANT.LocalStore.remit);
     if(data)
     {
        setFormData(JSON.parse(data))
     }
    },[]);
    
    const handlePayNow = (value:string)=>{
          if(String(formData.phoneNumber).length !== 11)
          {
            formData.phoneNumber = String(formData.phoneNumber).replace("+234","0")
          }
        if(String(formData.phoneNumber).length !== 11)
          {
           return ShowMessage({status:false,message:"Phone number must be 11 digits",data:null,position:"center"})
           }
        if(parseFloat(String(formData.amount)) < 3000)
          {
        //    return ShowMessage({status:false,message:"Minimum amount is N3,000",data:null,position:"center"})
           }
            setLoading(true)
            const webhook = String(window.location.href).split("?").filter((a,i)=>i == 0).join("");
            remitMicroPension({
                amount:formData.amount!,
                fullName:formData.fullName!,
                phoneNumber:formData.phoneNumber!,
                providerId:formData.providerId!,
                rsaPin:formData.rsaPin!,
                callback_url:webhook,
                paymentOption:value,
                ...formData
            }).then((res) => {
                if (res.status && res.data?.paymentUrl) {
                    setShowPaymentOption(false)
                    window.open(res.data.paymentUrl,"_self")
                }else{
                setLoading(false)
                }
            })
    }
    
    return <div className="h-[100vh] w-full">
         {formData.firstTransaction ?<ReturningUserRemit 
        onBack={()=>{
            navigate.back();
        }}
        onValidateSuccess={(amount)=>{
            setFormData({
                ...formData,
                amount:String(amount).replace(/[, ]/g,'')
            })
            setShowPaymentOption(true)
        }}
        />:<div className="bg-white h-screen lg:p-4">
        <div className="mb-6">
            <button
                onClick={() => {
                 navigate.push(ROUTES.dashboard);
                }}
                className="flex items-center gap-2 cursor-pointer">
                 <span className="hidden lg:block" >
                 <BackIcon  />
                 </span>
                 <span className="lg:hidden">
                 <BackIcon size={30}  />
                 </span>
                <div className="">Back</div>
            </button>
        </div>
        <form
            onSubmit={handleSubmit}
        >
            <div className="m-auto items-center text-center  rounded-[30px] min-h-[400px] shadow lg:w-[500px] p-[16px] lg:p-[30px] pb-[180px] lg:pb-[60px]">
                <div className="text-black text-[24px] text-center mb-5">{formData.isValid?formData.firstTransaction?"Fund Your PIN":"Review Details":"Fill in the details to pay"}</div>
           {formData.firstTransaction &&<div className="bg-amber-50/80 border border-amber-200/80 rounded-2xl p-4 mb-7 text-left flex items-start space-x-3.5">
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
            </div>}
                {!formData.firstTransaction && <BaseInput
                    required
                    disabled={formData?.blockFields}
                    label="RSA PIN or registered phone number"
                    placeholder="Enter RSA PIN or phone number"
                    type="text"
                    name={"rsaPIN"}
                    value={formData.rsaPin}
                    onValueChange={({ value }) => {
                        setFormData({
                            ...formData,
                            isValid: false,
                            rsaPin: String(value).toUpperCase().trim()
                        });
                    }}
                    max={15}
                    onBlur={()=>{
                        // An RSA PIN (15 characters) or the phone number the user registered with.
                        const isPhoneNumber = /^(0[789][0-9]{9}|\+?234[789][0-9]{9})$/.test(String(formData.rsaPin || ""));
                        if(formData.rsaPin?.length !== 15 && formData.rsaPin !== "" && !isPhoneNumber)
                        {
                            setFormData({
                            ...formData,
                            isValid: false,
                            rsaPin: ""
                        });
                        return ShowMessage({status:false,message:"Enter a 15-character RSA PIN or the phone number the user registered with",data:null,position:"center"})
          
                        }
                    }}
                />}
                {!formData.firstTransaction && !formData.isValid && <div className="text-left text-[12px] text-gray-500 mt-1 mb-2">
                    No RSA PIN? Enter the phone number the user registered with instead.
                </div>}
                {!formData.firstTransaction && <BaseInput
                    required
                    label="Phone number"
                    placeholder="Enter Phone number"
                    type="text"
                    max={11}
                    name={"phoneNumber"}
                    value={formData.phoneNumber}
                    onValueChange={({ value }) => {
                        setFormData({
                            ...formData,
                            isValid: false,
                            phoneNumber: ReturnAllNumbers(value).trim()
                        });
                    }}
                    onBlur={()=>{
                        if(formData.phoneNumber && formData.phoneNumber?.length !== 11)
                        {
                             setFormData({
                            ...formData,
                            isValid: false,
                            phoneNumber: ""
                        });
                        return ShowMessage({status:false,message:"Phone number must be 11 digits",data:null,position:"center"})
                        }
                    }}
                />}
                <BaseInput
                    required
                    label="Amount"
                    placeholder="Enter Amount"
                    type="text"
                    name="amount"
                    max={9}
                    value={formData.amount}
                    onValueChange={({ value }) => {
                        setFormData({
                            ...formData,
                            amount: ReturnAllFloatNumbers(value).trim()
                        });
                    }}
                    onBlur={()=>{
                        if(String(formData.amount).includes("."))
                        {
                        setFormData({
                            ...formData,
                            amount: parseFloat(String(formData.amount)).toFixed(2)
                        });
                        }
                        if(formData.amount && parseFloat(String(formData.amount)) < 3000)
                        {
                        //     ShowMessage({status:false,message:"Minimum amount is N3,000",data:null,position:"center"})
                        //     setFormData({
                        //     ...formData,
                        //     amount: ""
                        // });
                        }
                    }}
                />
                {!formData.firstTransaction && <div className="text-left">
                    <BaseSelect
                        custom
                        list={listOfPfa.map((a: any) => {
                            return {
                                title: a.name,
                                description: a.name,
                                value: a.provderId
                            }
                        }) as unknown as ItemProps[]}
                        name="pfaName"
                        required
                        disabled={formData.isValid}
                        onValueChange={(value) => {
                            setFormData({
                                ...formData,
                                isValid: false,
                                providerId: value.value,
                                pfaName: value.title
                            });
                        }}
                        value={formData.pfaName!}
                        placeholder="Select a provider"
                        label="Provider"
                    />
                </div>}
                {formData.isValid && <div className="mt-5">
                    <BaseInput
                        label="Full name"
                        placeholder="Full name"
                        type="text"
                        name="name"
                        disabled
                        value={formData.fullName}
                        onValueChange={({ value: _value }) => {

                        }}
                    /></div>}
                <div className="mt-5">
                    <BaseButton
                        text={formData?.isValid ? "Continue" : "Validate RSA PIN"}
                        type="submit"
                    />
                </div>
            </div>
        </form>
        </div>}
        {showPaymentOption &&<PaymentOptionsModal
        details={formData}
        onClose={()=>{
            setShowPaymentOption(false)
        }}
        onPayment={(value)=>handlePayNow(value)}
        />}
        {paymentDetails && <PaymentVericationModal
        onClose={()=>setPaymentDetails(null)}
        details={paymentDetails}
        message={message}
        />}
        {listValidation.length > 0 && <BaseModal
        title={"Validation Result"}
        onClose={()=>setListValidation([])}
        >
        <div className="text-left">
        <div className="font-normal">We found a different provider from the one you selected.
        Please select the correct provider and continue .</div>
        {listValidation.map((a:ValidationProp,index:number)=>{
        return <div
        onClick={()=>{
            setFormData({...formData,...a,isValid:true})
            setListValidation([])
               }}
        key={index} 
        className="my-3 border-[1px] cursor-pointer hover:border-green-900 transition-all duration-300 border-green-900 p-2 rounded-md " >
        <span className="font-normal text-green-900">{a.providerName}</span>
        </div>
        })}
        </div>
        </BaseModal>}
        <ConfirmPaymentAmountModal
          open={confirmPaymentOpen}
          onClose={() => setConfirmPaymentOpen(false)}
          amount={formData.amount!}
          charges={60}
          onReview={() => setConfirmPaymentOpen(false)}
          onConfirmPay={() => {
            setConfirmPaymentOpen(false)
            setShowPaymentOption(true)
          }}
        />
        {loading && <BaseLoader modal color="green" size="lg" />}
    </div>
}
export default Page;