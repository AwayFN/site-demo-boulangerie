# Site démo boulangerie 🥖

**Un site de démonstration pour boulangeries, pâtisseries et commerces gourmands, modifiable entièrement sans code.**
Tu le montres au commerçant sur ton téléphone, ta tablette ou ton ordinateur, à ses couleurs et avec ses produits.
Un panneau caché permet de tout changer en direct, et un mode présentation le fait disparaître complètement.

## 👀 Voir le site en ligne

[![Ouvrir le site](https://img.shields.io/badge/Ouvrir-le%20site%20en%20ligne-A63D2A?style=for-the-badge&logo=googlechrome&logoColor=white)](https://awayfn.github.io/site-demo-boulangerie/)

**Lien :** https://awayfn.github.io/site-demo-boulangerie/

**Dernière version : 2.5, du 19/12/2026.** Le lien, le QR code et le bouton de téléchargement donnent toujours la dernière version.
Une page déjà ouverte sur un téléphone se met à jour toute seule.

Scanne ce QR code avec l'appareil photo d'un téléphone pour l'ouvrir :

<img src="qr-code.svg" alt="QR code vers le site de démonstration" width="220">

## ⬇️ Télécharger (1 clic, téléphone et PC)

[![Télécharger le site](https://img.shields.io/badge/T%C3%A9l%C3%A9charger-le%20site%20(ZIP)-1D1A17?style=for-the-badge&logo=files&logoColor=white)](https://github.com/AwayFN/site-demo-boulangerie/archive/refs/heads/main.zip)

- **Sur PC (Windows) :** décompresse le ZIP (clic droit, **Extraire tout**), puis **double-clique sur `Ouvrir le site.html`**.
  Rien à installer, pas de serveur, et le site marche même sans Internet.
- **Sur téléphone (Android ou iPhone) :** le plus simple est d'ouvrir le **site en ligne** (lien ou QR code ci-dessus).
  Le ZIP sert à garder une copie complète ou à la passer sur un ordinateur.

Toutes les versions, avec ce qui a changé : https://github.com/AwayFN/site-demo-boulangerie/releases

## 🛠️ Ouvrir le panneau de réglages

1. Touche le **bouton rond** en bas à droite (sur ordinateur, il est écrit **Réglages**).
2. Choisis une rubrique : Identité, Couleurs et style, Animations, Photos et vidéo, Textes, Annonces, Catégories,
   Produits, Services, Avis, Infos pratiques, Réseaux et liens, Sections, Mes commerces, Aperçu et présentation.
3. Chaque changement **s'affiche tout de suite** sur le site et **s'enregistre tout seul** sur l'appareil.

Sur téléphone, le panneau s'ouvre en bas de l'écran (la flèche l'agrandit) ; sur ordinateur, il s'ouvre à droite.
Le bouton **Aperçu** montre le site comme sur un petit Android, un iPhone, un grand téléphone, une tablette ou un ordinateur.

Une information laissée vide **disparaît proprement** : pas de trou, pas d'icône vide, pas de section vide.
Un nom, une grande photo, quelques produits, une adresse, un téléphone et des horaires suffisent pour un beau site.

## 🎬 Mode présentation (pour montrer au commerçant)

- Dans le panneau, touche **Présenter** (en haut). Le panneau et le bouton disparaissent complètement :
  le commerçant ne voit que son site. Le mode reste actif même si on ferme et rouvre la page.
- Ou ouvre directement **`Ouvrir en mode présentation.html`**.
- **Pour revenir aux réglages :** touche **5 fois rapidement** la ligne **« © … »** tout en bas du site,
  ou tape le mot **panneau** au clavier.

## 🏪 Enregistrer et changer de commerce

Rubrique **Mes commerces** :

- **Nouveau commerce** : choisis le type (boulangerie, pâtisserie, chocolaterie, glacier, salon de thé…) et le nom.
  Les couleurs, les animations et les catégories conseillées pour ce type sont proposées.
- **Changer de commerce en 1 clic** : le menu en haut du panneau, ou le bouton **Ouvrir**.
- **Dupliquer**, **Renommer**, **Supprimer** (un 2ᵉ clic confirme la suppression).
- **Réinitialiser les 3 exemples** remet « Maison Brindille » (complet), « Sucre Glace » (pâtisserie, palette sombre)
  et « Boulangerie du Marché » (presque vide) comme au départ, sans toucher à tes autres commerces.

Les commerces sont enregistrés **dans le navigateur de l'appareil** : ils restent après la fermeture, mais ne passent pas
tout seuls d'un appareil à l'autre. Pour ça, il y a l'export.

## 📤 Exporter et importer (changer d'appareil)

1. Sur le premier appareil : **Mes commerces → Exporter ce commerce**. Un fichier `commerce-nom-du-commerce.json` est créé.
   Il contient **tout** : textes, prix, photos, couleurs, polices, animations, horaires.
   Sur téléphone, **Partager le fichier…** l'envoie par message ou par e-mail.
2. Sur l'autre appareil : **Mes commerces → Importer un commerce**, puis choisis le fichier.
   Si le commerce existe déjà, tu choisis **Remplacer par le fichier** ou **Garder les deux**.

## 🎨 Les couleurs (palette fermée)

Tout le site utilise **une seule palette**, réglée dans **Couleurs et style** : tu choisis 4 couleurs (fond, surface,
texte, accent). Le texte posé sur l'accent (noir ou blanc) et les bordures se calculent tout seuls pour rester lisibles.
Il n'y a aucune autre couleur dans le site.

- **6 palettes prêtes** : Classique, Moderne (sombre), Sauge, Chocolat (sombre), Bordeaux, Ardoise.
- **L'accent reste rare** : bouton Appeler, pastilles, badges, jour d'aujourd'hui dans les horaires.
  Changer l'accent change tout le site d'un coup.
- Ouvert, Fermé et Congés s'affichent dans la palette (fond, bordure, icône et texte), sans vert ni rose.

## 🎞️ Les 4 packs d'animation

| Pack | L'ambiance |
|---|---|
| **Énergique** | effet waouh : le produit arrive en tournant, les lettres rebondissent |
| **Luxe pâtisserie** | raffiné : le produit sort du flou, les lettres glissent lentement |
| **Artisanal doux** | chaleureux : le produit se pose avec un petit rebond |
| **Minimal premium** | sobre : fondus rapides et propres |

Les animations se jouent à l'arrivée et au défilement, puis le site reste calme : **rien ne bouge tout seul en boucle**.

Pour chaque pack : intensité (faible, normale, forte), vitesse, et un interrupteur pour l'accueil, les titres,
les produits, la galerie et les boutons. Si le téléphone du visiteur demande moins d'animations, le site devient calme
sans rien perdre ; le visiteur peut aussi toucher **Réduire les animations** en bas de page.

## 🥖 Le produit vedette

Au défilement, la croûte s'ouvre en deux et découvre la mie. Dans l'exemple, c'est la **baguette de tradition**.
Tout se règle dans **Textes → Le produit vedette** : titre, phrases, points forts et les 2 photos (la croûte, la mie).
Titre vide : cette partie ne s'affiche pas.

## 📱 Pensé d'abord pour le téléphone

- **Appeler**, **La carte** et **Itinéraire** sont visibles dès l'arrivée, dans une barre en bas de l'écran.
  Un espace est gardé sous la page : la barre ne cache jamais rien, et l'adresse reste visible tout en bas.
- La vitrine de l'accueil se fait glisser au doigt, les catégories passent sur deux lignes ; rien ne dépend du survol de la souris.
- Pas de défilement de côté, pas de texte coupé, gros boutons faciles à toucher.

## ℹ️ Bon à savoir

- Les trois commerces d'exemple sont **fictifs** : noms, adresses, téléphones (numéros réservés à la fiction),
  prix et avis sont des exemples. Le bas du site l'indique (« Site de démonstration : commerce fictif »),
  une ligne qui se décoche dans **Textes** et qui se cache toute seule en mode présentation.
- Pour un vrai commerce, n'écris que de **vrais** avis, de vraies notes et de vrais chiffres, et remplis les **mentions légales**.
- **Photos et films d'exemple :** Pexels et Unsplash (licences gratuites). **Polices intégrées :** Archivo et Bodoni Moda (licence SIL Open Font,
  voir `polices/LICENCE.txt`). Les autres polices viennent de Bunny Fonts quand Internet est là ; sinon une police proche s'affiche.
- Rien n'est envoyé sur Internet : les commerces restent dans le navigateur de l'appareil.

## 📁 Le dossier

| Fichier | Rôle |
|---|---|
| `Ouvrir le site.html` | ouvre le site en 1 double-clic |
| `Ouvrir en mode présentation.html` | ouvre le site sans panneau ni bouton |
| `index.html` | la page du site |
| `css/`, `js/` | l'apparence, les animations, le panneau et l'enregistrement |
| `images/produits/` | les produits sans fond de l'accueil |
| `images/demo/` | les photos de la carte et de la galerie |
| `images/film/` | les films qui avancent quand on défile |
| `polices/` | les polices intégrées et leur licence |
| `qr-code.svg` | le QR code vers le site en ligne |
