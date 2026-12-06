import { createFileRoute } from "@tanstack/react-router";
import { OrientationAssistant } from "@/components/orientation-assistant";
import { PageBanner, SiteShell } from "@/components/site-shell";
import { pageHead } from "@/lib/catalog";
import { useT } from "@/lib/i18n-context";

export const Route = createFileRoute("/assistant")({
  head: ({ match }) =>
    pageHead(
      "Assistant d’orientation",
      "Décrivez votre besoin : l’assistant de LEGALIS AFRICA vous oriente vers la prestation juridique, fiscale ou comptable qui correspond.",
      match.context.lang,
    ),
  component: AssistantPage,
});

function AssistantPage() {
  const t = useT();
  return (
    <SiteShell>
      <PageBanner
        title={t("Assistant d’orientation")}
        description={t("Trouvez en quelques mots la prestation du cabinet qui correspond à votre besoin.")}
      />
      <section className="section">
        <div className="container-main">
          <OrientationAssistant />
        </div>
      </section>
    </SiteShell>
  );
}
