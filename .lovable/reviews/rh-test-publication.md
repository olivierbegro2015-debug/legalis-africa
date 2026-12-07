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

Le parcours connecté a été testé sur l’aperçu, pas sur le site publié. L’isolation entre deux comptes clients distincts n’a pas été rejouée dans cet essai ; le retrait du rattachement et le refus anonyme ont été vérifiés.