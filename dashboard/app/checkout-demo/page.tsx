import {FREE_ACCESS_MODE} from "../../../shared/src/access-mode.js";
import FreeAccess from "@/components/prix/free-access";
/* Public no-money checkout demo, also visible in owner member/guest preview. */
import CheckoutDemo from '@/components/prix/checkout-demo';
export default function Page() { if(FREE_ACCESS_MODE)return <FreeAccess/>; return <CheckoutDemo />; }
