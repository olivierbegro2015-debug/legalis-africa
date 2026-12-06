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
  MessageCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { SiteShell } from "@/components/site-shell";
import photo from "@/assets/olivier-begro-serieux.jpg.asset.json";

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
    title: "Conseil & gouvernance",
    icon: BriefcaseBusiness,
    slug: "gouvernance-ohada",
    text: "Gouvernance, secrétariat juridique et opérations corporate : accompagnez la croissance de votre entreprise.",
  },
];

export function Home() {
  const t = useT();
  return (
    <SiteShell>
      <section className="hero cabinet-hero">
        <img
          className="hero-photo"
          src={photo.url}
          alt={t("Olivier Begro, LEGALIS AFRICA, dans un cabinet contemporain")}
          fetchPriority="high"
        />
        <div className="hero-overlay" />
        <div className="container-main hero-inner">
          <div className="eyebrow">
            {t("CABINET JURIDIQUE, FISCAL & COMPTABLE · CÔTE D’IVOIRE & OHADA")}</div>
          <h1 className="cabinet-promise">
            {t("Toute l’expertise de votre entreprise.")}<br />
            {t("En ligne, au même endroit.")}</h1>
          <p className="hero-description">
            {t("Un accompagnement juridique, fiscal et comptable pour les entreprises, investisseurs et entrepreneurs en Afrique. L’exigence du conseil professionnel, la simplicité d’une relation en ligne.")}</p>
          <div className="hero-actions">
            <Button variant="gold" size="lg" asChild>
              <Link to="/contact">
                <CalendarDays /> {t("Demander une consultation")}</Link>
            </Button>
            <Button variant="outline" size="lg" asChild>
              <Link to="/assistant">
                <MessageCircle /> {t("Être orienté")}
              </Link>
            </Button>
            <Button variant="outline" size="lg" asChild>
              <Link to="/services">
                {t("Découvrir les services")}{" "}<ArrowRight />
              </Link>
            </Button>
          </div>
          <div className="hero-assurances">
            <div>
              <Globe2 />
              <div>
                <strong>{t("Accessible à distance")}</strong>
                <span>{t("En Côte d’Ivoire et au-delà")}</span>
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
              <div className="eyebrow">{t("NOS SERVICES")}</div>
              <h2>
                {t("Un accompagnement complet et intégré")}<br />
                {t("pour la croissance de votre entreprise en Afrique.")}</h2>
            </div>
            <Button variant="link" asChild>
              <Link to="/services">
                {t("Voir tous les services")}{" "}<ArrowRight />
              </Link>
            </Button>
          </div>
          <div className="reference-services">
            {expertises.map((s) => (
              <article className="reference-service" key={s.slug}>
                <s.icon />
                <h3>{t(s.title)}</h3>
                <p>{t(s.text)}</p>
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
      <section className="cabinet-values">
        <div className="container-main cabinet-values-inner">
          <div>
            <div className="eyebrow">{t("POURQUOI LEGALIS AFRICA ?")}</div>
            <h2>{t("L’exigence de l’accompagnement professionnel, un accompagnement à votre mesure.")}</h2>
          </div>
          {[
            {
              icon: UserRoundCheck,
              title: "Un conseil à votre mesure",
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
      <section className="client-360">
        <div className="container-main client-360-inner">
          <div>
            <div className="eyebrow">{t("LEGALIS CLIENT 360")}</div>
            <h2>{t("Votre espace client pour suivre vos missions, où que vous soyez.")}</h2>
            <p>
              {t("Une relation de confiance, un espace personnel. Retrouvez vos demandes et votre entreprise dans un même lieu.")}</p>
          </div>
          <div>
            <ul>
              {[
                "Demandes de mission centralisées",
                "Référence et accusé de réception automatiques",
                "Historique des états de vos demandes",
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
    </SiteShell>
  );
}
