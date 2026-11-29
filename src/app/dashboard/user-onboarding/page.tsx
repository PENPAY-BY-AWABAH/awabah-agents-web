/* eslint-disable react-hooks/exhaustive-deps */
/* eslint-disable @next/next/no-img-element */
/* eslint-disable @typescript-eslint/no-explicit-any */
"use client"
import { useRouter, useSearchParams } from "next/navigation";
import {useEffect, useRef, useState } from "react";
import useHttpHook from "@/app/includes/useHttpHook";
import { CONSTANT} from "@/app/includes/constants";
import { BackIcon } from "@/app/assets/back-icon";
import { ItemProps, StateLGAProp } from "@/app/includes/types";
import useCommissionStore from "@/app/includes/store";
import AdultRegistration from "./components/adultRegistration";
import MinoRegistration from "./components/minoRegistration";
type RegisterProps = "User Details" | "Verify Email" | "Next Of Kin" | "Success" | "Pay" | "Employment Details" | "Parent / Guardian Details" | "Bank Details" | "Consent Agreement";

export const reduceImageSize = (base64String: string, quality: number = 0.7, maxWidth: number = 1000, maxHeight: number = 1000): Promise<string> => {
    return new Promise((resolve) => {
        const img = new Image();
        img.src = base64String;
        img.onload = () => {
            const canvas = document.createElement('canvas');
            let width = img.width;
            let height = img.height;

            // Calculate new dimensions while maintaining aspect ratio
            if (width > height) {
                if (width > maxWidth) {
                    height = Math.round((height * maxWidth) / width);
                    width = maxWidth;
                }
            } else {
                if (height > maxHeight) {
                    width = Math.round((width * maxHeight) / height);
                    height = maxHeight;
                }
            }

            canvas.width = width;
            canvas.height = height;

            const ctx = canvas.getContext('2d');
            if (ctx) {
                ctx.drawImage(img, 0, 0, width, height);
            }

            const compressedBase64 = canvas.toDataURL('image/jpeg', quality);
            resolve(compressedBase64);
        };
    });
};
const Page = () => {
    const fileUploadInputRef = useRef<HTMLInputElement>(null);
    const [listOfConsent, setListOfConsent] = useState<ItemProps[]>([]);
    const [userIsMinor, setUserMinor] = useState<boolean>(false);
    const [section, setSection] = useState<RegisterProps>("User Details")
    const navigate = useRouter();
    const { GetListOfPFA, RequestForRSAPIN, GetListOfSectors, GetListOfStates } = useHttpHook();

    const searchParams = useSearchParams()
    const email = searchParams.get('email');
    const [referralCode, setReferralCode] = useState<string>("");
    const { userDetails } = useCommissionStore()

    useEffect(() => {
        const referrer = localStorage.getItem(CONSTANT.LocalStore.referrer);
        if (referrer) {
            setReferralCode(referrer);
            localStorage.removeItem(CONSTANT.LocalStore.referrer);
        }
    }, [userDetails])

    const [pfaList, setPfaList] = useState<ItemProps[]>([]);

    const ListOfSectors = () => {
        GetListOfSectors().then((res) => {
            if (res.status) {
                //set list of banks
                const data = res.data.map((a: any) => {
                    return {
                        title: a.Sector,
                        name: a.Sector,
                        value: a.EmployerCode
                    }
                })
                setListOfConsent(data);
            }
        })
    }
    const GetPFAList = () => {
        GetListOfPFA().then((res) => {
            if (res.status) {
                setPfaList(res.data.map((a: any) => {
                    return {
                        ...a,
                        value: a.code
                    }
                }));
            }
        })
    }
    useEffect(() => {
        ListOfSectors();
        GetPFAList();
    }, []);

    const triggerClick = () => {
        // Safely trigger the hidden input
        if (fileUploadInputRef.current) {
            fileUploadInputRef.current?.click();
        }
    };

   

    return <div className="bg-white h-full lg:px-[100px] lg:py-[60px] overflow-none relative">
        <div className="mb-6 m-auto max-w-[500px]">
            <button
                onClick={() => {
                    navigate.back();
                }}
                className="flex items-center gap-2 cursor-pointer mb-5">
                <span className="hidden lg:block" >
                    <BackIcon />
                </span>
                <span className="lg:hidden">
                    <BackIcon size={30} />
                </span>
                <div className="text-black text-[18px]">Back</div>
            </button>
            <div>
                <div className="text-[#909090] text-[12px] text-left">Please provide some information about the user, these information are used to protect users account and for compliance purpose.</div>
                <div className="text-[#009668] text-[14px] text-left mt-4">Personal Details</div>
                <div className="flex items-center mt-5 border-[2px] border-green-700 rounded-md">
                    <button
                        onClick={() => { setUserMinor(false) }}
                        className={`cursor-pointer text-[12px] ${userIsMinor ? "text-green-700" : "bg-green-700 text-white"}  text-center px-5 py-2 flex-grow`}>Adult</button>
                    <button
                        onClick={() => {
                            setUserMinor(true)
                        }}
                        className={`cursor-pointer text-[12px] ${userIsMinor ? "bg-green-700 text-white" : "text-green-700"} text-center px-5 py-2  flex-grow`}>Minor</button>
                </div>
                {!userIsMinor ? <AdultRegistration
                    pfaList={pfaList}
                    jobTypeList={listOfConsent}
                /> : <MinoRegistration
                    pfaList={pfaList}
                    jobTypeList={listOfConsent}
                />}
            </div>
        </div>
    </div>
}
export default Page;
