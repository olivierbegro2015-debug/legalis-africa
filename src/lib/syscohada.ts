/** Internal SYSCOHADA checklist: the owner chose to keep it for the firm only. Draft to be reviewed by the firm; indicative. */
export const SYSCOHADA_CHECKLIST = [
  {
    title: "Contrôles du mois",
    groups: [
      { title: "Tenue des comptes", items: [
        "Journaux à jour (achats, ventes, banque, caisse, opérations diverses) ; chaque écriture datée et appuyée d’une pièce.",
        "Balance générale équilibrée et conforme au total des journaux.",
      ] },
      { title: "Trésorerie (classe 5)", items: [
        "Rapprochement bancaire de chaque compte (52), écarts expliqués.",
        "Caisse (57) : solde jamais créditeur, contrôle de caisse en fin de mois.",
        "Virements de fonds (58) soldés.",
      ] },
      { title: "Tiers (classe 4)", items: [
        "Fournisseurs (40) : lettrage, soldes débiteurs expliqués.",
        "Clients (41) : lettrage, soldes créditeurs expliqués, créances anciennes signalées.",
        "Personnel (42) et organismes sociaux (43) : rapprochés des états de paie et des déclarations sociales.",
        "État (44) : TVA collectée et déductible rapprochées des déclarations ; retenues à la source reversées.",
        "Débiteurs et créditeurs divers (47) : sommes en attente régularisées ou justifiées.",
      ] },
      { title: "Produits et charges (classes 7 et 6)", items: [
        "Chiffre d’affaires (70) rapproché de la facturation et de la base déclarée en TVA.",
        "Numérotation des factures de vente continue, sans rupture.",
        "Charges appuyées de factures conformes aux exigences fiscales du pays.",
      ] },
      { title: "Immobilisations, stocks, financement (classes 2, 3 et 1)", items: [
        "Acquisitions du mois : facture, date de mise en service, fiche d’immobilisation.",
        "Mouvements de stocks suivis lorsque l’entreprise tient un inventaire permanent.",
        "Emprunts (16) : échéances rapprochées du tableau d’amortissement.",
      ] },
    ],
  },
  {
    title: "Contrôles de clôture annuelle",
    groups: [
      { title: "Clôture", items: [
        "Inventaire physique des stocks et des immobilisations.",
        "Amortissements (28) et provisions calculés et justifiés.",
        "Factures non parvenues (408) et produits à recevoir (418).",
        "Charges (476) et produits (477) constatés d’avance.",
        "États financiers selon le système applicable (système normal ou système minimal de trésorerie) : bilan, compte de résultat, tableau des flux de trésorerie, notes annexes.",
      ] },
    ],
  },
];
