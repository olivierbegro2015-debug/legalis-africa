import BJ from "country-flag-icons/react/3x2/BJ";
import BF from "country-flag-icons/react/3x2/BF";
import CM from "country-flag-icons/react/3x2/CM";
import CF from "country-flag-icons/react/3x2/CF";
import KM from "country-flag-icons/react/3x2/KM";
import CG from "country-flag-icons/react/3x2/CG";
import CI from "country-flag-icons/react/3x2/CI";
import GA from "country-flag-icons/react/3x2/GA";
import GN from "country-flag-icons/react/3x2/GN";
import GW from "country-flag-icons/react/3x2/GW";
import GQ from "country-flag-icons/react/3x2/GQ";
import ML from "country-flag-icons/react/3x2/ML";
import NE from "country-flag-icons/react/3x2/NE";
import CD from "country-flag-icons/react/3x2/CD";
import SN from "country-flag-icons/react/3x2/SN";
import TD from "country-flag-icons/react/3x2/TD";
import TG from "country-flag-icons/react/3x2/TG";
import type { OhadaCountry } from "@/lib/ohada";

// Drawn flags rather than emoji: emoji flags show as two letters on Windows.
export const OHADA_FLAGS: Record<OhadaCountry["code"], typeof BJ> = {
  bj: BJ, bf: BF, cm: CM, cf: CF, km: KM, cg: CG, ci: CI, ga: GA, gn: GN, gw: GW, gq: GQ, ml: ML, ne: NE, cd: CD, sn: SN, td: TD, tg: TG,
};

/** Decorative flag: the country name is always written beside it. */
export function OhadaFlag({ code, className = "" }: { code: OhadaCountry["code"]; className?: string }) {
  const Flag = OHADA_FLAGS[code];
  return <Flag aria-hidden="true" className={`ohada-flag ${className}`} />;
}
