import sankofa from "@/assets/clients/sankofa-one.jpg.asset.json";
import chanan from "@/assets/clients/chanan-optique.jpg.asset.json";
import shuttlers from "@/assets/clients/shuttlers.jpg.asset.json";
import mecatronix from "@/assets/clients/mecatronix.jpg.asset.json";
import smet from "@/assets/clients/smet.jpg.asset.json";
import sido from "@/assets/clients/sido.jpg.asset.json";

/**
 * Client companies the owner asked to show. `logo` is the official logo he supplied and `bg` the background that
 * logo was drawn on; without a logo the name is shown as text. Never add a company or a logo he has not given.
 */
export const TRUSTED_CLIENTS: readonly { name: string; logo?: string; bg?: string }[] = [
  { name: "SANKOFA ONE", logo: sankofa.url, bg: "#ffffff" },
  { name: "Chanan Optique", logo: chanan.url, bg: "#f7f7f7" },
  { name: "Shuttlers", logo: shuttlers.url, bg: "#000000" },
  { name: "MecaTroniX", logo: mecatronix.url, bg: "#ffffff" },
  { name: "SMET · Saint-Michel Executive Transport", logo: smet.url, bg: "#fdfdfd" },
  { name: "SIDO · Société Ivoirienne de Distribution Optique", logo: sido.url, bg: "#092435" },
  { name: "House and Business Company" },
  { name: "HR Talents Partners" },
];
