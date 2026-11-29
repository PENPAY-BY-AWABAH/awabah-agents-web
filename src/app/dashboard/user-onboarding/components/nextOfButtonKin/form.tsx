"use client";

import BaseModal from "@/app/components/baseModal";
import {  Users2Icon } from "lucide-react";
import { FormEvent, useEffect, useRef, useState } from "react";
import { BaseLoader } from "@/app/components/baseLoader";
import useHttpHook from "@/app/includes/useHttpHook";
import { CONSTANT } from "@/app/includes/constants";
import BaseButton from "@/app/components/baseButton";
import { ItemProps, NextOfKinProps, SignUpProps } from "@/app/includes/types";
import BaseSelect from "@/app/components/baseSelect";
import BaseInput from "@/app/components/baseInput";
interface NextOfKinFormProp {
formData:SignUpProps;
onSave:(data:SignUpProps)=>void;
onClose:()=>void;
}
const NextOfKinForm = ({formData,onClose,onSave}:NextOfKinFormProp) => {
    const [show,setShow] = useState<boolean>(false)
    const { handleNextOfKin, loading,ShowMessage } = useHttpHook();
    const [nextFormData, setNextFormData] = useState<SignUpProps>(formData)
    const handleSubmit = (e: FormEvent) => {
        e.preventDefault();
        handleNextOfKin({
        ...nextFormData, 
        minor:nextFormData.userIsMinor?1:0,
        trackingId:formData.nin
    }).then((res) => {
      if(res.status)
      {
        onSave({...formData,...nextFormData})
        localStorage.setItem(CONSTANT.LocalStore.nextOfKin,JSON.stringify(nextFormData))
        onClose()
      }
        })
    }
    const unisex = ["COUSIN","SPOUSE","GUARDIAN","FRIEND","RELATIVES"].find((a)=>String(a).toLowerCase().includes(String(nextFormData.nextOfKinRelationShip).toLowerCase()))

    useEffect(()=>{ 
        if(!unisex)
        {
        const isMale = ["BROTHER","BROTHER-IN-LAW","FATHER","FATHER-IN-LAW","GRANDFATHER","GRANDSON","HUSBAND","NEPHEW","SON","SON-IN-LAW","UNCLE","FIANCE"].find((a)=>String(a).toLowerCase().includes(String(nextFormData.nextOfKinRelationShip).toLowerCase()))
        setNextFormData({
            ...nextFormData,
            nextOfKinGender:isMale?"MALE":"FEMALE"
        })
        }else{
          setNextFormData({
            ...nextFormData,
            nextOfKinGender:""
        })  
        }
        
    },[nextFormData.nextOfKinRelationShip,unisex])
    useEffect(()=>{
        const nxt = localStorage.getItem(CONSTANT.LocalStore.nextOfKin);
        if(nxt)
        {
           setNextFormData(JSON.parse(nxt))  
        }
    },[])

  return (
    <BaseModal
      slideUp
      slideUpOnMobile
      onClose={()=>onClose()}
      bodyClass="h-[92vh] top-[10px] rounded-[16px] overflow-hidden flex flex-col"
      title={
        <div className="flex items-start justify-between w-full">
          <div className="flex items-start gap-2.5">
            <div className="w-8 h-8 rounded-full bg-emerald-100 text-[#00965E] flex items-center justify-center">
              <Users2Icon className="w-4 h-4" />
            </div>
            <div className="text-start flex-grow">
              <h2
                id="consent-modal-title"
                className="text-base font-bold text-slate-900"
              >
               Next of Kin Details
              </h2>
              <p className="text-[11px] text-slate-500">
               Provide your next of kin contact information
              </p>
            </div>
          </div>
        </div>
      }
      type="sm"
    >
    <div className="h-[80vh] overflow-scroll">
       <div >
            <div className="text-[#009668] text-[14px] text-left mt-4">Next of kin details</div>
                <form onSubmit={handleSubmit}>
                        <BaseInput
                            type="text"
                            name="firstName"
                            value={nextFormData.nextOfKinFirstName}
                            required
                            onValueChange={({ value }) => {
                                setNextFormData({
                                    ...nextFormData,
                                    nextOfKinFirstName: value
                                })
                            }}
                            max={40}
                            label="First Name"
                            placeholder="Enter First Name."
                        />
                        <BaseInput
                            type="text"
                            name="lastName"
                            value={nextFormData.nextOfKinLastName}
                            required
                            onValueChange={({ value }) => {
                                setNextFormData({
                                    ...nextFormData,
                                    nextOfKinLastName: value
                                })
                            }}
                            max={40}
                            label="Last Name"
                            placeholder="Enter last name."
                        />
                        <BaseInput
                            type="text"
                            name="email"
                            value={nextFormData.nextOfKinEmail}
                            required
                            onValueChange={({ value }) => {
                                setNextFormData({
                                    ...nextFormData,
                                    nextOfKinEmail: value
                                })
                            }}
                            max={140}
                            label="Email"
                            placeholder="Enter Email."
                        />

                        <BaseInput
                            type="text"
                            name="phoneNumber"
                            value={nextFormData.nextOfKinPhoneNumber}
                            required
                            onValueChange={({ value }) => {
                                setNextFormData({
                                    ...nextFormData,
                                    nextOfKinPhoneNumber: value
                                })
                            }}
                            max={11}
                            label="Phone Number"
                            placeholder="Enter phone number."
                        />
                        <div className="text-left">
                    <BaseSelect
                    name="bvn"
                    list={["AUNTY", "BROTHER", "BROTHER-IN-LAW", "COUSIN", "DAUGHTER", "DAUGHTER-IN-LAW", "FATHER", "FATHER-IN-LAW", "FIANCE", "FIANCEE", "GRANDFATHER", "GRANDDAUGHTER", "GRANDMOTHER", "GRANDSON", "HUSBAND", "MOTHER", "MOTHER-IN-LAW", "NEPHEW", "NIECE", "SISTER", "SISTER-IN-LAW", "SON", "SON-IN-LAW", "SPOUSE", "UNCLE", "WIFE", "Guardian", "FRIEND", "RELATIVES"].map((item, _index) => {
                        return { title: item, description: item };
                    }) as unknown as ItemProps[]}
                    required
                    custom
                    onValueChange={(value) => {
                        setNextFormData({
                            ...nextFormData,
                            nextOfKinRelationShip: value.title
                        });
                    } }
                    label="RelationShip"
                    placeholder="Enter relationShip."
                    className="mb-5 " 
                    left
                    value={nextFormData.nextOfKinRelationShip!}                
                      />
                    </div>
                        <BaseInput
                            type="text"
                            name="nin"
                            value={nextFormData.nextOfKinStreetName}
                            required
                            max={150}
                            onValueChange={({ value }) => {
                                setNextFormData({
                                    ...nextFormData,
                                    nextOfKinStreetName: value
                                })
                            }}
                            label="Street Name"
                            placeholder="Enter street Name."
                        />
                        {unisex &&<div className="text-left mb-3">
                         <BaseSelect
                            name="gender"
                            left
                            list={[
                                {title:"MALE", description:"Male"},
                                {title:"FEMALE", description:"Female"}
                            ] as unknown as ItemProps[]}
                            required
                            custom
                            value={nextFormData.nextOfKinGender!}
                            onValueChange={(value ) => {
                                setNextFormData({
                                    ...nextFormData,
                                    nextOfKinGender: value.title
                                })
                            }}
                            label="Gender"
                            placeholder="Enter gender."
                            className="mb-5"
                        />
                        </div> }
                        <div style={{zIndex:10}}>
                        <BaseButton
                            text="Next"
                            type="submit"
                        />
                        </div>
                </form>
    </div>
    {loading && <BaseLoader color="green" size="lg" modal  />}
    </div>
    </BaseModal>
  );
}
export default NextOfKinForm;