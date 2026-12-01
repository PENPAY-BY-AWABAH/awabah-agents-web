import { SignUpProps } from "@/app/includes/types";
import NONPINComponent  from "./non-rsapin";
export const SuccessComponent = ({formData,onClose}:{formData:SignUpProps;onClose:()=>void;})=>{
     return <NONPINComponent 
     formData={formData}
     onClose={()=>{
      onClose()
     }}
     />
 
}