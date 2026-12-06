import { createServerFn } from "@tanstack/react-start";
export const getSankofaAvailability = createServerFn({ method: "GET" }).handler(async () => {
  try {
    const response = await fetch("https://www.sankofaone.com/api/public/v1/health", {
      signal: AbortSignal.timeout(6000),
      headers: { Accept: "application/json" },
    });
    if (!response.ok) return { available: false };
    const body: unknown = await response.json();
    return {
      available: typeof body === "object" && body !== null && "ok" in body && body.ok === true,
    };
  } catch {
    return { available: false };
  }
});
