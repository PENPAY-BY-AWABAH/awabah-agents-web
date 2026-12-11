/* eslint-disable @typescript-eslint/no-explicit-any */
import { useState } from "react";
import { toast } from "react-toastify";
import { CONSTANT, ErrorMap, ROUTES } from "./constants";
import { useRouter } from "next/navigation";
interface ApiResponse {
    status:boolean;
    message:string;
    data:any;
    statusCode?:number;
}
interface PayloadProps {
   requestType:"form-data"|"json"
   method:"POST"|"GET";
   body:UnknownKeyPair,
   path:"admin-sign-in"|"transactions"|"admin-sign-otp"|"admin-all-transactions" | string;
}

const ReturnError = (message:string)=>{
  if(message.includes("blocked"))
  {
    return ErrorMap["nin blocked"] || message;
  }
  if(message.includes("registered"))
  {
    return ErrorMap["nin already registered"] || message;
  }
  if(message.includes("down"))
  {
    return ErrorMap["prembly down"] || message;
  }
  if(message.includes("not") && message.includes("found"))
  {
    return ErrorMap["Record not found"] || message;
  }
  return ErrorMap[message] || message;
}
export interface UnknownKeyPair {
    [key: string]: any; 
  }
export const useApiRequest = ()=>{
  const navigate = useRouter()
    const [loading,setLoading] = useState<boolean>(false);
    const call = async(props:PayloadProps,showMessage?:boolean)=>{
    return new Promise<ApiResponse>(async (resolve)=>{
        const body = new FormData();
        const accessToken = await localStorage.getItem(CONSTANT.LocalStore.token)
        setLoading(true)
        Object.keys(props.body).forEach((a:string)=>{
          console.log("keys:",a);
            body.append(a,props.body[a])
        })
        const options:any = {
            method:props.method,
            headers:{
              "Content-type":props.requestType == "form-data"?"multipart/form-data":"application/json",
              "Authorization":`Bearer ${accessToken}`
            }
            }
        if(props.method !== "GET")
        {
          if(props.requestType == "form-data")
          {
            options.headers = {
              "Authorization":`Bearer ${accessToken}`
            }
          }
          options["body"] = props.requestType == "form-data"? body:JSON.stringify(props.body);
        }
        console.log(options)
        fetch(`${CONSTANT.BaseURL}${props.path}`,options).then((response)=>response.json()).then((response)=>{
            setLoading(false)
            response.message = ReturnError(response.message)
            console.log(response);
            if(response.message.includes("Failed"))
            {
              response.message = "Failed to fetch. Please check your internet connectivity.";
            }
            if(response.status)
            {
            if(response.data?.accessToken)
            {
            localStorage.setItem(CONSTANT.LocalStore.token,response.data.accessToken)
            }
            if(showMessage)
            {
            toast.success(response.message)
            }
            }
            
            if(String(response.message).toLowerCase().includes("invalid access") && props.path !== ROUTES.self_registered)
            {
              console.log("logout:"+props.path);
              localStorage.clear();
              navigate.replace(ROUTES.login)
            }
            resolve(response)
        }).catch((_error)=>{
            resolve({
                status:false,
                message:"Sorry, we hit a snag. Please check back later.",
                data:{}
            })
        })
    })
    }
    return {
    call,
    loading
    }
}

