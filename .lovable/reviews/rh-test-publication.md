# Vérification RH client — 7 décembre 2026

## Essais sur l’aperçu

Compte temporaire d’essai, salarié fictif et image PNG sans données personnelles ; aucun client réel utilisé.

- Dépôt cabinet par le formulaire : salarié et document enregistrés.
- Après retrait du rôle cabinet : accès depuis « Documents RH » dans l’espace client, salarié et document visibles.
- Ouverture par le bouton : réponse 200, contenu PNG vérifié et image ouverte dans un nouvel onglet.
- Réponse privée non conservée en cache : `private, no-store`.
- Pas de contrôle de dépôt ni modification dans la page client.
- Page cabinet : accès réservé, refusé au client.
- Document sans connexion : 401.
- Après retrait du rattachement : salarié absent de la page client et ancienne adresse du fichier refusée (404).
- Affichage à 390 pixels : pas de débordement horizontal.
- Aucune erreur JavaScript de page pendant le parcours réussi.
- Ouvertures inscrites au journal d’audit.
- Tests RH existants : 5 réussis sur 5.
- Contrôle de sécurité rapide : aucun problème relevé ; il ne remplace pas une analyse approfondie du code.

## Nettoyage et limites

Salarié fictif, fiche documentaire, entreprise d’essai et rôle temporaire supprimés. Les traces d’audit sont conservées.

L’image fictive reste dans le stockage privé : la protection append-only refuse sa suppression. Elle n’a plus de fiche documentaire ni de rattachement et ne peut plus être ouverte par l’application. Aucun droit n’a été assoupli pour la retirer.

## Confirmation sur le site publié

Le 7 décembre 2026, après la publication, le parcours a été rejoué sur `https://legalisafrica1.com` avec un nouveau compte client temporaire, sans rôle cabinet. Les fiches fictives ont réutilisé le fichier d’essai privé existant, sans téléverser un nouveau fichier ni utiliser de document réel.

- Depuis l’espace client, le lien « Documents RH » ouvre `/salaries`.
- Le salarié et le document fictifs rattachés au compte sont visibles.
- Le bouton ouvre l’image dans un nouvel onglet : réponse 200, signature PNG vérifiée, cache privé désactivé.
- Aucun contrôle de dépôt sur la page client ; la page cabinet refuse l’accès.
- Ouverture sans connexion refusée (401).
- Téléphone 390 px : pas de débordement horizontal.
- Aucune erreur JavaScript de page pendant le parcours.
- Une ouverture tracée au journal d’audit.
- Salarié et fiche documentaire fictifs supprimés après l’essai ; absence des fiches confirmée en base.

L’isolation entre deux comptes clients distincts n’a pas été rejouée dans ces essais ; le retrait du rattachement a été vérifié sur l’aperçu et le refus anonyme sur les deux sites.