import { useT } from "@/lib/i18n-context";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { LovableMark } from "@lovable.dev/cloud-auth-js/react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { SiteShell } from "@/components/site-shell";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable";
import { pageHead } from "@/lib/catalog";
import { returnPath, type ReturnPath } from "@/lib/auth-return";

// Kept for the tab so the destination survives a Google or Lovable sign-in round trip.
const RETURN_KEY = "legalis-auth-return";
export const Route = createFileRoute("/auth")({
  validateSearch: (s: Record<string, unknown>): { retour?: ReturnPath } => {
    const r = returnPath(s["retour"]);
    return r ? { retour: r } : {};
  },
  head: ({ match }) =>
    pageHead(
      "Connexion à votre espace client",
      "Connectez-vous ou créez votre compte LEGALIS CLIENT 360 pour enregistrer et suivre vos demandes.", match.context.lang),
  component: Auth,
});
function Auth() {
  const t = useT();
  const [mode, setMode] = useState<"login" | "signup" | "reset">("login");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const navigate = useNavigate();
  // Checked again here: an unvalidated value from the address can still reach the route's search.
  const asked = returnPath(Route.useSearch().retour);
  /** Where the visitor wanted to go: the page named in the link, else the client space. */
  const enter = useCallback(async () => {
    const to = asked ?? returnPath(sessionStorage.getItem(RETURN_KEY)) ?? "/espace-client";
    sessionStorage.removeItem(RETURN_KEY);
    await navigate({ to });
  }, [asked, navigate]);
  useEffect(() => {
    void supabase.auth.getUser().then(({ data: { user } }) => {
      if (user) void enter();
      else if (asked) sessionStorage.setItem(RETURN_KEY, asked);
    });
  }, [asked, enter]);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setBusy(true);
    setMessage("");
    const email = String(f.get("email"));
    try {
      if (mode === "reset") {
        const { error } = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: `${window.location.origin}/reset-password`,
        });
        if (error) throw error;
        setMessage(
          "Si un compte existe pour cette adresse, vous recevrez un lien de réinitialisation.",
        );
        return;
      }
      if (mode === "signup") {
        const dest = asked ?? returnPath(sessionStorage.getItem(RETURN_KEY));
        const { data, error } = await supabase.auth.signUp({
          email,
          password: String(f.get("password")),
          options: {
            // The confirmation link opens a new tab: the destination travels in the address.
            emailRedirectTo: `${window.location.origin}/auth${dest ? `?retour=${encodeURIComponent(dest)}` : ""}`,
            data: { display_name: String(f.get("name")), company: String(f.get("company")) },
          },
        });
        if (error) throw error;
        if (!data.session) {
          setMessage(
            "Consultez votre messagerie pour confirmer votre adresse avant de vous connecter.",
          );
          return;
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email,
          password: String(f.get("password")),
        });
        if (error) throw error;
      }
      await enter();
    } catch {
      setMessage(
        "La connexion a échoué. Vérifiez vos informations et la confirmation de votre adresse.",
      );
    } finally {
      setBusy(false);
    }
  }
  async function social(provider: "google" | "lovable") {
    setBusy(true);
    const result = await lovable.auth.signInWithOAuth(provider, {
      redirect_uri: `${window.location.origin}/auth`,
    });
    if (result.error) {
      toast.error(t("Connexion indisponible. Veuillez réessayer."));
      setBusy(false);
      return;
    }
    if (result.redirected) return;
    setBusy(false);
    await enter();
  }
  return (
    <SiteShell>
      <div className="auth-area">
        <div className="eyebrow">{t("LEGALIS CLIENT 360")}</div>
        <h1 className="mt-4">
          {mode === "signup"
            ? "Créer votre espace"
            : mode === "reset"
              ? "Réinitialiser votre accès"
              : "Bienvenue dans votre espace"}
        </h1>
        <p className="page-intro mb-7">
          {t(mode === "signup"
            ? "Un compte pour vos demandes et votre accompagnement."
            : "Retrouvez vos demandes auprès du cabinet.")}
        </p>
        <form onSubmit={submit} className="form-stack">
          {mode === "signup" && (
            <>
              <label className="field-label">
                {t("Votre nom")}<input name="name" required autoComplete="name" />
              </label>
              <label className="field-label">
                {t("Entreprise")}<input name="company" required autoComplete="organization" />
              </label>
            </>
          )}
          <label className="field-label">
            {t("Adresse e-mail")}<input name="email" type="email" required autoComplete="email" />
          </label>
          {mode !== "reset" && (
            <label className="field-label">
              {t("Mot de passe")}<input
                name="password"
                type="password"
                required
                minLength={8}
                autoComplete={mode === "signup" ? "new-password" : "current-password"}
              />
            </label>
          )}
          {message && (
            <div role="status" className="notice">
              {t(message)}
            </div>
          )}
          <Button disabled={busy} type="submit" size="lg">
            {busy
              ? "Veuillez patienter…"
              : mode === "signup"
                ? "Créer mon compte"
                : mode === "reset"
                  ? "Recevoir le lien"
                  : "Se connecter"}
          </Button>
        </form>
        {mode !== "reset" && (
          <>
            <div className="auth-separator">{t("ou continuer avec")}</div>
            <div className="space-y-3">
              <Button
                variant="outline"
                className="w-full"
                disabled={busy}
                onClick={() => social("google")}
              >
                <svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18">
                  <path
                    fill="#4285F4"
                    d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
                  />
                </svg>
                {t("Continuer avec Google")}</Button>
              <Button
                variant="outline"
                className="w-full"
                disabled={busy}
                onClick={() => social("lovable")}
              >
                <LovableMark />
                {t("Continuer avec Lovable")}</Button>
            </div>
          </>
        )}
        <div className="flex flex-wrap justify-center mt-5">
          <Button
            variant="link"
            size="sm"
            onClick={() => {
              setMode(mode === "signup" ? "login" : "signup");
              setMessage("");
            }}
          >
            {t(mode === "signup" ? "J’ai déjà un compte" : "Créer un compte")}
          </Button>
          <Button
            variant="link"
            size="sm"
            onClick={() => {
              setMode(mode === "reset" ? "login" : "reset");
              setMessage("");
            }}
          >
            {t(mode === "reset" ? "Retour à la connexion" : "Mot de passe oublié ?")}
          </Button>
        </div>
      </div>
    </SiteShell>
  );
}
