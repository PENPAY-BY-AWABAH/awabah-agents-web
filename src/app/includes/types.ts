/* eslint-disable @typescript-eslint/no-explicit-any */

import { ReactNode } from "react";

    export interface SlideItemProp {
        id?:string;
        graphics?:ReactNode | string;
        title?:string;
        description?:string;
    }
    export type FieldChangePayload = {
        [x: string]: any;
        field: string;
        value: string;
      };

    export interface LoginProps {
    email?:string;
    password?:string;
    newPassword?:string;
    confirmPassword?:string;
    otp?:string;
    }
    export interface ItemProps {
        name: string | undefined;
        value: string;
        title:string;
        icon?:string | ReactNode;
        description?:string;
        route?:string;
        selected?:boolean;
        code?:string;
    }
    export interface BankItemProps {
        id?:string;
        name?:string;
        code?:string;
        longCode?:string;
        country?:string;
        currency?:string;
    }
    export interface SavedAccountProps {
        id?:string;
        accountName?:string;
        accountNumber?:string;
        bankName?:string;
        bankCode?:string;
        createdAt?:string;
    }
export interface LGAProps {
  name?:string
  code?:string;
  id?: number;
  postCode?: number;
}
export interface StateLGAProp {
  Id: number;
  CountryID:number;
  StateName:string;
  Code:string;
  lgas:LGAProps[];
  Alias?:string;
}
export interface NextOfKinProps {
  nextOfKinEmail?: string;
  nextOfKinFirstName?: string;
  nextOfKinLastName?: string;
  nextOfKinRelationShip?: string;
  nextOfKinGender?: string;
  nextOfKinPhoneNumber?: string;
  email?: string;
  nextOfKinStreetName?: string;
  trackingId?:string;
}
export interface SignUpProps {
    referralCode?: string;
    email?: string;
    firstName?: string;
    avatarBase64?:string;
    lastName?: string;
    phoneNumber?: string;
    address?: string;
    nin?: string;
    bvn?: string;
    rsaPin?: string;
    trackingId?: string;
    tempPIN?: string;
    userIsMinor?:boolean;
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
    stateName?: string;
    lgaName?: string;
    dob?: string;
    gender?: string;
    firstCommissionAmount?: number;
    secondCommissionAmount?: number;
    stateCode?: string;
    lgaCode?: string;
    cloudFlarePhotoPath?:string;
    cloudFlareSignaturePath?:string;
    cloudFlareConsentFormPath?:string;
    consentFormBase64?:string | null;
    nextOfKinEmail?: string;
    nextOfKinFirstName?: string;
    nextOfKinLastName?: string;
    nextOfKinRelationShip?: string;
    nextOfKinGender?: string;
    nextOfKinPhoneNumber?: string;
    nextOfEmail?: string;
    nextOfKinStreetName?: string;
    photoFile?:File | null;
    signatureFile?:File | null;
    consentFormFile?:File | null;
    jobTypeCode?:string;
    jobTypeName?:string;
    signatureUrl?:string;
    documentUploadId?:string;
    setId?:string;
}