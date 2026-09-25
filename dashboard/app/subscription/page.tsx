import {FREE_ACCESS_MODE} from "../../../shared/src/access-mode.js";
import FreeAccess from "@/components/prix/free-access";
import Subscription from '@/components/prix/subscription';
export default function Page(){if(FREE_ACCESS_MODE)return <FreeAccess/>; return <Subscription/>;}
