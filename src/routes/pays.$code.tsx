import { createFileRoute, notFound, Link, useRouter, type ErrorComponentProps } from "@tanstack/react-router";
import { Home } from "@/components/home";
import { SiteShell } from "@/components/site-shell";
import { Button } from "@/components/ui/button";
import { pageHead } from "@/lib/catalog";
import { translate } from "@/lib/i18n";
import { COUNTRY_DESCRIPTION, COUNTRY_TITLE, inCountry, ohadaCountry } from "@/lib/ohada";

// One home page per OHADA member state; an unknown code is a missing page, never a made-up country.
export const Route = createFileRoute("/pays/$code")({
  loader: ({ params }) => {
    const country = ohadaCountry(params.code);
    if (!country) throw notFound();
    return { code: country.code };
  },
  head: ({ params, match }) => {
    const country = ohadaCountry(params.code);
    const lang = match.context.lang;
    if (!country) return { meta: [{ title: "LEGALIS AFRICA" }, { name: "robots", content: "noindex" }] };
    const place = translate(lang, country.place);
    return pageHead(
      inCountry(translate(lang, COUNTRY_TITLE), place),
      inCountry(translate(lang, COUNTRY_DESCRIPTION), place),
      lang,
    );
  },
  errorComponent: CountryError,
  notFoundComponent: () => (
    <SiteShell>
      <section className="section">
        <div className="container-main empty-state">
          <h3>Page introuvable</h3>
          <Button variant="outline" asChild>
            <Link to="/">Accueil</Link>
          </Button>
        </div>
      </section>
    </SiteShell>
  ),
  component: CountryHome,
});

function CountryError({ reset }: ErrorComponentProps) {
  const router = useRouter();
  return (
    <SiteShell>
      <section className="section">
        <div className="container-main empty-state">
          <h3>La page n’a pas pu être chargée</h3>
          <Button
            variant="outline"
            onClick={async () => {
              await router.invalidate();
              reset();
            }}
          >
            Réessayer
          </Button>
        </div>
      </section>
    </SiteShell>
  );
}

function CountryHome() {
  const { code } = Route.useParams();
  const country = ohadaCountry(code);
  return country ? <Home country={country} /> : <Home />;
}
