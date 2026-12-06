import { Link } from "@tanstack/react-router";
import {
  ArrowRight,
  ArrowUpRight,
  ShieldCheck,
  Globe2,
  UserRoundCheck,
  FolderLock,
  MapPin,
  Check,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { SiteShell } from "@/components/site-shell";
import { services, formatPrice } from "@/lib/catalog";
import photo from "@/assets/abidjan.jpg.asset.json";
export function Home() {
  return (
    <SiteShell>
      <section className="hero hero-editorial">
        <img
          className="hero-photo"
          src={photo.url}
          alt="Illustration du quartier des affaires d’Abidjan et de la lagune Ébrié"
          fetchPriority="high"
        />
        <div className="hero-overlay" />
        <div className="container-main hero-inner">
          <div className="eyebrow">CABINET DE CONSEIL · CÔTE D’IVOIRE & OHADA</div>
          <h1>
            LEGALIS
            <br />
            <em>AFRICA.</em>
          </h1>
          <p className="hero-editorial-tagline">
            L’expertise au cœur
            <br />
            de vos décisions.
          </p>
          <p className="hero-description">
            Conseil juridique. Fiscalité. Comptabilité.
            <br />
            Une vision d’ensemble. Un engagement à vos côtés.
          </p>
          <div className="hero-actions">
            <Button variant="gold" size="lg" asChild>
              <Link to="/contact">
                Consulter un expert <ArrowUpRight />
              </Link>
            </Button>
            <Button variant="heroOutline" size="lg" asChild>
              <Link to="/services">
                Confier une mission <ArrowRight />
              </Link>
            </Button>
            <Button variant="heroOutline" size="lg" asChild>
              <Link to="/sankofa-one">
                Créer ou gérer mon entreprise <ArrowUpRight />
              </Link>
            </Button>
          </div>
          <div className="hero-note">
            <Check size={14} /> Un conseil humain. Un parcours numérique. Une relation de confiance.
          </div>
        </div>
        <span className="hero-place">
          <MapPin size={12} /> ABIDJAN, CÔTE D’IVOIRE · ILLUSTRATION
        </span>
      </section>
      <div className="trust-band">
        <div className="container-main trust-inner">
          {[
            { icon: Globe2, title: "Ancrage africain", text: "Côte d’Ivoire & cadre OHADA" },
            {
              icon: UserRoundCheck,
              title: "Expertise professionnelle",
              text: "Accompagnement sous contrôle humain",
            },
            {
              icon: FolderLock,
              title: "Espace client privé",
              text: "Vos demandes au même endroit",
            },
            {
              icon: ShieldCheck,
              title: "À distance, à vos côtés",
              text: "Des échanges sans déplacement",
            },
          ].map((x) => (
            <div className="trust-item" key={x.title}>
              <x.icon />
              <div>
                <strong>{x.title}</strong>
                <span>{x.text}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
      <section className="editorial-statement">
        <div className="container-main statement-inner">
          <span className="eyebrow">L’EXIGENCE, SANS COMPROMIS</span>
          <h2>
            Vos ambitions méritent
            <br />
            <em>un conseil à leur hauteur.</em>
          </h2>
          <p>
            À chaque étape de votre entreprise, nous associons la rigueur du conseil à la simplicité
            d’une relation numérique. Pour avancer avec clarté, en Côte d’Ivoire et dans l’espace
            OHADA.
          </p>
        </div>
      </section>
      <section className="section">
        <div className="container-main">
          <div className="section-heading">
            <div>
              <div className="eyebrow">NOS EXPERTISES</div>
              <h2>Vos enjeux. Notre expertise.</h2>
              <p>
                Des prestations ciblées pour sécuriser, structurer et faire grandir votre
                entreprise.
              </p>
            </div>
            <Button variant="link" asChild>
              <Link to="/services">
                Toutes les prestations <ArrowUpRight />
              </Link>
            </Button>
          </div>
          <div className="expertise-editorial-grid">
            {services.slice(0, 6).map((s, index) => (
              <article className="expertise-editorial" key={s.slug}>
                <span className="expertise-number">0{index + 1}</span>
                <div>
                  <span className="desk">{s.desk}</span>
                  <h3>{s.title}</h3>
                  <p>{s.description}</p>
                  <span className="expertise-price">{formatPrice(s.price)}</span>
                </div>
                <Button variant="ghost" size="icon" asChild>
                  <Link
                    to="/services/$slug"
                    params={{ slug: s.slug }}
                    aria-label={`Découvrir ${s.title}`}
                  >
                    <ArrowUpRight />
                  </Link>
                </Button>
              </article>
            ))}
          </div>
          <p className="price-note">
            Tarifs indicatifs issus de la grille de travail, soumis à confirmation par devis.
            Périmètre, délais et frais éventuels précisés dans la lettre de mission.
          </p>
        </div>
      </section>
      <section className="section process">
        <div className="container-main">
          <div className="eyebrow">UN PARCOURS CLAIR</div>
          <h2 className="page-title">Plus proche de vous. À chaque étape.</h2>
          <div className="process-grid">
            {[
              {
                t: "Exprimez votre besoin",
                d: "Choisissez une prestation et décrivez votre situation.",
              },
              {
                t: "Définissons la mission",
                d: "Le cabinet qualifie votre demande et précise le périmètre du devis.",
              },
              {
                t: "Collaborons à distance",
                d: "Échangez les informations nécessaires avec votre interlocuteur.",
              },
              {
                t: "Avancez en confiance",
                d: "Recevez vos livrables après la revue professionnelle requise.",
              },
            ].map((s, i) => (
              <div key={s.t}>
                <span className="step-number">0{i + 1}</span>
                <h3>{s.t}</h3>
                <p>{s.d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
      <section className="section">
        <div className="container-main content-columns">
          <div>
            <div className="eyebrow">LEGALIS CLIENT 360</div>
            <h2 className="page-title">
              Votre entreprise.
              <br />
              Un espace dédié.
            </h2>
            <p className="page-intro">
              Retrouvez vos demandes et leur état de qualification dans votre espace personnel, où
              que vous soyez.
            </p>
            <Button asChild className="mt-6">
              <Link to="/espace-client">
                Accéder à mon espace <ArrowUpRight />
              </Link>
            </Button>
          </div>
          <div className="prose">
            <h2>L’expertise, sans confusion.</h2>
            <p>
              LEGALIS AFRICA accompagne les missions de conseil, de supervision et
              d’externalisation. SANKOFA ONE reste une plateforme distincte de formalisation et de
              gestion courante.
            </p>
            <p>
              Aucune liaison ni transmission de données à SANKOFA ONE n’est activée sans interface
              approuvée et autorisation appropriée.
            </p>
            <Button variant="link" asChild>
              <Link to="/a-propos">
                Découvrir le cabinet <ArrowRight />
              </Link>
            </Button>
          </div>
        </div>
      </section>
    </SiteShell>
  );
}
