import {FREE_ACCESS_MODE} from "../../../shared/src/access-mode.js";
import FreeAccess from "@/components/prix/free-access";
/* plans page ka entry point. UI components folder se aati hai. */
import { PublicSite } from "../../components/prix/public-site";
export default function Page() {
  if(FREE_ACCESS_MODE)return <FreeAccess/>;
  return <PublicSite page="plans" />;
}
