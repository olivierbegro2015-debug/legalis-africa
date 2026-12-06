import { useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { FileText, Paperclip, Send } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { localeOf } from "@/lib/i18n";
import { useLang, useT } from "@/lib/i18n-context";
import { DOCUMENT_BUCKET, documentPath, documentRefusal } from "@/lib/mission-exchange";
import { exchangeOptions } from "@/lib/mission-exchange-queries";
import { recordMissionDocument, sendMissionMessage } from "@/lib/mission-exchange.functions";

/** Messages and documents of one request. `side` is who is looking: the client or the firm. */
export function MissionExchange({
  missionId,
  side,
}: {
  missionId: string;
  side: "client" | "cabinet";
}) {
  const t = useT();
  const lang = useLang();
  const [open, setOpen] = useState(false);
  const [body, setBody] = useState("");
  const fileInput = useRef<HTMLInputElement>(null);
  const qc = useQueryClient();
  const { data, isLoading, isError } = useQuery({ ...exchangeOptions(missionId), enabled: open });
  const refresh = () => qc.invalidateQueries({ queryKey: ["mission-exchange", missionId] });
  const send = useServerFn(sendMissionMessage);
  const record = useServerFn(recordMissionDocument);

  const sendMutation = useMutation({
    mutationFn: () => send({ data: { mission_id: missionId, body } }),
    onSuccess: async () => {
      setBody("");
      await refresh();
    },
    onError: () => toast.error(t("Votre message n’a pas pu être envoyé.")),
  });
  const uploadMutation = useMutation({
    mutationFn: async (file: File) => {
      const refusal = documentRefusal(file);
      if (refusal) throw new Error(refusal);
      const { data: auth } = await supabase.auth.getUser();
      if (!auth.user) throw new Error("Votre session a expiré. Reconnectez-vous.");
      const path = documentPath(auth.user.id, missionId, crypto.randomUUID(), file.name);
      const { error } = await supabase.storage
        .from(DOCUMENT_BUCKET)
        .upload(path, file, { contentType: file.type });
      if (error) throw new Error("Le document n’a pas pu être déposé.");
      await record({
        data: {
          mission_id: missionId,
          file_name: file.name.slice(0, 200),
          storage_path: path,
          size_bytes: file.size,
          content_type: file.type as never,
        },
      });
    },
    onSuccess: async () => {
      await refresh();
      toast.success(t("Document déposé."));
    },
    onError: (e) =>
      toast.error(t(e instanceof Error ? e.message : "Le document n’a pas pu être déposé.")),
  });
  const openMutation = useMutation({
    // The file is fetched with the session itself, so there is no link that works without being signed in.
    mutationFn: async ({ id, tab }: { id: string; name: string; tab: Window | null }) => {
      try {
        const { data: auth } = await supabase.auth.getSession();
        const token = auth.session?.access_token;
        if (!token) throw new Error("Votre session a expiré. Reconnectez-vous.");
        const response = await fetch(`/api/documents/${id}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!response.ok) throw new Error("Le document n’a pas pu être ouvert.");
        return await response.blob();
      } catch (e) {
        tab?.close();
        throw e;
      }
    },
    onSuccess: (blob, { name, tab }) => {
      const url = URL.createObjectURL(blob);
      if (tab) {
        tab.location.href = url;
      } else {
        const a = document.createElement("a");
        a.href = url;
        a.download = name;
        document.body.appendChild(a);
        a.click();
        a.remove();
      }
      setTimeout(() => URL.revokeObjectURL(url), 60_000);
    },
    onError: (e) =>
      toast.error(t(e instanceof Error ? e.message : "Le document n’a pas pu être ouvert.")),
  });
  // PDFs and images open in a tab, opened during the click so the browser allows it; other files are saved.
  const openDocument = (id: string, name: string) => {
    const tab = /\.(pdf|png|jpe?g)$/i.test(name) ? window.open("", "_blank") : null;
    if (tab) tab.opener = null;
    openMutation.mutate({ id, name, tab });
  };

  const when = (iso: string) =>
    new Intl.DateTimeFormat(localeOf(lang), { dateStyle: "short", timeStyle: "short" }).format(
      new Date(iso),
    );

  return (
    <details
      className="mission-exchange"
      onToggle={(e) => setOpen(e.currentTarget.open)}
      data-testid={`exchange-${missionId}`}
    >
      <summary>{t("Messages et documents")}</summary>
      {isLoading ? <p className="exchange-note">{t("Chargement…")}</p> : null}
      {isError ? <p className="exchange-note">{t("Impossible de charger les échanges.")}</p> : null}
      {data ? (
        <div className="exchange-body">
          <h4>{t("Documents")}</h4>
          {data.documents.length === 0 ? (
            <p className="exchange-note">{t("Aucun document déposé.")}</p>
          ) : (
            <ul className="exchange-documents">
              {data.documents.map((d) => (
                <li key={d.id}>
                  <button
                    type="button"
                    onClick={() => openDocument(d.id, d.file_name)}
                    disabled={openMutation.isPending}
                  >
                    <FileText aria-hidden="true" />
                    <span>{d.file_name}</span>
                  </button>
                  <small>{when(d.created_at)}</small>
                </li>
              ))}
            </ul>
          )}
          {side === "client" ? (
            <>
              <input
                ref={fileInput}
                type="file"
                className="sr-only"
                aria-label={t("Choisir un document")}
                accept=".pdf,.jpg,.jpeg,.png,.docx,.xlsx"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  e.target.value = "";
                  if (file) uploadMutation.mutate(file);
                }}
              />
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={uploadMutation.isPending}
                onClick={() => fileInput.current?.click()}
              >
                <Paperclip />
                {t(uploadMutation.isPending ? "Dépôt en cours…" : "Déposer un document")}
              </Button>
              <p className="exchange-note">{t("PDF, Word, Excel, JPG ou PNG, 10 Mo au plus.")}</p>
            </>
          ) : null}

          <h4>{t("Messages")}</h4>
          {data.messages.length === 0 ? (
            <p className="exchange-note">{t("Aucun message pour le moment.")}</p>
          ) : (
            <ul className="exchange-messages">
              {data.messages.map((m) => (
                <li key={m.id} data-mine={m.author_role === side}>
                  <small>
                    {t(m.author_role === "client" ? "Client" : "Cabinet")} · {when(m.created_at)}
                  </small>
                  <p>{m.body}</p>
                </li>
              ))}
            </ul>
          )}
          <form
            className="exchange-form"
            onSubmit={(e) => {
              e.preventDefault();
              if (body.trim()) sendMutation.mutate();
            }}
          >
            <Textarea
              value={body}
              onChange={(e) => setBody(e.target.value)}
              maxLength={4000}
              aria-label={t("Votre message")}
              placeholder={t(side === "client" ? "Écrire au cabinet…" : "Répondre au client…")}
            />
            <Button type="submit" size="sm" disabled={sendMutation.isPending || !body.trim()}>
              <Send />
              {t("Envoyer")}
            </Button>
          </form>
        </div>
      ) : null}
    </details>
  );
}
