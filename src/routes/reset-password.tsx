import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, useEffect, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { SiteShell } from "@/components/site-shell";
import { supabase } from "@/integrations/supabase/client";
import { pageHead } from "@/lib/catalog";
export const Route = createFileRoute("/reset-password")({
  head: () =>
    pageHead(
      "Nouveau mot de passe",
      "Choisissez un nouveau mot de passe pour votre espace LEGALIS CLIENT 360.",
    ),
  component: Reset,
});
function Reset() {
  const [recovery, setRecovery] = useState(false);
  const [message, setMessage] = useState("");
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    const hash = new URLSearchParams(window.location.hash.slice(1));
    if (hash.get("type") === "recovery") setRecovery(true);
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY") setRecovery(true);
    });
    return () => subscription.unsubscribe();
  }, []);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const password = String(f.get("password"));
    if (password !== String(f.get("confirm"))) {
      setMessage("Les mots de passe doivent être identiques.");
      return;
    }
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (error) {
      setMessage("Le lien a expiré ou la modification a échoué. Demandez un nouveau lien.");
      return;
    }
    setDone(true);
    await supabase.auth.signOut();
  }
  return (
    <SiteShell>
      <div className="auth-area">
        <h1>Nouveau mot de passe</h1>
        {done ? (
          <div className="notice">
            Votre mot de passe a été modifié.
            <Button variant="link" asChild>
              <Link to="/auth">Se connecter</Link>
            </Button>
          </div>
        ) : recovery ? (
          <form onSubmit={submit} className="form-stack">
            <label className="field-label">
              Nouveau mot de passe
              <input
                required
                minLength={8}
                name="password"
                type="password"
                autoComplete="new-password"
              />
            </label>
            <label className="field-label">
              Confirmer le mot de passe
              <input
                required
                minLength={8}
                name="confirm"
                type="password"
                autoComplete="new-password"
              />
            </label>
            {message && <p role="status">{message}</p>}
            <Button disabled={busy} type="submit">
              {busy ? "Modification…" : "Enregistrer le mot de passe"}
            </Button>
          </form>
        ) : (
          <div className="notice">
            Ouvrez le lien reçu par e-mail pour réinitialiser votre mot de passe.
            <Button variant="link" asChild>
              <Link to="/auth">Demander un nouveau lien</Link>
            </Button>
          </div>
        )}
      </div>
    </SiteShell>
  );
}
