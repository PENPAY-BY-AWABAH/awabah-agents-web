/* eslint-disable react-hooks/exhaustive-deps */
/* eslint-disable @next/next/no-img-element */
/* eslint-disable @typescript-eslint/no-explicit-any */
"use client"
import { useRouter, useSearchParams } from "next/navigation";
import { FormEvent, useEffect, useRef, useState } from "react";
import useHttpHook from "@/app/includes/useHttpHook";
import { CONSTANT, placeHolderAvatar, ROUTES } from "@/app/includes/constants";
import { BackIcon } from "@/app/assets/back-icon";
import BaseInput from "@/app/components/baseInput";
import BaseButton from "@/app/components/baseButton";
import { BaseHorizontalIndicator } from "@/app/components/baseHorizontalIndicator";
import { OtpSection } from "./components/otpSection";
import { NextOfKinPage } from "./components/nextOfKin";
import { SuccessComponent } from "./components/success";
import { PaymentComponent } from "./components/payment";
import { BaseLoader } from "@/app/components/baseLoader";
import BaseSelect from "@/app/components/baseSelect";
import { ItemProps, StateLGAProp } from "@/app/includes/types";
import { ImagePickerOption } from "./components/imagePickerOption";
import { CameraView } from "./components/cameraView";
import dayjs from "dayjs";
import { ConsentPage } from "./components/consent";
import BaseModal from "@/app/components/baseModal";
import useCommissionStore from "@/app/includes/store";
import { Base64Decode } from "@/app/includes/functions";
import { toast } from "react-toastify";
import AdultRegistration from "./components/adultRegistration";
import MinoRegistration from "./components/minoRegistration";
import { CheckSquare, ShieldCheck, Square, X } from "lucide-react";
import ConsentForm from "./components/consentForm/form";
type RegisterProps = "User Details" | "Verify Email" | "Next Of Kin" | "Success" | "Pay" | "Employment Details" | "Parent / Guardian Details" | "Bank Details" | "Consent Agreement";
export interface SignUpProps {
    referralCode?: string;
    email?: string;
    firstName?: string;
    lastName?: string;
    phoneNumber?: string;
    address?: string;
    nin?: string;
    bvn?: string;
    rsaPin?: string;
    trackingId?: string;
    tempPIN?: string;
    nextOfKinRegisteredNotFound?: boolean;
    registrationCompleted?: boolean;
    hasBVN?: boolean;
    pfaCode?: string;
    pfaName?: string;
    serviceNo?: string;
    serviceTitle?: string;
    photo?: string;
    signature?: string;
    country?: string;
    state?: string;
    lga?: string;
    dob?: string;
    gender?: string;
    firstCommissionAmount?: number;
    secondCommissionAmount?: number;
    stateCode?: string;
    lgaCode?: string;
}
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
    const [isConsentModalOpen,setIsConsentModalOpen] = useState<boolean>(false);
    const [accepted,setAccepted] = useState<boolean>(false);
    const fileUploadInputRef = useRef<HTMLInputElement>(null);
    const [listOfConsent, setListOfConsent] = useState<ItemProps[]>([]);
    const [index, setIndex] = useState<number>(0)
    const [uploading, setUploading] = useState<boolean>(false)
    const [showCamera, setShowCamera] = useState<boolean>(false);
    const [userIsAgent] = useState<boolean>(false);
    const [showOption, setShowOption] = useState<boolean>(false);
    const [userIsMinor, setUserMinor] = useState<boolean>(false);
    const [showState, setShowState] = useState<boolean>(false);
    const [showAddress, setShowAddress] = useState<boolean>(false);
    const [listOfLGA, setListOfLGA] = useState<string[]>([]);
    const [section, setSection] = useState<RegisterProps>("User Details")
    const navigate = useRouter();
    const { handleRegisterUser, ShowMessage, getUserByEmail, loading, GetListOfPFA, RequestForRSAPIN, GetListOfSectors, GetListOfStates } = useHttpHook();
    const [formData, setFormData] = useState<SignUpProps>({
        email: "",
        firstName: "",
        lastName: "",
        phoneNumber: "",
        address: "",
        nin: "",
        bvn: "",
        rsaPin: "",
        trackingId: "",
        tempPIN: "",
        nextOfKinRegisteredNotFound: true,
        registrationCompleted: false,
        pfaCode: "",
        pfaName: "",
        serviceTitle: "",
        serviceNo: "",
        country: "Nigeria",
        state: "",
        lga: "",
        lgaCode: "",
        stateCode: "",
        signature: "",
        gender: "",
        firstCommissionAmount: 100
    })

    const handleR2Upload = async (trackingId: string, base64String: string) => {
        setUploading(true);
        const base64Data = base64String.includes(",")
            ? base64String.split(",")[1]
            : base64String;

        const form = new FormData();
        form.append("trackingId", trackingId);
        form.append("base64", base64Data);

        const uploadRes = await fetch("/api/upload-consent", {
            method: "POST",
            body: form
        });
        const upload = await uploadRes.json();
        if (!upload?.status || !upload?.data?.key) {
            return "";
        }
        return upload.data.key;
    };

    const handleSubmit = (e?: FormEvent) => {
        if (e) {
            e.preventDefault();
        }
       
        const selectedState = listOfStates.find(state => state.StateName === formData.state);
        const selectedLga = (selectedState?.lgas as unknown as { name: string; Code: string }[] | undefined)
            ?.find(lga => lga.name === formData.lga);
        const data = {
            ...formData,
            stateCode: selectedState?.Code ?? "",
            lgaCode: selectedLga?.Code ?? "",
            userType: userIsMinor ? "MINOR" : "ADULT",
            referralCode,
        };

        if (userIsMinor) {
            data.dob = dayjs(data.dob).format("DD-MM-YYYY")
        }
        
        if (!data.stateCode || !data.lgaCode) {
            return setShowState(true);
        }
        if(data.userType === "MINOR")
        {
            if(formData?.state === "" || formData?.lga === "")
            {
            return setShowState(true)
            }
            if (formData?.address === "") {
                return setShowAddress(true)
            }
        }
        if (formData?.state === "") {
            return setShowState(true)
        }
        if (formData?.lga === "") {
            return setShowState(true)
        }
        if (formData?.address === "") {
            return setShowAddress(true)
        }
        if (!formData?.photo) {
            return toast.error("Photo is required.");
        }
        if (!formData?.signature) {
            return toast.error("signature is required.");
        }
        const trackingNin = formData.nin ?? "";
        setShowState(false);
        setShowAddress(false);
        setUploading(true);
        handleR2Upload(`photo-${trackingNin}`, formData.photo).then((photo) => {

            if (photo === "") {
                return toast.error("Photo is required.");
            }
            if (photo) {
                data.photo = `https://pub-29983edc20e94bc3b1a81705aa08f9d5.r2.dev/${photo}`;
            }

            handleR2Upload(`signature-${trackingNin}`, formData.signature!).then((signature) => {

                if (signature === "") {
                    return toast.error("signature is required.");
                }

                if (signature) {
                    data.signature = `https://pub-29983edc20e94bc3b1a81705aa08f9d5.r2.dev/${signature}`;
                }

                handleRegisterUser(data).then((res) => {
                    setUploading(false);
                    if (res.status) {
                        const data = {
                            ...formData,
                            ...res.data
                        }
                        setFormData(data);
                        if (res.data?.firstTransaction === true) {
                            const rsaPin = Base64Decode(res.data?.spin);
                            localStorage.setItem(CONSTANT.LocalStore.remit, JSON.stringify({
                                rsaPin,
                                pfaName: res.data?.pfaName,
                                providerId: res.data?.providerId,
                                phoneNumber: String(formData.phoneNumber).replace("undefined", "").replace("+234", "0"),
                                amount: 3000,
                                fullName: res.data?.firstName + " " + res.data?.lastName,
                                isValid: true,
                                firstTransaction: true
                            }))
                            return navigate.push(ROUTES.remit)
                        }
                        if (res.data?.rsaPin) {
                            return setSection("Success")
                        }
                        return setSection("Next Of Kin")
                    } else {
                        if (res.data?.lgaNotFound === true || res.data?.stateNotFound === true || res.data?.countryNotFound === true) {
                            setShowState(true);
                        } else if (res.data?.addressNotFound === true) {
                            setShowAddress(true);
                        }
                    }
                })
            })
        })
    }

    const [listOfStates, setListOfStates] = useState<StateLGAProp[]>([]);
    const searchParams = useSearchParams()
    const email = searchParams.get('email');
    const [referralCode, setReferralCode] = useState<string>("");
    const { userDetails } = useCommissionStore()
    useEffect(() => {
        if (section === "User Details") {
            setIndex(0)
        }
        if (section === "Next Of Kin") {
            setIndex(1)
        }
        if (section === "Consent Agreement") {
            setIndex(2)
        }
        if (section === "Pay") {
            // localStorage.setItem(CONSTANT.LocalStore.remit, JSON.stringify({...formData,firstTransaction: true,isValid: true,fullName: formData.firstName + " " + formData.lastName,providerId: formData.pfaCode}));
            // window.location.href = ROUTES.remit;
            setIndex(3)
        }
        if (section === "Success") {
            setIndex(4)
        }
    }, [section])

    useEffect(() => {
        if (email) {
            getUserByEmail(email).then((res) => {
                if (res.data?.nextOfKinRegisteredNotFound === true) {
                    setSection("Next Of Kin")
                }
                setFormData({
                    ...res.data,
                    phoneNumber: String(res.data?.phoneNumber).replace("+234", "0"),
                    trackingId: res.data?.trackingId
                })
            })
        }
    }, [email])

    useEffect(() => {
        const referrer = localStorage.getItem(CONSTANT.LocalStore.referrer);
        if (referrer) {
            setReferralCode(referrer);
            localStorage.removeItem(CONSTANT.LocalStore.referrer);
        }
    }, [userDetails])

    const handleRSAPIN = (e: FormEvent) => {
        e.preventDefault()
        if (formData.rsaPin !== "") {
            return ShowMessage({ status: false, message: String(formData.rsaPin).includes("AWA") ? "User already registered for RSA PIN" : "User already had RSA PIN", data: null, position: "center" })
        }

        RequestForRSAPIN({ email: formData.email!, bvn: formData.bvn }).then((res) => {
            if (res.data?.nextOfKinRegisteredNotFound === false) {
                return setSection("Next Of Kin")
            }
            if (res.status) {
                setFormData({
                    ...formData,
                    ...res.data
                })
                return setSection("Success")
            }
            ShowMessage({ ...res, message: String(res.message).replace("NIN and ", ""), position: "center" })
        })
    }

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

    const GetStates = () => {
        GetListOfStates().then((res) => {
            if (res.status) {
                setListOfStates(res.data);
                if (res.data.length !== 0) {
                    const state = res.data[0];
                    setListOfLGA(state.lgas.map((a: any) => {
                        return a.name
                    }))
                    setFormData({
                        ...formData,
                        state: state.StateName,
                        stateCode:state.StateCode,
                    })
                }
            }
        })
    }

   

    const handleFileChange = (e: any) => {
        const files = e.target.files;
        if (files && files.length > 0) {
            const selectedFile = files[0];
            console.log("Selected file:", selectedFile.name);
            //   uploadFile(selectedFile);
            if (selectedFile) {
                const reader = new FileReader();
                // This event fires when the file is successfully read
                reader.onload = async function (e: any) {
                    const base64String = e.target.result;
                    const compressedBase64 = await reduceImageSize(base64String, 0.7, 100, 100);
                    setFormData({
                        ...formData,
                        photo: compressedBase64
                    })

                };
                reader.readAsDataURL(selectedFile);
            }
        }
    };

    const handleSignatureChange = (e: any) => {
        const files = e.target.files;
        if (files && files.length > 0) {
            const selectedFile = files[0];
            if (selectedFile) {
                const reader = new FileReader();
                // This event fires when the file is successfully read
                reader.onload = async (e: any) => {
                    const base64String = e.target.result;
                    const compressedBase64 = await reduceImageSize(base64String, 0.7, 100, 100)
                    setFormData({
                        ...formData,
                        address: "",
                        state: "",
                        lga: "",
                        signature: compressedBase64
                    })
                };
                reader.readAsDataURL(selectedFile);
            }
        }
    };

    useEffect(() => {
        if (formData.email !== "" || formData.photo) {
            localStorage.setItem(CONSTANT.LocalStore.userFormFields, JSON.stringify(formData))
        } else {
            const formFields = localStorage.getItem(CONSTANT.LocalStore.userFormFields);
            if (formFields) {
                setFormData(JSON.parse(formFields));
            }
        }
    }, [formData])

    useEffect(() => {
        GetStates();
    }, [])

    return <div className="bg-white h-full lg:px-[100px] lg:py-[60px] overflow-none relative">
        {section !== "Success" && <div className="mb-6">
            <button
                onClick={() => {
                    if (section === "User Details") {
                        return navigate.back();
                    }
                    if (section === "Verify Email") {
                        return setSection("User Details");
                    }
                    if (section === "Next Of Kin") {
                        return setSection("User Details")
                    }

                    if (section === "Consent Agreement") {
                        return setSection("Next Of Kin")
                    }

                    if (section === "Pay") {
                        return setSection("Consent Agreement")
                    }

                    navigate.back();
                }}
                className="flex items-center gap-2 cursor-pointer">
                <span className="hidden lg:block" >
                    <BackIcon />
                </span>
                <span className="lg:hidden">
                    <BackIcon size={30} />
                </span>
                <div className="text-black text-[18px]">Back</div>
            </button>
        </div>}
        {section !== "Success" ? <div className="m-auto items-center text-center h-full overflow-x-scroll">
            <div className="m-auto items-center text-center  rounded-[30px] min-h-[400px] py-[16px] shadow lg:w-[500px] lg:p-[30px] pb-[180px] lg:pb-[60px]">
                <div className="text-black text-[24px] font-bold text-center mb-[20px] ">{section}</div>
                <div className="w-[200px]">
                    <BaseHorizontalIndicator
                        count={5}
                        selectedIndex={index}
                    />
                </div>
                {section === "User Details" && <div className="mt-[20px]">
                    {userIsAgent ? <form
                        className="mt-5"
                        onSubmit={handleRSAPIN}
                    >
                        <div className="text-[#909090] text-[12px] text-left">{String(formData.rsaPin).includes("AWA") ? "Agent already has a temporary PIN" : String(formData.rsaPin).includes("PEN") ? "Agent already has a RSA PIN" : "Request RSA PIN for this Agent."}</div>
                        <div className="text-[#009668] text-[14px] text-left mt-4">Details</div>
                        <BaseInput
                            type="text"
                            name="email"
                            value={formData.email}
                            required
                            onValueChange={({ value }) => {
                                setFormData({
                                    ...formData,
                                    address: "",
                                    state: "",
                                    lga: "",
                                    email: value
                                })
                            }}
                            max={140}
                            label="Email"
                            placeholder="Enter Email."
                            onBlur={() => {
                            // HandleCheckEmail(String(formData.email).trim())
                            }}
                        />
                        <div className="mt-5" >
                            <BaseButton
                                disabled={formData.rsaPin !== ""}
                                text="Request RSA PIN"
                                type="submit"
                            />
                        </div>
                    </form> : <div>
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
                       {!userIsMinor?<AdultRegistration
                        pfaList={pfaList} jobTypeList={listOfConsent} 
                        onShowConstenForm={(accepted)=>{
                            setAccepted(accepted!)
                            setIsConsentModalOpen(true)
                        }}
                        />:<MinoRegistration   pfaList={pfaList} jobTypeList={listOfConsent}/>}
                    </div>}
                </div>}
                {section === "Verify Email" && <div >
                    <OtpSection
                        email={formData.email!}
                        trackingId={formData.trackingId!}
                        onClose={() => {
                            if (formData.nextOfKinRegisteredNotFound === true) {
                                return setSection("Next Of Kin")
                            }
                            setSection("Next Of Kin")
                        }}
                        userIsMinor={userIsMinor}
                    />
                </div>}
                {section === "Next Of Kin" && <div >
                    <NextOfKinPage
                        onClose={() => {
                            setSection("Verify Email")
                        }}
                        onSuccess={(data) => {
                            setFormData({
                                ...formData,
                                ...data
                            })
                            setSection("Consent Agreement")
                        }}
                        trackingId={formData.trackingId!}
                        userIsMinor={userIsMinor}
                    />
                </div>}
                {section === "Pay" && <div >
                    <PaymentComponent
                        onSuccess={() => {
                            setSection("Success")
                        }}
                        userdata={formData}
                    />
                </div>}
                {section === "Consent Agreement" && <div >
                    <ConsentPage
                        onSuccess={({ rsaPin }) => {
                            setFormData({
                                ...formData,
                                rsaPin
                            })

                            if (!formData.rsaPin) {
                                return setSection("Success");
                            }
                            localStorage.setItem(CONSTANT.LocalStore.remit, JSON.stringify({
                                rsaPin: formData.rsaPin,
                                pfaName: formData.pfaName,
                                providerId: formData?.pfaCode,
                                phoneNumber: String(formData.phoneNumber).replace("undefined", "").replace("+234", "0"),
                                amount: 3000,
                                fullName: formData.firstName + " " + formData.lastName,
                                isValid: true,
                                firstTransaction: true
                            }))
                            navigate.push(ROUTES.remit);
                            //   setSection("Success");
                        }}
                        onClose={() => {

                        }}
                        trackingId={formData.trackingId!}
                        email={formData.email!}
                        userData={formData}
                    />
                </div>}
            </div>
            {showState && <BaseModal
                                    title="State and Local Goverment Area"
                                    onClose={() => setShowState(false)}
                                >
                                    <div >
                                        <div className="text-left mb-4" >
                                            <BaseSelect
                                                label="State"
                                                list={listOfStates.map((a: StateLGAProp) => {
                                                    return {
                                                        name: a.StateName,
                                                        title: a.StateName,
                                                        value: a.StateName,
                                                        code: a.Code,
                                                    }
                                                }) as ItemProps[]}
                                                placeholder="Select a state"
                                                name="state"
                                                required
                                                left
                                                onValueChange={({ value, code }) => {
                                                    setFormData({
                                                        ...formData,
                                                        state: value,
                                                        stateCode: code,
                                                        lga: ""
                                                    })
                                                    const foundItem = listOfStates.find((a) => a.StateName === value);
                                                    if (foundItem) {
                                                        setListOfLGA(foundItem.lgas.map((a: any) => {
                                                            return a.name
                                                        }))
                                                    }
                                                }}
                                                value={formData.state!}
                                                custom
                                            />
                                        </div>
                                        <div className="text-left mb-4" >
                                            <BaseSelect
                                                label="LGA"
                                                list={listOfLGA.map((a) => {
                                                    return {
                                                        title: a,
                                                        name: a,
                                                        value: a
                                                    }
                                                }) as ItemProps[]}
                                                placeholder="Select a LGA"
                                                name="lga"
                                                required
                                                left
                                                onValueChange={({ value }) => {
                                                    const findState = listOfStates.find((a: StateLGAProp) => a.StateName === formData.state);
                                                    if(findState)
                                                    {
                                                    const findLGA = findState.lgas.find((a:any) => a.name === value) as any;
                                                    setFormData({
                                                        ...formData,
                                                        lgaCode: findLGA?.Code,
                                                        lga: value
                                                    })
                                                }
                                                }}
                                                value={formData.lga!}
                                                className=""
                                                custom
                                            />
                                        </div>
                                        <BaseButton
                                            text="Continue"
                                            disabled={!formData.state || !formData.lga}
                                            onClick={() => {
                                                handleSubmit()
                                            }}
                                            type="button"
                                        />
                                    </div>
             </BaseModal>}
            {showAddress && <BaseModal
                                    title="Postal address"
                                    onClose={() => setShowAddress(false)}
                                >
                                    <div>
                                        <BaseInput
                                            type="text"
                                            name="address"
                                            value={formData.address}
                                            required
                                            onValueChange={({ value }) => {
                                                setFormData({
                                                    ...formData,
                                                    address: value
                                                })
                                            }}
                                            onBlur={() => {

                                            }}
                                            max={99}
                                            label="Address"
                                            placeholder="Enter address."
                                        />
                                        <BaseButton
                                            text="Continue"
                                            type="button"
                                            disabled={!formData.address}
                                            onClick={() => {
                                                handleSubmit()
                                            }}
                                        />
                                    </div>
                                </BaseModal>}
                {loading && <BaseLoader modal color="green" size="lg" />}

                        </div> : <SuccessComponent
            onPay={() => {
                localStorage.setItem(CONSTANT.LocalStore.remit, JSON.stringify({
                    rsaPin: formData.rsaPin,
                    pfaName: formData.pfaName,
                    providerId: formData?.pfaCode,
                    phoneNumber: String(formData.phoneNumber).replace("undefined", "").replace("+234", "0"),
                    amount: 3000,
                    fullName: formData.firstName + " " + formData.lastName,
                    isValid: false
                }))
                localStorage.removeItem(CONSTANT.LocalStore.userFormFields);
                localStorage.removeItem(CONSTANT.LocalStore.nextOfKin);
                navigate.push(ROUTES.remit)
            }}
            email={formData.email!}
            userIsAgent={userIsAgent}
            trackingId={formData.trackingId!}
            rsaPin={formData.rsaPin!}
            pfaName={formData?.pfaName}
            firstCommissionAmount={formData?.firstCommissionAmount}
        />}
        {showOption && <ImagePickerOption
            onSelect={(d: string) => {
                if (d === "gallery") {
                    triggerClick();
                } else {
                    setShowCamera(true)
                }
                setShowOption(false);
            }}
            onClose={() => {
                setShowOption(false);
            }}
        />}
        {isConsentModalOpen && <ConsentForm
        onClose={()=>setIsConsentModalOpen(false)}
        formData={formData}
        onAccepted={(path)=>{
            alert(path)
            setIsConsentModalOpen(false)
        }}
        />} 
        {uploading && <BaseLoader text="Proccessing..." modal size={"lg"} color={"green"} />}
    </div>
}
export default Page;
