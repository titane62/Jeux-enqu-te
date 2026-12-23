// Les enquêtes du jeu. "culprit" est l'id d'un des suspects.
// Ce fichier reste côté serveur : dans "public", les joueurs pourraient lire la solution.
//
// Chaque lieu contient des objets à toucher :
//   - avec "clue"  : un indice. "about" (facultatif) = id du suspect concerné.
//   - avec "empty" : un objet sans intérêt pour l'enquête.
// Les dessins des lieux, objets et suspects sont dans public/scenes.js, sous les mêmes id.
module.exports = [
  {
    id: 'manoir',
    title: 'Le diamant du manoir',
    intro: 'Panne de courant au manoir ! Quand la lumière revient, le diamant a disparu.',
    suspects: [
      { id: 'helene', name: 'Hélène', role: 'Gouvernante' },
      { id: 'paul', name: 'Paul', role: 'Médecin' },
      { id: 'ines', name: 'Inès', role: 'Nièce' },
      { id: 'victor', name: 'Victor', role: 'Antiquaire' }
    ],
    locations: [
      {
        id: 'salon',
        name: 'Salon',
        objects: [
          { id: 'vitrine', name: 'Vitrine', clue: "La serrure n'est pas cassée. Le voleur l'a ouverte avec un outil de précision." },
          { id: 'horloge', name: 'Horloge', clue: "La panne l'a arrêtée à 22 h. C'est l'heure du vol." },
          { id: 'vase', name: 'Vase', empty: 'De jolies fleurs, mais rien de caché dedans.' }
        ]
      },
      {
        id: 'bibliotheque',
        name: 'Bibliothèque',
        objects: [
          { id: 'telephone', name: 'Téléphone', about: 'ines', clue: 'À 22 h, Inès téléphonait ici. Son amie le confirme.' },
          { id: 'catalogue', name: 'Catalogue', clue: "Le voleur a noté le prix du diamant. Il connaît la valeur des objets anciens." },
          { id: 'globe', name: 'Globe', empty: 'Il tourne bien, mais il ne dit rien.' }
        ]
      },
      {
        id: 'jardin',
        name: 'Jardin',
        objects: [
          { id: 'empreintes', name: 'Empreintes', clue: 'Le voleur est passé par là. Il chausse du 43.' },
          { id: 'gant', name: 'Gant', clue: 'Un gant blanc, comme on en porte pour toucher des objets anciens.' },
          { id: 'chat', name: 'Chat', empty: "Il a tout vu, mais il ne parlera pas." }
        ]
      },
      {
        id: 'cuisine',
        name: 'Cuisine',
        objects: [
          { id: 'bougies', name: 'Bougies', about: 'helene', clue: 'Hélène cherchait des bougies avec le cuisinier pendant la panne.' },
          { id: 'chaussures', name: 'Chaussures', about: 'paul', clue: 'Les chaussures de Paul : du 39.' },
          { id: 'gateau', name: 'Gâteau', empty: 'Il a l\'air délicieux. Reste concentré !' }
        ]
      }
    ],
    culprit: 'victor',
    explanation:
      "Hélène et Inès étaient occupées à 22 h. Paul chausse du 39, pas du 43. Le gant et le prix noté trahissent l'antiquaire."
  },
  {
    id: 'theatre',
    title: 'Le manuscrit du théâtre',
    intro: 'Une heure avant le spectacle, le manuscrit de la pièce disparaît du coffre.',
    suspects: [
      { id: 'camille', name: 'Camille', role: 'Metteuse en scène' },
      { id: 'hugo', name: 'Hugo', role: 'Régisseur' },
      { id: 'lea', name: 'Léa', role: 'Comédienne' },
      { id: 'marc', name: 'Marc', role: 'Critique' }
    ],
    locations: [
      {
        id: 'bureau',
        name: 'Bureau',
        objects: [
          { id: 'coffre', name: 'Coffre', clue: 'Il a été ouvert à 18 h 30, avec le bon code.' },
          { id: 'paillette', name: 'Paillette', clue: 'Une paillette rouge, perdue par le voleur.' },
          { id: 'plante', name: 'Plante', empty: 'Elle a surtout besoin d\'eau.' }
        ]
      },
      {
        id: 'loges',
        name: 'Loges',
        objects: [
          { id: 'costume', name: 'Costume', about: 'lea', clue: 'Le costume rouge de Léa. Il manque des paillettes sur la manche.' },
          { id: 'lettre', name: 'Lettre', clue: '« Rendez-moi le premier rôle ! » Elle n\'est pas signée.' },
          { id: 'miroir', name: 'Miroir', empty: 'Tu y vois un excellent détective.' }
        ]
      },
      {
        id: 'scene',
        name: 'Scène',
        objects: [
          { id: 'projecteur', name: 'Projecteur', about: 'hugo', clue: 'Hugo réglait les lumières à 18 h 30. Trois personnes l\'ont vu.' },
          { id: 'pupitre', name: 'Partition', about: 'camille', clue: 'Camille faisait répéter le chœur à 18 h 30.' },
          { id: 'masque', name: 'Masque', empty: 'Un accessoire de la pièce, rien de plus.' }
        ]
      },
      {
        id: 'hall',
        name: 'Hall',
        objects: [
          { id: 'billet', name: 'Billet', about: 'marc', clue: 'Le billet de Marc : entré à 19 h 05, après le vol.' },
          { id: 'carnet', name: "Carnet de l'ouvreuse", clue: '« Vu quelqu\'un en costume de scène sortir du bureau. »' },
          { id: 'parapluie', name: 'Parapluie', empty: 'Il est encore mouillé. Il pleut, voilà tout.' }
        ]
      }
    ],
    culprit: 'lea',
    explanation:
      'Hugo et Camille étaient sur scène, et Marc est arrivé après le vol. La paillette rouge vient du costume de Léa, qui voulait le premier rôle.'
  }
];
