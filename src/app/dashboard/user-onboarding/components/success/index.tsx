/* eslint-disable react/no-unescaped-entities */
/* eslint-disable @typescript-eslint/no-unused-vars */
import BaseButton from "@/app/components/baseButton";
import { SignUpProps } from "@/app/includes/types";
import  HasPINComponent  from "./haspin";
import NONPINComponent from "./non-rsapin";
export const SuccessComponent = ({formData}:{formData:SignUpProps})=>{
    if(formData.rsaPin)
    {
      return <HasPINComponent 
      formData={formData}
      />
    }
     return <NONPINComponent 
     formData={formData}
     />
 
}