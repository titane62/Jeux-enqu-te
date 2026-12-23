// Les enquêtes du jeu. Pour en ajouter une, copie un bloc { ... } et modifie-le.
// "culprit" doit être l'id d'un des suspects. Ce fichier reste côté serveur :
// ne le mets pas dans "public", sinon les joueurs pourraient lire la solution.
module.exports = [
  {
    title: 'Le diamant du manoir Valombre',
    intro:
      "Pendant une réception, une panne de courant plonge le manoir dans le noir. Quand la lumière revient, le diamant de la famille a disparu de sa vitrine.",
    suspects: [
      { id: 'helene', name: 'Hélène Vasseur', role: 'Gouvernante' },
      { id: 'paul', name: 'Dr Paul Marchand', role: 'Médecin de famille' },
      { id: 'ines', name: 'Inès Caron', role: 'Nièce du propriétaire' },
      { id: 'victor', name: 'Victor Lenoir', role: 'Antiquaire' }
    ],
    locations: [
      {
        id: 'salon',
        name: 'Salon',
        clues: [
          'Le vol a eu lieu entre 22 h et 22 h 15, pendant la panne de courant.',
          "La vitrine n'a pas été cassée : la serrure a été ouverte avec un outil de précision."
        ]
      },
      {
        id: 'bibliotheque',
        name: 'Bibliothèque',
        clues: [
          "Inès était au téléphone fixe de la bibliothèque de 21 h 55 à 22 h 20. Son interlocuteur le confirme.",
          'Un catalogue de ventes est ouvert à la page du diamant, avec un prix de revente noté au crayon.'
        ]
      },
      {
        id: 'jardin',
        name: 'Jardin',
        clues: [
          'Des empreintes de chaussures, pointure 43, partent de la fenêtre du salon.',
          'Un gant de coton blanc est tombé dans la haie. On en porte pour manipuler des objets anciens.'
        ]
      },
      {
        id: 'cuisine',
        name: 'Cuisine',
        clues: [
          'Hélène et le cuisinier ont cherché des bougies ensemble pendant toute la panne.',
          'Les chaussures du Dr Marchand sèchent près du four : pointure 39.'
        ]
      }
    ],
    culprit: 'victor',
    explanation:
      "Hélène et Inès ont un alibi, et le Dr Marchand chausse du 39 alors que les empreintes sont du 43. Le gant, l'outil et le prix de revente désignent l'antiquaire, Victor Lenoir."
  },
  {
    title: 'Le manuscrit du théâtre Mirabeau',
    intro:
      "À une heure de la première, le manuscrit original de la pièce s'est volatilisé du coffre du directeur.",
    suspects: [
      { id: 'camille', name: 'Camille Roy', role: 'Metteuse en scène' },
      { id: 'hugo', name: 'Hugo Petit', role: 'Régisseur' },
      { id: 'lea', name: 'Léa Fontaine', role: 'Comédienne' },
      { id: 'marc', name: 'Marc Dubois', role: 'Critique' }
    ],
    locations: [
      {
        id: 'bureau',
        name: 'Bureau du directeur',
        clues: [
          'Le coffre a été ouvert avec son code entre 18 h 15 et 18 h 45.',
          'Une paillette rouge est coincée dans la charnière du coffre.'
        ]
      },
      {
        id: 'loges',
        name: 'Loges',
        clues: [
          'Il manque des paillettes rouges sur la manche du costume de Léa.',
          'Un brouillon de lettre dit : « Rendez-moi le premier rôle, ou la pièce ne se jouera pas. »'
        ]
      },
      {
        id: 'scene',
        name: 'Scène',
        clues: [
          'Trois techniciens ont vu Hugo régler les projecteurs de 18 h à 19 h, sans interruption.',
          'Camille a fait répéter le final au chœur de 18 h à 18 h 50.'
        ]
      },
      {
        id: 'hall',
        name: 'Hall',
        clues: [
          "Le billet de Marc a été scanné à 19 h 05. Personne ne l'a vu avant.",
          "Vers 18 h 40, l'ouvreuse a aperçu une silhouette en costume de scène sortir du couloir du bureau."
        ]
      }
    ],
    culprit: 'lea',
    explanation:
      "Camille et Hugo étaient sur scène, et Marc n'était pas encore arrivé. La paillette du coffre vient du costume de Léa Fontaine, qui voulait récupérer le premier rôle."
  }
];
