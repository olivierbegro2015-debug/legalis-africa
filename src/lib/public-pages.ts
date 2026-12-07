import { services } from "@/lib/catalog";
import { COMPANY } from "@/lib/legal";
import { OHADA_COUNTRIES } from "@/lib/ohada";

/** Pages search engines may index. Anything else (sign-in, private spaces, unknown addresses) is marked noindex. */
export const PUBLIC_PAGES = [
  "/",
  "/services",
  "/offres",
  "/expertises",
  "/a-propos",
  "/contact",
  "/diagnostic",
  "/ressources",
  "/aide",
  "/innovations",
  "/partenaires",
  "/sankofa-one",
  "/confidentialite",
  "/mentions-legales",
  "/cgu",
] as const;

/** Every indexable path: the public pages and one page per catalogue service. */
export const publicPaths = (): string[] => [
  ...PUBLIC_PAGES,
  ...services.map((s) => `/services/${s.slug}`),
  ...OHADA_COUNTRIES.map((c) => `/pays/${c.code}`),
];

const clean = (pathname: string) => (pathname.length > 1 ? pathname.replace(/\/$/, "") : pathname);

export const isIndexable = (pathname: string) => publicPaths().includes(clean(pathname));

/** Address of a public page on the firm's own domain, whatever host served the request. */
export const publicAddress = (pathname: string, lang: string) =>
  `${COMPANY.site}${clean(pathname)}${lang === "fr" ? "" : `?lang=${lang}`}`;
