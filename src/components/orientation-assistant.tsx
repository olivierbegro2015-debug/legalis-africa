import { useEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import {
  Conversation,
  ConversationContent,
  ConversationEmptyState,
  ConversationScrollButton,
} from "@/components/ai-elements/conversation";
import { Message, MessageContent, MessageResponse } from "@/components/ai-elements/message";
import {
  PromptInput,
  PromptInputFooter,
  PromptInputSubmit,
  PromptInputTextarea,
} from "@/components/ai-elements/prompt-input";
import { Shimmer } from "@/components/ai-elements/shimmer";
import logo from "@/assets/legalis-logo-rond.png.asset.json";
import {
  MAX_ASSISTANT_CHARS,
  MAX_ASSISTANT_MESSAGES,
  type AssistantMessage,
} from "@/lib/assistant";
import { useLang, useT } from "@/lib/i18n-context";

type Status = "ready" | "submitted" | "streaming" | "error";
const ERROR_MARK = "[[assistant-error]]";

/** One conversation, kept only in this page: leaving the page forgets it. */
export function OrientationAssistant() {
  const t = useT();
  const lang = useLang();
  const [messages, setMessages] = useState<AssistantMessage[]>([]);
  const [status, setStatus] = useState<Status>("ready");
  const [failed, setFailed] = useState(false);
  const stop = useRef<AbortController | null>(null);
  const busy = status === "submitted" || status === "streaming";
  // The assistant is reserved to signed-in clients; the session is only known in the browser.
  const [access, setAccess] = useState<"checking" | "in" | "out">("checking");
  useEffect(() => {
    void supabase.auth.getSession().then(({ data }) => setAccess(data.session ? "in" : "out"));
    const { data } = supabase.auth.onAuthStateChange((_event, session) =>
      setAccess(session ? "in" : "out"),
    );
    return () => data.subscription.unsubscribe();
  }, []);

  const ask = async (text: string) => {
    const question = text.trim().slice(0, MAX_ASSISTANT_CHARS);
    if (!question || busy) return;
    const history: AssistantMessage[] = [...messages, { role: "user", content: question }];
    setMessages(history);
    setFailed(false);
    setStatus("submitted");
    const controller = new AbortController();
    stop.current = controller;
    let answer = "";
    try {
      const { data: auth } = await supabase.auth.getSession();
      const token = auth.session?.access_token;
      if (!token) {
        setAccess("out");
        setStatus("ready");
        return;
      }
      const response = await fetch("/api/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ lang, messages: history.slice(-MAX_ASSISTANT_MESSAGES) }),
        signal: controller.signal,
      });
      if (response.status === 401) {
        setAccess("out");
        setStatus("ready");
        return;
      }
      if (!response.ok || !response.body) throw new Error("unavailable");
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      setStatus("streaming");
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        answer += decoder.decode(value, { stream: true });
        const shown = answer.replace(ERROR_MARK, "").trimEnd();
        setMessages([...history, { role: "assistant", content: shown || "…" }]);
      }
      if (answer.includes(ERROR_MARK) || !answer.trim()) throw new Error("interrupted");
      setStatus("ready");
    } catch {
      // The visitor's own Stop keeps what was written; any other failure is reported.
      if (controller.signal.aborted) setStatus("ready");
      else {
        setFailed(true);
        setStatus("error");
      }
    }
  };

  const suggestions = [
    "Je veux créer une société en Côte d’Ivoire.",
    "J’ai un contrat à faire relire.",
    "Je cherche quelqu’un pour tenir ma comptabilité.",
  ];

  if (access !== "in") {
    return (
      <div className="assistant assistant-gate">
        <img src={logo.url} alt="" className="assistant-mark" />
        <h2>{t("Assistant d’orientation LEGALIS AFRICA")}</h2>
        {access === "out" ? (
          <>
            <p>{t("L’assistant d’orientation est réservé aux clients connectés. Connectez-vous ou créez votre compte pour poser votre question.")}</p>
            <Button asChild>
              <Link to="/auth">{t("Se connecter ou créer un compte")}</Link>
            </Button>
          </>
        ) : (
          <p role="status">{t("Vérification de votre connexion…")}</p>
        )}
      </div>
    );
  }

  return (
    <div className="assistant">
      <Conversation className="assistant-transcript">
        <ConversationContent>
          {messages.length === 0 ? (
            <ConversationEmptyState
              icon={<img src={logo.url} alt="" className="assistant-mark" />}
              title={t("Assistant d’orientation LEGALIS AFRICA")}
              description={t(
                "Décrivez votre besoin en quelques mots : je vous indique la prestation du cabinet qui correspond.",
              )}
            />
          ) : (
            messages.map((m, i) => (
              <Message from={m.role} key={i}>
                <MessageContent>
                  {m.role === "assistant" ? (
                    <MessageResponse>{m.content}</MessageResponse>
                  ) : (
                    m.content
                  )}
                </MessageContent>
              </Message>
            ))
          )}
          {status === "submitted" ? <Shimmer>{t("Recherche de la prestation adaptée…")}</Shimmer> : null}
          {failed ? (
            <p className="assistant-error" role="alert">
              {t("L’assistant n’a pas pu répondre. Réessayez, ou écrivez directement au cabinet.")}
            </p>
          ) : null}
        </ConversationContent>
        <ConversationScrollButton />
      </Conversation>
      {messages.length === 0 ? (
        <div className="assistant-suggestions">
          {suggestions.map((s) => (
            <button type="button" key={s} onClick={() => void ask(t(s))}>
              {t(s)}
            </button>
          ))}
        </div>
      ) : null}
      <PromptInput onSubmit={(message) => void ask(message.text)}>
        <PromptInputTextarea
          placeholder={t("Décrivez votre besoin…")}
          aria-label={t("Votre message")}
          maxLength={MAX_ASSISTANT_CHARS}
        />
        <PromptInputFooter className="justify-end">
          <PromptInputSubmit
            status={status}
            onStop={() => stop.current?.abort()}
            aria-label={t(busy ? "Arrêter la réponse" : "Envoyer")}
          />
        </PromptInputFooter>
      </PromptInput>
      <p className="assistant-note">
        {t(
          "Cet assistant oriente vers les prestations du cabinet. Il ne donne pas d’avis juridique, fiscal ou comptable, et la conversation n’est pas conservée.",
        )}
      </p>
    </div>
  );
}