export const ValidateEmail = (value:string)=>{
    const valid = value.match(
        /^(([^<>()[\]\\.,;:\s@\\"]+(\.[^<>()[\]\\.,;:\s@\\"]+)*)|(\\".+\\"))@((\[[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\])|(([a-zA-Z\-0-9]+\.)+[a-zA-Z]{2,}))$/
      )
    return valid;
}
export function RemoveSpecialCharaters(d: string) {
  d = String(d).trim();
  return d.replace(/[-+,&\/\\#()$~%.;'":*?<>{}@]/g, '');
}
export function ReturnAddress(d: string) {
  d = String(d).trim();
  return d.replace(/[-+&\/\\#()$~%.;'":*?<>{}@]/g, '');
}
export function ReturnAllNumbers(d: string) {
  d = String(d).trim();
  return d.replace(/[-+,&\/\\#()$~%.;'":*?<>{}A-Z a-z]/g, '');
}
export function ReturnUsername(d: string) {
  d = String(d).trim();
  return d.replace(/[-+,&\/\\#()$~%.;'":*?<>{} 0-9]/g, '');
}
export function ReturnAccountUsername(d: string) {
  d = String(d).trim();
  return d.replace(/[-+,&\/\\#()$~%.;'":*?<>{} ]/g, '');
}
export function ReturnAllNumbersWithComma(d: string) {
  d = String(d).trim();
  return d.replace(/[-+&\/\\#()$~%.;'":*?<>{}A-Z a-z]/g, '');
}
export function ReturnMobile(d: string) {
  d = String(d).trim();
  d = String(d[0]) === '0' ? d.replace('0', '') : d;
  return d.replace(/[-+,&\/\\#()$~%.;'":*?<>{}A-Z a-z]/g, '');
}
export function ReturnAllLetter(d: string) {
  d = String(d).trim();
  return d.replace(/[-+,&\/\\#()$~%.;'":*?<>{} 0-9]/g, '');
}
export function ReturnComma(str: string) {
  if(String(str) === "0.00")
  {
    return str;
  }
  if (str === '' || str === ' ' || `${str[0]}` === "0") {
    return "";
  }
  if (str === '.') {
    return String(str).replace('.', '0');
  }
  
  str = String(str).replace(/[^0-9.]/g, '');
  const getDot = String(str).split('.');
  let firstPart = getDot[0];
  if (firstPart.length >= 4) {
    firstPart = firstPart.replace(/(\d)(?=(\d{3})+$)/g, '$1,');
  }
  if (getDot.length >= 2) {
    return firstPart + '.' + getDot[1];
  }
  if (String(firstPart) === '.00') {
    return '';
  }
  return firstPart;
}
  
export const ExportCSVFile = (list:any[],fileName:string = "excelfile")=>{
  const convertToCSV = (array:any[]) => {
    const header = Object.keys(array[0]).join(',') + '\n';
    const rows = array.map(obj => Object.values(obj).join(',')).join('\n');
    return header + rows;
  };

    const csv = convertToCSV(list);
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName+'.csv';
    a.click();
    URL.revokeObjectURL(url); // Clean up
}
export const ExportJSONFile = (list:any[],fileName:string = "excelfile")=>{
    const blob = new Blob([JSON.stringify(list)], { type: 'text/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName+'.json';
    a.click();
    URL.revokeObjectURL(url); // Clean up
}


 export const PFABankAccounts = ()=>{
  return [
    {
      name:"FIDELITY",accountNumber:"2008709035",bankName:"FIRSTBANK",bankCode:"011"
    },
    {
      name:"OAK",accountNumber:"2007909319",bankName:"FIRSTBANK",bankCode:"011"
    },
    {
      name:"NLPC",accountNumber:"2006895606",bankName:"FIRSTBANK",bankCode:"011"
    },
    {
      name:"PREMIUM",accountNumber:"2006857970",bankName:"FIRSTBANK",bankCode:"011"
    },
    {
      name:"VERITAS",accountNumber:"2008709028",bankName:"FIRSTBANK",bankCode:"011"
    },
    {
      name:"GLANVILLS",accountNumber:"2008709028",bankName:"FIRSTBANK",bankCode:"011"
    },
    {
      name:"ACCESS",accountNumber:"2042399582",bankName:"FIRSTBANK",bankCode:"011"
    },
    {
      name:"ARM",accountNumber:"2042399582",bankName:"FIRSTBANK",bankCode:"011"
    },
    {
      name:"CRUSADER",accountNumber:"2006915627",bankName:"FIRSTBANK",bankCode:"011"
    },
    {
      name:"TANGERINE",accountNumber:"2008709004",bankName:"FIRSTBANK",bankCode:"011"
    },
    {
      name:"NUPEMCO",accountNumber:"2033895974",bankName:"FIRSTBANK",bankCode:"011"
    },
    {
      name:"NIGERIAN",accountNumber:"2033895974",bankName:"FIRSTBANK",bankCode:"011"
    },
    {
      name:"NORRENBERGER",accountNumber:"2042561615",bankName:"FIRSTBANK",bankCode:"011"
    },
    {
      name:"NPF",accountNumber:"2024545437",bankName:"FIRSTBANK",bankCode:"011"
    },
    {
      name:"FCMB",accountNumber:"1005385514",bankName:"UBA",bankCode:"033"
    },
    {
      name:"LEADWAY",accountNumber:"1005906472",bankName:"UBA",bankCode:"033"
    },
    {
      name:"ALLIANCE",accountNumber:"1005385521",bankName:"UBA",bankCode:"033"
    },
    {
      name:"PAL ",accountNumber:"1005385521",bankName:"UBA",bankCode:"033"
    },
    {
      name:"CARDINALSTONE",accountNumber:"1010527796",bankName:"UBA",bankCode:"033"
    },
    {
      name:"CITIZENS",accountNumber:"1028014992",bankName:"UBA",bankCode:"033"
    },
    {
      name:"TRUSTFUND",accountNumber:"1010925059",bankName:"Zenith",bankCode:"057"
    },
    {
      name:"GT",accountNumber:"1224125427",bankName:"Zenith",bankCode:"057"
    },
    {
      name:"GTCO",accountNumber:"1224125427",bankName:"Zenith",bankCode:"057"
    },
    {
      name:"GUARANTY",accountNumber:"1224125427",bankName:"Zenith",bankCode:"057"
    },
    {
      name:"STANBIC",accountNumber:"1010885522",bankName:"Zenith",bankCode:"057"
    },
    {
      name:"IBTC",accountNumber:"1010885522",bankName:"Zenith",bankCode:"057"
    },
    {
      name:"PARTHIAN",accountNumber:"2047088759",bankName:"Zenith",bankCode:"057"
    }
  ]
 }
 
 export const SendWindowMessage = (name:string,data:any)=>{
 const CustomMessage = new CustomEvent(name, {
  detail:data
})
window.dispatchEvent(CustomMessage);
 }

 export const CopyToClipboard = (text:string)=>{
  navigator.clipboard.writeText(text).then(() => {
    toast.success("Copied to clipboard")
  }).catch((err) => {
    toast.error("Failed to copy text: " + err);
  });
}

export const MaskBalance = (balance:string, isVisible = false, options = {}) => {
  const {
    maskChar = "•",
    maskLength = 4,
    currencySymbol = "₦",
    decimalPlaces = 2
  } = options as {
    maskChar:string;
    maskLength:number;
    currencySymbol:string;
    decimalPlaces:number;
  };

  // If visible, format as a standard currency string
  if (isVisible) {
    const numericBalance = typeof balance === 'string' ? parseFloat(balance) : balance;
    if (isNaN(numericBalance)) return `${currencySymbol} 0.00`;
    return `${currencySymbol} ${numericBalance.toLocaleString(undefined, {
      minimumFractionDigits: decimalPlaces,
      maximumFractionDigits: decimalPlaces,
    })}`;
  }

  // If hidden, return the mask characters
  // Example output: "₦ ••••"
  return `${currencySymbol} ${maskChar.repeat(maskLength)}`;
};

export function ReturnAllFloatNumbers(d: string) {
  d = String(d).trim();
  return d.replace(/[-+,&\/\\#()$~%;'":*?<>{}A-Z a-z]/g, '');
}

export const Base64Decode = (str: string) => {
  try {
    const normalized = String(str)
      .replace(/-/g, "+")
      .replace(/_/g, "/");
    const padded = normalized.padEnd(Math.ceil(normalized.length / 4) * 4, "=");
    const decoded = atob(padded);

    try {
      return decodeURIComponent(
        decoded
          .split("")
          .map((char) => `%${char.charCodeAt(0).toString(16).padStart(2, "0")}`)
          .join("")
      );
    } catch {
      return decoded;
    }
  } catch {
    return "";
  }
}
export function isValidNigerianMobile(input:string) {
  if (typeof input !== "string") return false;
  const cleaned = input.replace(/[ ]/g,'').trim().replace(/[\s\-().]/g, "");
  const validPrefixes = [
    "703", "704", "706", "803", "806", "810", "813", "814", "816", "903", "906", "913", "916",
    "701", "708", "802", "808", "812", "901", "902", "904", "907", "911", "912",
    "705", "805", "807", "811", "815", "905", "915",
    "809", "817", "818", "908", "909",
    "702", "707", "709", "804"
  ];

  const prefixPattern = validPrefixes.join("|");
  const regex = new RegExp(`^(?:\\+?234|0)(${prefixPattern})\\d{7}$`);
  return regex.test(cleaned);
}

export const fileToBase64 = (file:File):Promise<string> => {
  return new Promise((resolve, reject) => {
    if (!file) {
      return reject("Please select a file.");
    }

    const reader = new FileReader();
    reader.readAsDataURL(file);

    reader.onload = () => resolve(reader.result as string);
    reader.onerror = (error) => reject(error);
  });
};

export function base64ToFile(
  base64String: string,
  fileName: string,
  mimeType?: string
): File {
  // Strip optional data URL prefix (e.g., "data:image/png;base64,")
  const base64Data: string = base64String.includes(",")
    ? base64String.split(",")[1]
    : base64String;

  // Infer MIME type from data URL if not explicitly provided
  const detectedMimeType: string =
    mimeType ??
    base64String.match(/^data:([^;]+);base64,/)?.[1] ??
    "application/octet-stream";

  // Decode Base64 to binary string
  const binaryString: string = atob(base64Data);
  const byteLength: number = binaryString.length;
  const byteArray = new Uint8Array(byteLength);

  for (let i = 0; i < byteLength; i++) {
    byteArray[i] = binaryString.charCodeAt(i);
  }

  return new File([byteArray], fileName, { type: detectedMimeType });
}




export function isValidRsaPin(pin:string) {
  if (typeof pin !== "string") {
    return false;
  }
  const normalized = pin.trim();
  const pattern = /^PEN\d{12}$/;
  return pattern.test(normalized);
}

export const htmlToPdfBlob = async (source:HTMLDivElement, options = {}) => {
  const opt:any = {
    margin: 1,
    image: { type: 'jpeg', quality: 0.98 },
    html2canvas: { scale: 2, useCORS: true },
    jsPDF: { unit: 'in', format: 'a4', orientation: 'portrait' },
    ...options,
  };

  // html2pdf.js is browser-only (references `self`, `window`, `document` at load).
  // Import it lazily so SSR/prerender never evaluates it.
  const html2pdfModule = (await import("html2pdf.js")).default;
  const html2pdf = typeof html2pdfModule === "function"
    ? html2pdfModule
    : (html2pdfModule as any).default;

  const blob = await html2pdf().set(opt).from(source).outputPdf('blob');
  return blob;
};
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