// Step-by-step tutorials shown on /aide and reused by the downloadable guide. French is the reference text.
export const TUTORIALS = [
  {
    id: "compte",
    to: "/auth",
    title: "Créer votre compte et vous connecter",
    steps: [
      "Ouvrez « LEGALIS CLIENT 360 » depuis le site, puis choisissez de créer un compte.",
      "Inscrivez-vous avec votre adresse e-mail et un mot de passe, ou continuez avec Google ou Lovable.",
      "Confirmez votre adresse depuis l’e-mail reçu, puis connectez-vous.",
      "Complétez votre profil : il préremplit ensuite vos demandes.",
    ],
  },
  {
    id: "demande",
    to: "/contact",
    title: "Demander une mission ou une consultation en ligne",
    steps: [
      "Choisissez une prestation dans « Services », ou ouvrez directement la page « Contact ».",
      "Décrivez votre besoin ; pour une consultation, proposez une date, une heure et le mode souhaité (visio ou téléphone).",
      "Envoyez la demande : elle reçoit une référence et apparaît dans votre espace client.",
      "Le cabinet la qualifie et confirme le rendez-vous ; tant qu’elle est « à qualifier », vous pouvez encore la modifier ou l’annuler.",
    ],
  },
  {
    id: "suivi",
    to: "/espace-client",
    title: "Suivre un dossier, échanger et déposer des documents",
    steps: [
      "Dans votre espace client, ouvrez la demande concernée pour voir son état et son historique.",
      "Écrivez au cabinet dans la messagerie de la demande.",
      "Déposez vos pièces (PDF, JPG, PNG, DOCX ou XLSX, 10 Mo au plus) : elles restent privées.",
    ],
  },
  {
    id: "contrats",
    to: "/contrats",
    title: "Tenir votre registre de contrats",
    steps: [
      "Ouvrez « Contrats » depuis votre espace client et ajoutez un contrat avec ses dates.",
      "Le site calcule seul l’échéance et le préavis, et vous alerte avant la date limite.",
      "Déposez le contrat signé (PDF, JPG ou PNG) et, si vous le souhaitez, signez-le en ligne après une double confirmation.",
      "Demandez une analyse au cabinet : la demande est préremplie.",
    ],
  },
  {
    id: "fiscalis",
    to: "/fiscalis-360",
    title: "Suivre vos échéances fiscales avec FISCALIS 360",
    steps: [
      "Ouvrez « FISCALIS 360 » depuis votre espace client et ajoutez chaque obligation avec sa périodicité et son jour limite.",
      "Le site calcule seul les prochaines échéances et vous alerte dans votre tableau de bord avant la date.",
      "Déposez vos déclarations et quittances dans le dossier de pièces fiscales, puis marquez l’échéance comme déclarée.",
      "Le cabinet contrôle les pièces et marque la déclaration comme vérifiée.",
    ],
  },
  {
    id: "gouvernance",
    to: "/gouvernance",
    title: "Préparer une assemblée ou une décision",
    steps: [
      "Ouvrez « Décisions » depuis votre espace client et ajoutez la réunion : date, heure, lieu et ordre du jour.",
      "Recevez le projet de convocation par e-mail, à l’adresse de votre compte, puis transmettez-le aux personnes convoquées.",
      "Remplissez la feuille de présence et les résolutions avec leurs votes.",
      "Téléchargez le projet de procès-verbal : il reste à faire valider avant signature.",
    ],
  },
  {
    id: "diagnostic",
    to: "/diagnostic",
    title: "Estimer votre besoin avec le diagnostic",
    steps: [
      "Ouvrez « Audit & diagnostic » et répondez aux questions sur votre entreprise.",
      "Vous obtenez une estimation indicative et les prestations conseillées.",
      "Contactez ensuite le cabinet pour confirmer le devis.",
    ],
  },
  {
    id: "partenaire",
    to: "/partenaires",
    title: "Recommander un client en tant que partenaire",
    steps: [
      "Depuis « Espace partenaires », déposez votre demande d’accès.",
      "Le cabinet l’étudie ; vous êtes prévenu par e-mail lorsqu’elle est acceptée.",
      "Recommandez ensuite un client avec son accord explicite et suivez l’état de chaque recommandation.",
    ],
  },
  {
    id: "partout",
    to: "/",
    title: "Utiliser le site partout",
    steps: [
      "Le site fonctionne sur téléphone, tablette et ordinateur, sans rien télécharger.",
      "Sur téléphone, ajoutez-le à l’écran d’accueil depuis le menu de votre navigateur pour l’ouvrir comme une application.",
      "Changez de langue à tout moment : français, anglais, portugais, espagnol ou arabe.",
    ],
  },
] as const;
