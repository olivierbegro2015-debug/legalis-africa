import { createFileRoute } from "@tanstack/react-router";
export const Route = createFileRoute("/api/public/sankofa/openapi")({
  server: {
    handlers: {
      GET: () =>
        Response.json({
          openapi: "3.1.0",
          info: {
            title: "LEGALIS AFRICA — réception SANKOFA ONE",
            version: "1.0.0",
            description:
              "Réception de métadonnées signées ; aucun dossier synchronisé sans correspondance et accord validés.",
          },
          paths: {
            "/api/public/sankofa/health": {
              get: {
                summary: "État public de la liaison",
                responses: {
                  "200": { description: "État de configuration, sans données personnelles" },
                },
              },
            },
            "/api/public/sankofa/webhook": {
              post: {
                summary: "Recevoir une notification signée SANKOFA ONE",
                parameters: [
                  {
                    name: "X-Sankofa-Timestamp",
                    in: "header",
                    required: true,
                    schema: { type: "string" },
                  },
                  {
                    name: "X-Sankofa-Signature",
                    in: "header",
                    required: true,
                    schema: { type: "string" },
                    description: "v1=<HMAC-SHA256 du timestamp.body> ; fenêtre de 300 secondes",
                  },
                  {
                    name: "X-Sankofa-Delivery",
                    in: "header",
                    required: true,
                    schema: { type: "string", format: "uuid" },
                  },
                  {
                    name: "X-Sankofa-Event",
                    in: "header",
                    required: true,
                    schema: { type: "string" },
                  },
                ],
                requestBody: {
                  required: true,
                  content: {
                    "application/json": {
                      schema: {
                        type: "object",
                        additionalProperties: false,
                        required: [
                          "id",
                          "event",
                          "businessId",
                          "targetId",
                          "occurredAt",
                          "apiVersion",
                        ],
                        properties: {
                          id: { type: "string", format: "uuid" },
                          event: {
                            enum: [
                              "dossier.updated",
                              "document.created",
                              "document.signed",
                              "formalization.event",
                              "grant.revoked",
                            ],
                          },
                          businessId: { type: "string", format: "uuid" },
                          targetId: { type: ["string", "null"], maxLength: 180 },
                          occurredAt: { type: "string", format: "date-time" },
                          apiVersion: { const: "2026-11-11" },
                        },
                      },
                    },
                  },
                },
                responses: {
                  "200": { description: "Notification déjà reçue" },
                  "202": { description: "Notification enregistrée, synchronisation non active" },
                  "400": { description: "Notification invalide" },
                  "401": { description: "Signature invalide ou expirée" },
                  "503": { description: "Secret partagé non configuré" },
                },
              },
            },
          },
        }),
    },
  },
});
