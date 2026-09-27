import {FREE_ACCESS_MODE} from "../../../shared/src/access-mode.js";
import LegalCenter from "../../components/prix/legal-center";
export default function Page() { return <LegalCenter policyId={FREE_ACCESS_MODE ? undefined : "refunds"} />; }
