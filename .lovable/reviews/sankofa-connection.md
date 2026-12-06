# Synchronisation SANKOFA ONE — état vérifié

- Projet source identifié et audité en lecture seule ; aucune modification de SANKOFA ONE.
- Interface publique active : `https://www.sankofaone.com/api/public/v1/health`, version `2026-11-11`.
- Contrat disponible : `/api/public/v1/openapi.json`.
- Authentification partenaire : clé dédiée via `Authorization: Bearer` ou `X-Api-Key`.
- Lecture des entreprises : permission `dossiers:read` et accord actif du dirigeant par entreprise.
- Documents : métadonnées uniquement, permission `documents:read` distincte ; aucun fichier confidentiel n’est renvoyé.
- Notifications : signatures et vérification de l’accord au moment de l’envoi ; idempotence à prévoir côté LEGALIS.
- Une clé globale partenaire ne prouve pas qu’un client LEGALIS représente une entreprise : une liaison d’identité autorisée doit être validée côté serveur avant d’exposer des données.

## Encore nécessaire

1. Accès partenaire LEGALIS AFRICA approuvé et convention référencée dans SANKOFA ONE.
2. Clé partenaire fournie par le formulaire sécurisé de connexion Lovable, jamais dans la conversation.
3. Correspondance des identités et autorisations explicites des dirigeants.
4. Réception d’événements signés, déduplication, réconciliation et tests de révocation après connexion.

L’accès au site et son état de disponibilité ne sont pas une synchronisation de données. Celle-ci reste inactive jusqu’à validation de ces conditions.
