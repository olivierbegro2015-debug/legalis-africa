import { describe, expect, it } from "vitest";
import { AUTH_ERROR_DEFAULT, AUTH_ERROR_TOO_MANY, AUTH_ERROR_UNCONFIRMED, AUTH_ERROR_WEAK_PASSWORD, authErrorMessage } from "@/lib/auth-errors";

describe("message d’échec de connexion", () => {
  it("dit au visiteur ce qu’il doit changer, sans révéler si un compte existe", () => {
    expect(authErrorMessage({ code: "weak_password" })).toBe(AUTH_ERROR_WEAK_PASSWORD);
    expect(authErrorMessage({ code: "email_not_confirmed" })).toBe(AUTH_ERROR_UNCONFIRMED);
    expect(authErrorMessage({ code: "over_email_send_rate_limit" })).toBe(AUTH_ERROR_TOO_MANY);
    expect(authErrorMessage({ status: 429 })).toBe(AUTH_ERROR_TOO_MANY);
    expect(authErrorMessage({ code: "invalid_credentials" })).toBe(AUTH_ERROR_DEFAULT);
    expect(authErrorMessage({ code: "user_already_exists" })).toBe(AUTH_ERROR_DEFAULT);
    expect(authErrorMessage(null)).toBe(AUTH_ERROR_DEFAULT);
  });
});
