import { createFileRoute, Link } from "@tanstack/react-router";
import { Download } from "lucide-react";
import { SiteShell, PageBanner } from "@/components/site-shell";
import { Button } from "@/components/ui/button";
import { pageHead } from "@/lib/catalog";
import { useT } from "@/lib/i18n-context";
import { TUTORIALS } from "@/lib/tutorials";
import guide from "@/assets/guides/guide-utilisation.docx.asset.json";
import video from "@/assets/videos/tutoriel-legalis-africa.mp4.asset.json";
import poster from "@/assets/videos/tutoriel-legalis-africa-poster.jpg.asset.json";

export const Route = createFileRoute("/aide")({
  head: ({ match }) =>
    pageHead(
      "Tutoriels et guide d’utilisation",
      "Les étapes pour utiliser LEGALIS AFRICA en ligne, de la création du compte au suivi de vos dossiers.",
      match.context.lang,
    ),
  component: Help,
});

function Help() {
  const t = useT();
  return (
    <SiteShell>
      <PageBanner
        title={t("Tutoriels et guide d’utilisation")}
        description={t("Les étapes pour utiliser LEGALIS AFRICA en ligne, de la création du compte au suivi de vos dossiers.")}
      />
      <section className="section">
        <div className="container-main max-w-4xl">
          <div className="mb-7" data-testid="tutorial-video">
            <h2 className="mb-2 text-lg font-semibold">{t("Tutoriel vidéo")}</h2>
            <p className="mb-4">{t("Le site en un peu plus d’une minute, de la création du compte au suivi de vos dossiers. Vidéo en français.")}</p>
            <video
              className="aspect-video w-full rounded-lg bg-black"
              controls
              preload="none"
              playsInline
              poster={poster.url}
              width={1920}
              height={1080}
            >
              <source src={video.url} type="video/mp4" />
            </video>
          </div>
          <div className="notice mb-7" data-testid="guide-download">
            <h2 className="mb-2 text-lg font-semibold">{t("Guide complet à télécharger")}</h2>
            <p className="mb-4">{t("Le guide reprend tous les tutoriels dans un document Word, en français.")}</p>
            <Button asChild>
              <a href={guide.url} download="Guide-utilisation-LEGALIS-AFRICA.docx">
                <Download />
                {t("Télécharger le guide Word")}
              </a>
            </Button>
          </div>
          {TUTORIALS.map((tutorial, index) => (
            <article className="legal-file" key={tutorial.id} id={tutorial.id} data-testid={`tutorial-${tutorial.id}`}>
              <header>
                <h2>
                  {index + 1}. {t(tutorial.title)}
                </h2>
              </header>
              <ol className="list-decimal space-y-2 ps-6">
                {tutorial.steps.map((step) => (
                  <li key={step}>{t(step)}</li>
                ))}
              </ol>
              <Button asChild variant="link" className="mt-3 px-0">
                <Link to={tutorial.to}>{t("Ouvrir la page")}</Link>
              </Button>
            </article>
          ))}
          <div className="notice mt-7">
            {t("Ces tutoriels décrivent l’utilisation du site ; ils ne constituent pas un conseil juridique, fiscal ou comptable.")}
          </div>
        </div>
      </section>
    </SiteShell>
  );
}
