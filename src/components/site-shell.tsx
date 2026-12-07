import { EDFE_URL } from "@/lib/ecosystem";
import { useT } from "@/lib/i18n-context";
import { LanguageSwitcher } from "@/components/language-switcher";
import { CountrySwitcher } from "@/components/country-switcher";
import { Link, useLocation } from "@tanstack/react-router";
import { useState, type ReactNode } from "react";
import { ArrowUpRight, Linkedin, LockKeyhole, Mail, Menu, MessageCircle, Phone, X, Sparkles } from "lucide-react";
import { COMPANY } from "@/lib/legal";
import { Button } from "@/components/ui/button";
import logo from "@/assets/legalis-logo-rond.png.asset.json";
export function Brand({ lazy = false }: { lazy?: boolean }) {
  const t = useT();
  return (
    <Link to="/" className="brand">
      <img
        src={logo.url}
        alt={t("Logo officiel LEGALIS AFRICA")}
        width={56}
        height={56}
        {...(lazy ? { loading: "lazy" as const } : {})}
      />
      <div>
        <div className="brand-name">{t("LEGALIS AFRICA")}</div>
        <div className="brand-sub">{t("JURIDIQUE · FISCAL · COMPTABLE")}</div>
      </div>
    </Link>
  );
}
const nav = [
  { to: "/a-propos", label: "Le cabinet" },
  { to: "/expertises", label: "Expertises" },
  { to: "/services", label: "Services" },
  { to: "/innovations", label: "Innovations" },
  { to: "/ressources", label: "Ressources" },
  { to: "/offres", label: "Tarifs" },
  { to: "/contact", label: "Contact" },
] as const;
export function SiteShell({ children }: { children: ReactNode }) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const path = useLocation({ select: (s) => s.pathname });
  return (
    <>
      <a
        className="whatsapp-float"
        href={COMPANY.whatsapp}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={t("Discuter sur WhatsApp")}
        title={t("Discuter sur WhatsApp")}
      >
        <MessageCircle />
      </a>
      {path !== "/assistant" && (
        <Link
          className="djeli-float"
          to="/assistant"
          aria-label={t("Ouvrir DJELI IA, l’assistant d’orientation")}
          title={t("Ouvrir DJELI IA, l’assistant d’orientation")}
        >
          <Sparkles aria-hidden="true" />
          <span>DJELI IA</span>
        </Link>
      )}
      <header className="bg-background">
        <div className="container-main nav-main">
          <Brand />
          <nav className="nav-links" aria-label={t("Navigation principale")}>
            {nav.map((n) => (
              <Link key={n.to} to={n.to} className={path === n.to ? "active" : ""}>
                {t(n.label)}
              </Link>
            ))}
          </nav>
          <div className="nav-choices">
            <CountrySwitcher />
            <LanguageSwitcher />
          </div>
          <Button variant="outline" className="nav-client" asChild>
            <Link to="/espace-client" aria-label={t("Espace client")}>
              <LockKeyhole />
              <span className="nav-client-label">{t("Espace client")}</span>
            </Link>
          </Button>
          <Button className="nav-consultation" asChild>
            <Link to="/contact">
              {t("Demander une consultation")}{" "}<ArrowUpRight />
            </Link>
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="mobile-menu-button"
            aria-label={t(open ? "Fermer le menu" : "Ouvrir le menu")}
            onClick={() => setOpen(!open)}
          >
            {open ? <X /> : <Menu />}
          </Button>
        </div>
        {open && (
          <nav className="mobile-nav" aria-label={t("Navigation mobile")}>
            {nav.map((n) => (
              <Link key={n.to} to={n.to} onClick={() => setOpen(false)}>
                {t(n.label)}
              </Link>
            ))}
            <Link to="/espace-client" onClick={() => setOpen(false)}>
              {t("Espace client")}</Link>
          </nav>
        )}
      </header>
      <main>{children}</main>
      <section className="cta-band">
        <div className="container-main cta-inner">
          <div>
            <h2>{t("Prêt à sécuriser, structurer et développer votre entreprise en Afrique ?")}</h2>
            <p>{t("Parlons de votre entreprise et trouvons le bon accompagnement.")}</p>
          </div>
          <Button variant="gold" size="lg" asChild>
            <Link to="/contact">
              {t("Demander une consultation")}{" "}<ArrowUpRight />
            </Link>
          </Button>
        </div>
      </section>
      <footer className="footer">
        <div className="container-main">
          <div className="footer-grid">
            <div>
              <Brand lazy />
              <p className="mt-4 max-w-sm">
                {t("L’expertise juridique, fiscale et comptable au service de votre entreprise. Un cabinet ancré en Afrique, accessible en ligne.")}</p>
              <h4 className="mt-5">{t("Suivre LEGALIS AFRICA")}</h4>
              <div className="footer-social">
                <a href={COMPANY.whatsapp} target="_blank" rel="noopener noreferrer" aria-label="WhatsApp" title="WhatsApp">
                  <MessageCircle />
                </a>
                <a href={COMPANY.linkedin} target="_blank" rel="noopener noreferrer" aria-label="LinkedIn" title="LinkedIn">
                  <Linkedin />
                </a>
              </div>
            </div>
            <div>
              <h4>{t("Contact")}</h4>
              <p>{t("Cabinet joignable en ligne depuis tous les pays")}</p>
              <a className="footer-contact" href={COMPANY.phoneHref}>
                <Phone />
                <span>
                  {t("Téléphone")}
                  <b dir="ltr">{COMPANY.phone}</b>
                </span>
              </a>
              <a className="footer-contact" href={COMPANY.whatsapp} target="_blank" rel="noopener noreferrer">
                <MessageCircle />
                <span>
                  {t("WhatsApp Business")}
                  <b dir="ltr">{COMPANY.whatsappNumber}</b>
                </span>
              </a>
              <a className="footer-contact" href={`mailto:${COMPANY.email}`}>
                <Mail />
                <span className="footer-email">{COMPANY.email}</span>
              </a>
              <p>{t(COMPANY.seat)}</p>
            </div>
            <div>
              <h4>{t("Votre accompagnement")}</h4>
              <Link to="/services">{t("Services en ligne")}</Link>
              <Link to="/offres">{t("Offres entreprises")}</Link>
              <Link to="/diagnostic">{t("Audit & diagnostic")}</Link>
              <Link to="/assistant">{t("Assistant d’orientation")}</Link>
              <Link to="/espace-client">{t("LEGALIS CLIENT 360")}</Link>
              <Link to="/contact">{t("Contact")}</Link>
            </div>
            <div>
              <h4>{t("Informations")}</h4>
              <Link to="/a-propos">{t("À propos")}</Link>
              <Link to="/ressources">{t("Ressources")}</Link>
              <Link to="/aide">{t("Tutoriels")}</Link>
              <Link to="/partenaires">{t("Espace partenaires")}</Link>
              <Link to="/mentions-legales">{t("Mentions légales")}</Link>
              <Link to="/cgu">{t("Conditions générales d’utilisation")}</Link>
              <Link to="/confidentialite">{t("Politique de confidentialité")}</Link>
            </div>
          </div>
          <p className="footer-legal">
            {COMPANY.name} · {t("SARL au capital de 1 000 000 FCFA")} · RCCM <span dir="ltr">{COMPANY.rccm}</span> ·{" "}
            {t("Siège social")} : {t(COMPANY.seat)} · {t(COMPANY.postal)}
          </p>
          <div className="footer-bottom">
            <span>{t("© 2026 LEGALIS AFRICA. Tous droits réservés.")}</span>
            <span>
              {t("Côte d’Ivoire · Expertise OHADA ·")}{" "}<Link to="/sankofa-one">{t("Découvrir SANKOFA ONE")}</Link>{" · "}
              <a href={EDFE_URL} target="_blank" rel="noopener noreferrer">E-DFE</a>
            </span>
          </div>
        </div>
      </footer>
    </>
  );
}
export function PageBanner({
  title,
  description,
  eyebrow = "LEGALIS AFRICA",
}: {
  title: string;
  description: string;
  eyebrow?: string;
}) {
  const t = useT();
  return (
    <div className="page-banner">
      <div className="container-main">
        <div className="breadcrumb">
          <Link to="/">{t("Accueil")}</Link> / {t(title)}
        </div>
        <span className="eyebrow">{t(eyebrow)}</span>
        <h1 className="page-title">{t(title)}</h1>
        <p className="page-intro max-w-2xl">{t(description)}</p>
      </div>
    </div>
  );
}
