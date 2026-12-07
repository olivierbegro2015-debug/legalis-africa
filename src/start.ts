import { createStart, createCsrfMiddleware, createMiddleware } from "@tanstack/react-start";

import { renderErrorPage } from "./lib/error-page";
import { attachSupabaseAuth } from "@/integrations/supabase/auth-attacher";

const errorMiddleware = createMiddleware().server(async ({ next, request, handlerType }) => {
  // Email routes authenticate themselves and must pass through untouched.
  if (new URL(request.url).pathname.startsWith("/lovable/")) return next();
  const started = Date.now();
  try {
    const result = await next();
    // Server-function failures are journalised by functionErrorLogger, which knows the function.
    if (handlerType !== "serverFn" && result.response.status >= 500) {
      const { reportFailure } = await import("@/lib/ops-log.server");
      await reportFailure(request, { event: "request.error_response", status: result.response.status, durationMs: Date.now() - started });
    }
    return result;
  } catch (error) {
    if (error != null && typeof error === "object" && "statusCode" in error) {
      throw error;
    }
    const { reportFailure } = await import("@/lib/ops-log.server");
    await reportFailure(request, { event: "request.crashed", status: 500, error, durationMs: Date.now() - started });
    return new Response(renderErrorPage(), {
      status: 500,
      headers: { "content-type": "text/html; charset=utf-8" },
    });
  }
});

// Journalises every server-function failure with the function's name, then lets it through unchanged.
const functionErrorLogger = createMiddleware({ type: "function" }).server(async ({ next, serverFnMeta }) => {
  const started = Date.now();
  try {
    return await next();
  } catch (error) {
    if (error instanceof Error) {
      const [{ reportFailure }, { getRequest }] = await Promise.all([
        import("@/lib/ops-log.server"),
        import("@tanstack/react-start/server"),
      ]);
      await reportFailure(getRequest(), {
        event: "server_function.failed",
        error,
        serverFunction: serverFnMeta.name || serverFnMeta.id,
        durationMs: Date.now() - started,
      });
    }
    throw error;
  }
});

// Start installs this automatically when src/start.ts is absent; defining the
// file opts out, so re-add it explicitly to keep server functions protected
// from cross-site requests.
const csrfMiddleware = createCsrfMiddleware({
  filter: (ctx) => ctx.handlerType === "serverFn",
});

// requestMiddleware runs on every request; functionMiddleware only on server functions, where
// client sendContext is unvalidated input. Append to these arrays, never replace them.
// Enabling Lovable Cloud adds functionMiddleware: [functionErrorLogger, attachSupabaseAuth], the bearer token that
// requireSupabaseAuth server functions need. Add it by hand only if Lovable Cloud or a
// user-managed Supabase project is connected, no middleware here sets Authorization, and the
// project did not intentionally replace it.
export const startInstance = createStart(() => ({
  functionMiddleware: [functionErrorLogger, attachSupabaseAuth],
  requestMiddleware: [errorMiddleware, csrfMiddleware],
}));
