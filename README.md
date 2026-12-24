# Plié et Plume

Petite application web de danse classique, installable sur iPhone et iPad (portrait et paysage) et utilisable hors ligne.

Adresse : https://valentin120809.github.io/plie-et-plume/

## Fichiers
- `index.html`, `style.css`, `app.js` : les écrans
- `bonhomme.js` : la petite danseuse animée (squelette 3D vu de face ou de profil, 28 pas), avec les muscles en couleur
- `muscles.js` : la liste des muscles (nom, emplacement, couleur)
- `metronome.js` : le métronome (2/4, 3/4, 4/4, tempo) et le compte à voix haute de 1 à 8
- `seances.js` : le catalogue des exercices, les séances toutes prêtes et le questionnaire qui crée une séance
- `seance.js` : le minuteur et la séance guidée (la séance choisie), annonces à voix haute, réglages des séances (bips, écran, notification)
- `seances-ui.js` : choisir une séance, créer ou modifier la sienne (gardée sur le téléphone), le questionnaire
- `enchainements.js` : ce que dit la voix et ce que montre la danseuse, temps par temps
- `flammes.js` : les flammes, l'objectif de la semaine, le déglaçage et le calendrier
- `carnet.js` : le quiz en images et la trousse de danse
- `voix/` : les voix de l'appli, un fichier par voix avec tous les mots dits pendant les séances (voir `LICENCES-VOIX.txt`)
- `outils-voix/` : fabrique les fichiers de `voix/` (à refaire si un texte dit à voix haute change)
- `sauvegarde.js` : sauvegarder et récupérer ses données (fichier JSON), rappel sur l'accueil
- `miroir.js` : le miroir (caméra), la grille d'alignement, le tracé de lignes et d'angles
- `vocabulaire.js` : le vocabulaire (lexique avec recherche), le quiz « Teste-toi » et le pas du jour de l'accueil
- `sw.js` : fonctionnement hors ligne (augmenter `VERSION` à chaque mise à jour)
- `manifest.webmanifest` : installation sur l'écran d'accueil
- `logo-*.svg`, `icone-*.png`, `ballerine.svg`, `noeud.svg` : dessins
- `*.woff2` : polices (voir `LICENCES-POLICES.txt`)
