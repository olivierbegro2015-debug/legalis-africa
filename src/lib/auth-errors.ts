/** French sentence shown when sign-up or sign-in fails, chosen from the sign-in service's error code so the visitor knows what to change. */
export const AUTH_ERROR_DEFAULT = "La connexion a échoué. Vérifiez vos informations et la confirmation de votre adresse.";
export const AUTH_ERROR_WEAK_PASSWORD =
  "Ce mot de passe est trop faible ou figure dans une fuite connue. Choisissez-en un autre, plus long.";
export const AUTH_ERROR_TOO_MANY = "Trop de tentatives. Patientez quelques minutes avant de réessayer.";
export const AUTH_ERROR_UNCONFIRMED = "Votre adresse n’est pas encore confirmée. Cliquez sur le lien reçu par e-mail.";

export function authErrorMessage(failure: unknown): string {
  const error = (failure ?? {}) as { code?: unknown; status?: unknown };
  const code = typeof error.code === "string" ? error.code : "";
  if (code === "weak_password") return AUTH_ERROR_WEAK_PASSWORD;
  if (code === "email_not_confirmed") return AUTH_ERROR_UNCONFIRMED;
  if (code.startsWith("over_") || error.status === 429) return AUTH_ERROR_TOO_MANY;
  return AUTH_ERROR_DEFAULT;
}
