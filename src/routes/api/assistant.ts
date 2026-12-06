import { createFileRoute } from "@tanstack/react-router";
import { GatewayError, streamResponse } from "@lovable.dev/ai-gateway";
import { assistantInput, assistantRequest } from "@/lib/assistant";
import { assistantInstructions } from "@/lib/assistant.server";
import { signedInUserId } from "@/lib/request-auth.server";

// Called only by the assistant page of this site, for signed-in clients. Nothing is stored: the conversation lives
// in the visitor's page and is sent back, bounded, with each question.
export const Route = createFileRoute("/api/assistant")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        // Each answer has a cost: only a signed-in client may ask.
        if (!(await signedInUserId(request))) return new Response("Connexion requise.", { status: 401 });
        const parsed = assistantRequest.safeParse(await request.json().catch(() => null));
        if (!parsed.success) return new Response("Demande invalide.", { status: 400 });
        const { lang, messages } = parsed.data;
        let stream: Awaited<ReturnType<typeof streamResponse>>;
        try {
          stream = await streamResponse({
            model: "openai/gpt-6-astra",
            instructions: assistantInstructions(lang),
            input: assistantInput(messages),
          });
        } catch (error) {
          if (error instanceof GatewayError) {
            console.error("assistant failed", error.code, error.httpStatus, error.ids);
            return new Response("Assistant indisponible.", { status: 503 });
          }
          throw error;
        }
        const encoder = new TextEncoder();
        const body = new ReadableStream<Uint8Array>({
          async start(controller) {
            try {
              for await (const event of stream) {
                if (event.type === "response.output_text.delta") {
                  controller.enqueue(encoder.encode(event.delta));
                }
              }
            } catch (error) {
              if (error instanceof GatewayError) {
                console.error("assistant stream failed", error.code, error.httpStatus, error.ids);
              } else {
                console.error("assistant stream failed", error);
              }
              // Headers are already sent: end the answer with a marker the page recognises.
              controller.enqueue(encoder.encode("\n\n[[assistant-error]]"));
            }
            controller.close();
          },
        });
        return new Response(body, {
          headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" },
        });
      },
    },
  },
});
