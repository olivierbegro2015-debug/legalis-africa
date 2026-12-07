import { useT } from "@/lib/i18n-context";
import { Link } from "@tanstack/react-router";
import {
  ArrowRight,
  ArrowUpRight,
  ShieldCheck,
  Globe2,
  UserRoundCheck,
  FolderLock,
  Check,
  Scale,
  Coins,
  ChartNoAxesColumnIncreasing,
  BriefcaseBusiness,
  CalendarDays,
  FileText,
  UserRound,
  LockKeyhole,
  UsersRound,
  ClipboardCheck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { SiteShell } from "@/components/site-shell";
import { EcosystemList } from "@/components/ecosystem-list";
import { TRUSTED_CLIENTS } from "@/lib/trusted-clients";
import { inCountry, type OhadaCountry } from "@/lib/ohada";
import { OhadaFlag } from "@/components/ohada-flag";
import photo from "@/assets/droit-technologie-afrique.jpg.asset.json";

const expertises = [
  {
    title: "Juridique",
    icon: Scale,
    slug: "consultation-juridique",
    text: "Droit des affaires, contrats et gouvernance : sécurisez les décisions et les engagements de votre entreprise.",
  },
  {
    title: "Fiscalité",
    icon: Coins,
    slug: "diagnostic-fiscal",
    text: "Diagnostic fiscal, revue de vos obligations et accompagnement pour préparer vos prochaines échéances.",
  },
  {
    title: "Comptabilité",
    icon: ChartNoAxesColumnIncreasing,
    slug: "externalisation-comptable",
    text: "Préparation comptable SYSCOHADA, suivi des justificatifs et tableaux de bord selon votre lettre de mission.",
  },
  {
    title: "RH & Social",
    icon: UsersRound,
    slug: "conseil-social-rh",
    text: "Contrats de travail, obligations sociales et questions RH : un cadre clair pour vos équipes.",
  },
  {
    title: "Conformité",
    icon: ClipboardCheck,
    slug: "diagnostic-conformite",
    text: "Un bilan de vos obligations juridiques, fiscales, comptables et sociales, avec un plan d’action.",
  },
  {
    title: "Conseil & gouvernance",
    icon: BriefcaseBusiness,
    slug: "gouvernance-ohada",
    text: "Gouvernance, secrétariat juridique et opérations corporate : accompagnez la croissance de votre entreprise.",
  },
];

export function Home({ country }: { country?: OhadaCountry }) {
  const t = useT();
  // The Côte d’Ivoire page is the firm's home market: only the other countries get the remote-support notice.
  const abroad = country && country.code !== "ci" ? country : undefined;
  // The owner asked for less text on country pages: they keep headings, links and logos, and drop the explanatory paragraphs.
  const brief = Boolean(country);
  return (
    <SiteShell>
      <section className="hero cabinet-hero">
        <img
          className="hero-photo"
          src={photo.url}
          alt={t("Une balance de la justice et un ordinateur reliés par des lignes lumineuses : le droit rencontre la technologie")}
          fetchPriority="high"
        />
        <div className="hero-overlay" />
        <div className="container-main hero-inner">
          <div className="eyebrow">
            {country ? <OhadaFlag code={country.code} className="eyebrow-flag" /> : null}
            {abroad
              ? `${t("CABINET JURIDIQUE, FISCAL & COMPTABLE")} · ${t(abroad.name).toUpperCase()} & OHADA`
              : t("CABINET JURIDIQUE, FISCAL & COMPTABLE · CÔTE D’IVOIRE & OHADA")}</div>
          <h1 className="cabinet-promise">
            {t("L’expertise africaine.")}<br />
            {t("La puissance du digital.")}</h1>
          {abroad ? null : (
            <p className="hero-description">
              {t("Un accompagnement juridique, fiscal et comptable pour les entreprises, investisseurs et entrepreneurs en Afrique. L’exigence du conseil professionnel, la simplicité d’une relation en ligne.")}</p>
          )}
          {abroad ? (
            <p className="hero-description" data-testid="country-notice">
              {inCountry(
                t("Entreprises {pays} : accompagnement en ligne depuis la Côte d’Ivoire. Règles fiscales et sociales locales examinées au cas par cas."),
                t(abroad.place),
              )}
            </p>
          ) : null}
          <div className="hero-actions">
            <Button variant="gold" size="lg" asChild>
              <Link to="/contact">
                <CalendarDays /> {t("Demander une consultation")}</Link>
            </Button>
            <Button variant="outline" size="lg" asChild>
              <Link to="/diagnostic">
                {t("Faire mon diagnostic")}{" "}<ArrowRight />
              </Link>
            </Button>
          </div>
          <div className="hero-assurances">
            <div>
              <Globe2 />
              <div>
                <strong>{t("Accessible à distance")}</strong>
                <span>{abroad ? `${t(abroad.name)} · OHADA` : t("En Côte d’Ivoire et au-delà")}</span>
              </div>
            </div>
            <div>
              <ShieldCheck />
              <div>
                <strong>{t("Expertise professionnelle")}</strong>
                <span>{t("Juridique · Fiscal · Comptable")}</span>
              </div>
            </div>
            <div>
              <FolderLock />
              <div>
                <strong>{t("Espace client privé")}</strong>
                <span>{t("Vos demandes en sécurité")}</span>
              </div>
            </div>
          </div>
        </div>
        <span className="cabinet-photo-credit">{t("Photographie d’illustration")}</span>
      </section>
      <section className="reference-section">
        <div className="container-main">
          <div className="section-heading">
            <div>
              <div className="eyebrow">{t("NOS DOMAINES D’EXPERTISE")}</div>
              <h2>{t("Un partenaire unique pour votre entreprise.")}</h2>
            </div>
            <Button variant="link" asChild>
              <Link to="/services">
                {t("Voir tous les services")}{" "}<ArrowRight />
              </Link>
            </Button>
          </div>
          <div className="reference-services reference-services-6">
            {expertises.map((s) => (
              <article className="reference-service" key={s.slug}>
                <s.icon />
                <h3>{t(s.title)}</h3>
                {brief ? null : <p>{t(s.text)}</p>}
                <Button variant="link" asChild>
                  <Link to="/services/$slug" params={{ slug: s.slug }}>
                    {t("En savoir plus")}{" "}<ArrowRight />
                  </Link>
                </Button>
              </article>
            ))}
          </div>
        </div>
      </section>
      {brief ? null : (
      <section className="cabinet-values">
        <div className="container-main cabinet-values-inner">
          <div className="cabinet-values-heading">
            <div className="eyebrow">{t("POURQUOI LEGALIS AFRICA ?")}</div>
            <h2>
              {t("L’exigence d’un accompagnement professionnel,")}<br />
              {t("un accompagnement à votre mesure.")}
            </h2>
          </div>
          {[
            {
              icon: UserRoundCheck,
              title: "Un accompagnement sur mesure",
              text: "Des missions qualifiées par le cabinet, avec un périmètre clair et une revue professionnelle.",
            },
            {
              icon: Globe2,
              title: "Une vision africaine",
              text: "Un accompagnement ancré en Côte d’Ivoire et dans le cadre du droit OHADA.",
            },
            {
              icon: ShieldCheck,
              title: "Confidentialité & confiance",
              text: "Des comptes personnels et un accès privé à vos demandes et à votre profil.",
            },
          ].map((v) => (
            <div className="cabinet-value" key={v.title}>
              <v.icon />
              <h3>{t(v.title)}</h3>
              <p>{t(v.text)}</p>
            </div>
          ))}
        </div>
      </section>
      )}
      <section className="client-360">
        <div className="container-main client-360-inner">
          <div>
            <div className="eyebrow">{t("LEGALIS CLIENT 360")}</div>
            <h2>{t("Votre espace client pour suivre vos missions, où que vous soyez.")}</h2>
            {brief ? null : (
              <p>
                {t("Une relation de confiance, un espace personnel. Retrouvez vos demandes et votre entreprise dans un même lieu.")}</p>
            )}
          </div>
          <div>
            <ul>
              {[
                "Demandes de mission centralisées",
                "Référence et accusé de réception automatiques",
                "Messagerie et documents par dossier",
                "Tableau de bord et prochaines actions",
                "Contrôle mensuel et rapport du cabinet",
                "Profil personnel et entreprise",
              ].map((text) => (
                <li key={text}>
                  <Check />
                  {t(text)}
                </li>
              ))}
            </ul>
            <Button variant="gold" className="cabinet-gold" asChild>
              <Link to="/espace-client">
                <LockKeyhole /> {t("Accéder au portail client")}{" "}<ArrowUpRight />
              </Link>
            </Button>
          </div>
          <div className="portal-access">
            <div className="portal-access-heading">
              <div>
                <span>{t("LEGALIS AFRICA")}</span>
                <strong>{t("Votre espace personnel")}</strong>
              </div>
              <FolderLock />
            </div>
            <Link to="/espace-client">
              <FileText />
              {t("Mes demandes de mission")}<ArrowRight />
            </Link>
            <Link to="/profil">
              <UserRound />
              {t("Mon profil & mon entreprise")}<ArrowRight />
            </Link>
            <Link to="/contact">
              <CalendarDays />
              {t("Nouvelle consultation")}<ArrowRight />
            </Link>
          </div>
        </div>
      </section>
      <section className="reference-section ecosystem-section">
        <div className="container-main">
          <div className="section-heading">
            <div>
              <div className="eyebrow">{t("ÉCOSYSTÈME")}</div>
              <h2>{t("Nos solutions technologiques")}</h2>
            </div>
            <Button variant="link" asChild>
              <Link to="/innovations">
                {t("Découvrir les innovations")}{" "}<ArrowRight />
              </Link>
            </Button>
          </div>
          <EcosystemList />
        </div>
      </section>
      <section className="reference-section" data-testid="trusted-clients">
        <div className="container-main">
          <div className="section-heading">
            <div>
              <div className="eyebrow">{t("ILS NOUS FONT CONFIANCE")}</div>
              <h2>{t("Des entreprises accompagnées par le cabinet")}</h2>
            </div>
          </div>
          <ul className="trusted-clients">
            {TRUSTED_CLIENTS.map((client) => (
              <li key={client.name} style={client.bg ? { background: client.bg } : undefined}>
                {client.logo ? <img src={client.logo} alt={client.name} loading="lazy" /> : <span>{client.name}</span>}
              </li>
            ))}
          </ul>
        </div>
      </section>
      {brief ? null : (
      <section className="reference-section">
        <div className="container-main cabinet-reach">
          <h2>
            {t("La confiance se construit.")}<br />{t("À chaque décision.")}</h2>
          <div>
            <strong>{t("Côte d’Ivoire")}</strong>
            <span>{t("Un ancrage local, une ambition africaine.")}</span>
          </div>
          <div>
            <strong>{t("OHADA")}</strong>
            <span>{t("Un cadre commun pour vos enjeux juridiques.")}</span>
          </div>
          <div>
            <strong>{t("À vos côtés")}</strong>
            <span>{t("Un accompagnement humain, accessible en ligne.")}</span>
          </div>
        </div>
      </section>
      )}
    </SiteShell>
  );
}
