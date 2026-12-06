import { Link, useLocation } from "@tanstack/react-router";
import { useState, type ReactNode } from "react";
import { ArrowUpRight, ChevronDown, LockKeyhole, Menu, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import logo from "@/assets/legalis-official-logo.jpg.asset.json";
export function Brand() {
  return (
    <Link to="/" className="brand">
      <img src={logo.url} alt="Logo officiel LEGALIS AFRICA" />
      <div>
        <div className="brand-name">LEGALIS AFRICA</div>
        <div className="brand-sub">JURIDIQUE · FISCAL · COMPTABLE</div>
      </div>
    </Link>
  );
}
const nav = [
  { to: "/expertises", label: "Nos expertises" },
  { to: "/services", label: "Services en ligne" },
  { to: "/offres", label: "Offres entreprises" },
  { to: "/ressources", label: "Ressources" },
  { to: "/a-propos", label: "Le cabinet" },
] as const;
export function SiteShell({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const path = useLocation({ select: (s) => s.pathname });
  return (
    <>
      <div className="top-strip">
        <div className="container-main flex items-center justify-between">
          <span>Votre partenaire de confiance en Côte d’Ivoire et dans l’espace OHADA</span>
          <span className="strip-right flex items-center gap-5">
            <Link to="/pays/ci" className="flex items-center gap-2">
              Côte d’Ivoire <ChevronDown size={11} />
            </Link>
            <span>FR</span>
          </span>
        </div>
      </div>
      <header className="bg-background">
        <div className="container-main nav-main">
          <Brand />
          <nav className="nav-links" aria-label="Navigation principale">
            {nav.map((n) => (
              <Link key={n.to} to={n.to} className={path === n.to ? "active" : ""}>
                {n.label}
              </Link>
            ))}
          </nav>
          <Button className="nav-client" asChild>
            <Link to="/espace-client">
              <LockKeyhole />
              Espace client
            </Link>
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="mobile-menu-button"
            aria-label={open ? "Fermer le menu" : "Ouvrir le menu"}
            onClick={() => setOpen(!open)}
          >
            {open ? <X /> : <Menu />}
          </Button>
        </div>
        {open && (
          <nav className="mobile-nav" aria-label="Navigation mobile">
            {nav.map((n) => (
              <Link key={n.to} to={n.to} onClick={() => setOpen(false)}>
                {n.label}
              </Link>
            ))}
            <Link to="/espace-client" onClick={() => setOpen(false)}>
              Espace client
            </Link>
          </nav>
        )}
      </header>
      <main>{children}</main>
      <section className="cta-band">
        <div className="container-main cta-inner">
          <div>
            <h2>Un projet, une question, une décision ?</h2>
            <p>Parlons de votre entreprise et trouvons le bon accompagnement.</p>
          </div>
          <Button variant="gold" size="lg" asChild>
            <Link to="/contact">
              Échanger avec le cabinet <ArrowUpRight />
            </Link>
          </Button>
        </div>
      </section>
      <footer className="footer">
        <div className="container-main">
          <div className="footer-grid">
            <div>
              <Brand />
              <p className="mt-4 max-w-sm">
                L’expertise juridique, fiscale et comptable au service de votre entreprise. Un
                cabinet ancré en Afrique, accessible en ligne.
              </p>
            </div>
            <div>
              <h4>Votre accompagnement</h4>
              <Link to="/services">Services en ligne</Link>
              <Link to="/offres">Offres entreprises</Link>
              <Link to="/diagnostic">Audit & diagnostic</Link>
              <Link to="/espace-client">LEGALIS CLIENT 360</Link>
            </div>
            <div>
              <h4>Le cabinet</h4>
              <Link to="/a-propos">À propos</Link>
              <Link to="/ressources">Ressources</Link>
              <Link to="/contact">Contact</Link>
              <Link to="/confidentialite">Confidentialité</Link>
            </div>
          </div>
          <div className="footer-bottom">
            <span>© 2026 LEGALIS AFRICA DIGITAL. Tous droits réservés.</span>
            <span>Côte d’Ivoire · Expertise OHADA · Accompagnement à distance</span>
          </div>
        </div>
      </footer>
    </>
  );
}
export function PageBanner({
  title,
  description,
  eyebrow = "LEGALIS AFRICA DIGITAL",
}: {
  title: string;
  description: string;
  eyebrow?: string;
}) {
  return (
    <div className="page-banner">
      <div className="container-main">
        <div className="breadcrumb">
          <Link to="/">Accueil</Link> / {title}
        </div>
        <span className="eyebrow">{eyebrow}</span>
        <h1 className="page-title">{title}</h1>
        <p className="page-intro max-w-2xl">{description}</p>
      </div>
    </div>
  );
}
