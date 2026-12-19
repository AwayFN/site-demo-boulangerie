/* Données de base : types de commerces, thèmes, polices, packs d'animation, films, modèles et 3 commerces d'exemple. */
(function () {
  'use strict';
  var u = BD.u;
  BD.FORMAT = 'site-demo-boulangerie';
  BD.VERSION = 3;
  // Édition des commerces d'exemple : à augmenter quand leurs textes ou leurs photos changent.
  BD.EDITION_EXEMPLES = 8;
  // Version des photos fournies : à augmenter quand une photo est remplacée sous le même nom.
  BD.VERSION_PHOTOS = '2.5';
  BD.ADRESSE_EN_LIGNE = 'https://awayfn.github.io/site-demo-boulangerie/';

  /* ---------- Types de commerces ---------- */
  BD.TYPES = [
    { id: 'boulangerie', nom: 'Boulangerie', cats: ['Pains', 'Pains spéciaux', 'Viennoiseries', 'Snacking'], theme: 'classique', pack: 'energique' },
    { id: 'boulangerie-patisserie', nom: 'Boulangerie-pâtisserie', cats: ['Pains', 'Viennoiseries', 'Pâtisseries', 'Snacking'], theme: 'classique', pack: 'energique' },
    { id: 'patisserie', nom: 'Pâtisserie', cats: ['Gâteaux individuels', 'Entremets', 'Tartes', 'Macarons'], theme: 'bordeaux', pack: 'luxe' },
    { id: 'viennoiserie', nom: 'Viennoiserie', cats: ['Croissants', 'Pains au chocolat', 'Brioches', 'Feuilletés'], theme: 'classique', pack: 'energique' },
    { id: 'patisserie-fine', nom: 'Pâtisserie fine', cats: ['Créations', 'Entremets', 'Petits gâteaux', 'Chocolats'], theme: 'ardoise', pack: 'luxe' },
    { id: 'cake-design', nom: 'Cake design', cats: ['Gâteaux de mariage', 'Anniversaires', 'Pièces montées', 'Cupcakes'], theme: 'bordeaux', pack: 'luxe' },
    { id: 'biscuiterie', nom: 'Biscuiterie', cats: ['Sablés', 'Biscuits', 'Coffrets cadeaux'], theme: 'classique', pack: 'energique' },
    { id: 'cookies-donuts', nom: 'Cookies, donuts et cupcakes', cats: ['Cookies', 'Donuts', 'Cupcakes', 'Boissons'], theme: 'moderne', pack: 'energique' },
    { id: 'chocolaterie', nom: 'Chocolaterie', cats: ['Bonbons de chocolat', 'Tablettes', 'Coffrets', 'Pâtes à tartiner'], theme: 'chocolat', pack: 'luxe' },
    { id: 'confiserie', nom: 'Confiserie', cats: ['Bonbons', 'Guimauves', 'Nougats', 'Coffrets'], theme: 'bordeaux', pack: 'energique' },
    { id: 'glacier', nom: 'Glacier artisanal', cats: ['Glaces', 'Sorbets', 'Coupes', 'Boissons'], theme: 'sauge', pack: 'energique' },
    { id: 'salon-de-the', nom: 'Salon de thé', cats: ['Thés et cafés', 'Pâtisseries', 'Brunch', 'Boissons fraîches'], theme: 'sauge', pack: 'artisanal' },
    { id: 'creperie', nom: 'Crêperie sucrée et gaufres', cats: ['Crêpes', 'Gaufres', 'Boissons'], theme: 'classique', pack: 'energique' },
    { id: 'sandwicherie', nom: 'Sandwicherie de boulangerie', cats: ['Sandwichs', 'Salades', 'Formules', 'Desserts', 'Boissons'], theme: 'moderne', pack: 'energique' },
    { id: 'briocherie', nom: 'Briocherie', cats: ['Brioches', 'Brioches garnies', 'Viennoiseries'], theme: 'classique', pack: 'energique' }
  ];
  BD.type = function (id) { return BD.TYPES.filter(function (t) { return t.id === id; })[0] || BD.TYPES[1]; };

  /* ---------- Polices ----------
     « integree » : fonctionne sans Internet ; « bunny » : chargée depuis fonts.bunny.net (sans traçage) quand Internet est là. */
  BD.POLICES = [
    { id: 'archivo-etroite', nom: 'Archivo étroite — affiche', pile: '"Archivo", "Arial Narrow", sans-serif', accent: '"Bodoni Moda", Georgia, serif', bunny: '', poids: 800, etirement: '68%', casse: 'uppercase', espacement: '-0.01em', titre: true, integree: true },
    { id: 'bodoni', nom: 'Bodoni Moda — élégante', pile: '"Bodoni Moda", "Bodoni MT", Didot, Georgia, serif', accent: '"Bodoni Moda", Didot, Georgia, serif', bunny: 'bodoni-moda:400i,500i,600i', poids: 600, titre: true, integree: true },
    { id: 'anton', nom: 'Anton — très grasse', pile: '"Anton", "Archivo", Impact, sans-serif', accent: '"Instrument Serif", Georgia, serif', bunny: 'anton:400|instrument-serif:400i', poids: 400, casse: 'uppercase', titre: true },
    { id: 'fraunces', nom: 'Fraunces — chaleureuse', pile: '"Fraunces", "Bodoni Moda", Georgia, serif', accent: '"Fraunces", Georgia, serif', bunny: 'fraunces:400,500,600,700,400i,500i,600i', poids: 600, titre: true },
    { id: 'cormorant', nom: 'Cormorant — raffinée', pile: '"Cormorant Garamond", "Bodoni Moda", Georgia, serif', accent: '"Cormorant Garamond", Georgia, serif', bunny: 'cormorant-garamond:500,600,700,500i,600i', poids: 600, titre: true },
    { id: 'playfair', nom: 'Playfair — classique', pile: '"Playfair Display", "Bodoni Moda", Georgia, serif', accent: '"Playfair Display", Georgia, serif', bunny: 'playfair-display:500,600,700,800,500i,600i', poids: 700, titre: true },
    { id: 'instrument', nom: 'Instrument Serif — fine', pile: '"Instrument Serif", "Bodoni Moda", Georgia, serif', accent: '"Instrument Serif", Georgia, serif', bunny: 'instrument-serif:400,400i', poids: 400, titre: true },
    { id: 'dmserif', nom: 'DM Serif — gourmande', pile: '"DM Serif Display", "Bodoni Moda", Georgia, serif', accent: '"DM Serif Display", Georgia, serif', bunny: 'dm-serif-display:400,400i', poids: 400, titre: true },
    { id: 'bricolage', nom: 'Bricolage — moderne', pile: '"Bricolage Grotesque", "Archivo", system-ui, sans-serif', accent: '"Instrument Serif", Georgia, serif', bunny: 'bricolage-grotesque:400,600,700,800|instrument-serif:400i', poids: 800, espacement: '-0.03em', titre: true, texte: true },
    { id: 'caveat', nom: 'Caveat — écrite à la main', pile: '"Caveat", "Segoe Print", cursive', accent: '"Caveat", cursive', bunny: 'caveat:500,700', poids: 700, titre: true },
    { id: 'archivo', nom: 'Archivo — nette', pile: '"Archivo", "Segoe UI", system-ui, sans-serif', accent: '"Bodoni Moda", Georgia, serif', bunny: '', poids: 700, espacement: '-0.02em', titre: true, texte: true, integree: true },
    { id: 'archivo-large', nom: 'Archivo large — puissante', pile: '"Archivo", "Arial Black", sans-serif', accent: '"Bodoni Moda", Georgia, serif', bunny: '', poids: 900, etirement: '118%', casse: 'uppercase', espacement: '-0.03em', titre: true, integree: true },
    { id: 'manrope', nom: 'Manrope — douce', pile: '"Manrope", "Archivo", system-ui, sans-serif', accent: '"Instrument Serif", Georgia, serif', bunny: 'manrope:400,500,600,700,800', poids: 700, titre: true, texte: true },
    { id: 'dmsans', nom: 'DM Sans — ronde', pile: '"DM Sans", "Archivo", system-ui, sans-serif', accent: '"Instrument Serif", Georgia, serif', bunny: 'dm-sans:400,500,700', poids: 700, titre: true, texte: true },
    { id: 'source-serif', nom: 'Source Serif — livre', pile: '"Source Serif 4", Georgia, serif', accent: '"Source Serif 4", Georgia, serif', bunny: 'source-serif-4:400,600,400i', poids: 600, titre: true, texte: true },
    { id: 'georgia', nom: 'Georgia — de l’ordinateur', pile: 'Georgia, "Times New Roman", serif', accent: 'Georgia, serif', bunny: '', poids: 700, titre: true, texte: true, integree: true },
    { id: 'systeme', nom: 'Police du téléphone', pile: 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif', accent: 'Georgia, serif', bunny: '', poids: 700, titre: true, texte: true, integree: true }
  ];
  BD.police = function (id) { return BD.POLICES.filter(function (p) { return p.id === id; })[0] || BD.POLICES[0]; };

  /* ---------- Palettes de couleurs ----------
     Chaque palette est FERMÉE : fond, surface, texte et accent. Le site calcule le reste
     (texte sur l'accent, bordures, texte discret) à partir de ces quatre couleurs, et n'en utilise aucune autre. */
  BD.THEMES = [
    { id: 'classique', nom: 'Classique', mode: 'clair', titres: 'archivo-etroite', textes: 'archivo',
      couleurs: { fond: '#faf8f4', surface: '#efe7dc', texte: '#1c1714', accent: '#a63d2a' } },
    { id: 'moderne', nom: 'Moderne', mode: 'sombre', titres: 'archivo-etroite', textes: 'archivo',
      couleurs: { fond: '#1e2420', surface: '#2a312b', texte: '#f4f1e8', accent: '#c9d6b8' } },
    { id: 'sauge', nom: 'Sauge', mode: 'clair', titres: 'bodoni', textes: 'archivo',
      couleurs: { fond: '#f6f6f1', surface: '#e6e9df', texte: '#1e2620', accent: '#4a6b52' } },
    { id: 'chocolat', nom: 'Chocolat', mode: 'sombre', titres: 'bodoni', textes: 'archivo',
      couleurs: { fond: '#1f1713', surface: '#2c221d', texte: '#f3ebe1', accent: '#c98b6b' } },
    { id: 'bordeaux', nom: 'Bordeaux', mode: 'clair', titres: 'bodoni', textes: 'archivo',
      couleurs: { fond: '#fbf9f6', surface: '#eee7e1', texte: '#231a1b', accent: '#7a2e3b' } },
    { id: 'ardoise', nom: 'Ardoise', mode: 'clair', titres: 'archivo-etroite', textes: 'archivo',
      couleurs: { fond: '#f5f4f1', surface: '#e5e3de', texte: '#1a1a1a', accent: '#5b4636' } }
  ];
  BD.theme = function (id) { return BD.THEMES.filter(function (t) { return t.id === id; })[0] || BD.THEMES[0]; };
  // Anciennes palettes (versions 1 et 2) vers les nouvelles.
  var THEMES_ANCIENS = { fournil: 'classique', nuit: 'moderne', chocolat: 'chocolat', framboise: 'bordeaux', pistache: 'sauge', caramel: 'classique', sauge: 'sauge', ardoise: 'ardoise' };
  // Couleurs des thèmes de la version 1 : un commerce qui ne les avait pas changées reçoit les nouvelles.
  var THEMES_V1 = {
    fournil: ['#b4532a', '#5f6b3c', '#f4ecdf', '#2b1b12'], chocolat: ['#d4a85f', '#a33a4a', '#1a110c', '#f2e7d7'],
    nuit: ['#f08a4b', '#f4c95d', '#15100d', '#f4ecdf'], framboise: ['#c92d55', '#e9a23b', '#fff3ee', '#2e0e17'],
    pistache: ['#c9415c', '#6f8f3a', '#f1f2e4', '#1e2a19'], caramel: ['#b45f17', '#3d5a80', '#fbf1e2', '#2a1a0e'],
    sauge: ['#3f5b45', '#b98d4f', '#eef0e8', '#1c2620'], ardoise: ['#1a1a1a', '#9c8b74', '#f5f3ef', '#161616']
  };
  // Couleurs des thèmes de la version 2 (principale, secondaire, fond, texte).
  var THEMES_V2 = {
    fournil: ['#ff5a1f', '#2b44ff', '#f5efe4', '#17120e'], nuit: ['#ff8a3d', '#f4c95d', '#120e0b', '#f6ede1'],
    chocolat: ['#e0b25e', '#b23a48', '#160f0b', '#f3e8d8'], framboise: ['#ff2e63', '#ffb800', '#fff4f6', '#2a0a14'],
    pistache: ['#4f9d2d', '#ff8fb1', '#f2f6e9', '#14200e'], caramel: ['#d9731a', '#3d5a80', '#fbf2e4', '#2a1a0e'],
    sauge: ['#3f5b45', '#c98f5a', '#eef1e9', '#1c2620'], ardoise: ['#141414', '#a08e74', '#f3f1ec', '#141414']
  };

  /* ---------- Packs d'animation ---------- */
  BD.PACKS = [
    { id: 'energique', nom: 'Énergique', desc: 'Effet waouh : le produit arrive en tournant, les lettres rebondissent.' },
    { id: 'luxe', nom: 'Luxe pâtisserie', desc: 'Raffiné : le produit sort du flou, les lettres glissent lentement.' },
    { id: 'artisanal', nom: 'Artisanal doux', desc: 'Chaleureux : le produit se pose avec un petit rebond.' },
    { id: 'minimal', nom: 'Minimal premium', desc: 'Sobre : fondus rapides et propres.' }
  ];

  /* ---------- Films fournis (images de Pexels, licence Pexels) ---------- */
  BD.FILMS = [
    { id: 'petrin', nom: 'Pâte pétrie à la main', images: 48 },
    { id: 'four', nom: 'Four à bois', images: 48 },
    { id: 'ouvert', nom: 'Croissants dorés', images: 48 }
  ];
  BD.film = function (id) { return BD.FILMS.filter(function (f) { return f.id === id; })[0] || null; };

  /* ---------- Sections ---------- */
  BD.SECTIONS = [
    { id: 'accueil', nom: 'Accueil (la vitrine)' },
    { id: 'bandeau', nom: 'Bandeau (une ligne fixe)' },
    { id: 'recit', nom: 'Le geste (film au défilement)' },
    { id: 'produits', nom: 'La carte' },
    { id: 'vedette', nom: 'Le produit vedette (la croûte s’ouvre)' },
    { id: 'histoire', nom: 'Notre histoire' },
    { id: 'galerie', nom: 'Galerie (anneau de photos)' },
    { id: 'services', nom: 'Sur commande' },
    { id: 'avis', nom: 'Avis' },
    { id: 'infos', nom: 'Infos pratiques' },
    { id: 'contact', nom: 'Contact (grand final)' }
  ];

  BD.BADGES = [
    { id: 'nouveau', nom: 'Nouveau' }, { id: 'specialite', nom: 'Spécialité' }, { id: 'maison', nom: 'Fait maison' },
    { id: 'populaire', nom: 'Populaire' }, { id: 'promo', nom: 'Promotion' }, { id: 'rupture', nom: 'Rupture de stock' }
  ];

  BD.SERVICES_IDEES = [
    { nom: 'Gâteaux personnalisés', texte: 'Un gâteau à votre idée : on le dessine ensemble.' },
    { nom: 'Mariages et anniversaires', texte: 'Pièces montées, wedding cakes et gâteaux d’anniversaire sur commande.' },
    { nom: 'Plateaux et buffets', texte: 'Mini-viennoiseries, petits fours et pains surprises pour vos réunions.' },
    { nom: 'Snacking et formules déjeuner', texte: 'Sandwich, boisson et dessert pour la pause de midi.' },
    { nom: 'Salon de thé sur place', texte: 'Installez-vous : boissons chaudes et douceurs à déguster sur place.' },
    { nom: 'Livraison', texte: 'Nous livrons près de chez nous : demandez les conditions.' },
    { nom: 'Click and collect', texte: 'Commandez à l’avance, votre commande vous attend en boutique.' }
  ];

  /* Photos fournies avec le site (libres de droits, Pexels et Unsplash).
     « detoure » : produit sans fond, posé sur le fond de l'accueil. */
  BD.BIBLIOTHEQUE = [
    { src: 'images/produits/croissant.webp', nom: 'Croissant (sans fond)', detoure: true },
    { src: 'images/produits/pain-chocolat.webp', nom: 'Pain au chocolat (sans fond)', detoure: true },
    { src: 'images/produits/croissant-amande.webp', nom: 'Croissant aux amandes (sans fond)', detoure: true },
    { src: 'images/produits/baguette.webp', nom: 'Baguette de tradition (sans fond)', detoure: true },
    { src: 'images/produits/pain-levain.webp', nom: 'Pain au levain, la mie (sans fond)', detoure: true },
    { src: 'images/produits/tartelette.webp', nom: 'Tartelette aux fraises (sans fond)', detoure: true },
    { src: 'images/produits/macarons-trio.webp', nom: 'Macarons (sans fond)', detoure: true },
    { src: 'images/produits/donut-choco-noix.webp', nom: 'Donut chocolat (sans fond)', detoure: true },
    { src: 'images/produits/cookie.webp', nom: 'Cookie (sans fond)', detoure: true },
    { src: 'images/demo/tradition-croute.webp', nom: 'Tradition : la croûte' }, { src: 'images/demo/tradition-mie.webp', nom: 'Tradition : la mie' },
    { src: 'images/demo/etal.webp', nom: 'Étal de baguettes' }, { src: 'images/demo/pain-levain.webp', nom: 'Pain au levain, la mie' },
    { src: 'images/demo/baguette.webp', nom: 'Baguettes' }, { src: 'images/demo/boule.webp', nom: 'Boule au levain' },
    { src: 'images/demo/croissant.webp', nom: 'Croissants' }, { src: 'images/demo/pain-chocolat.webp', nom: 'Pains au chocolat' },
    { src: 'images/demo/brioche.webp', nom: 'Brioche tressée' }, { src: 'images/demo/buche.webp', nom: 'Bûche' },
    { src: 'images/demo/buche-chocolat.webp', nom: 'Tranche de bûche' }, { src: 'images/demo/cereales.webp', nom: 'Pain aux céréales' },
    { src: 'images/demo/seigle.webp', nom: 'Pain de seigle' }, { src: 'images/demo/chausson.webp', nom: 'Chaussons aux pommes' },
    { src: 'images/demo/eclair.webp', nom: 'Éclair au café' }, { src: 'images/demo/flan.webp', nom: 'Flan pâtissier' },
    { src: 'images/demo/tarte-citron.webp', nom: 'Tarte au citron meringuée' }, { src: 'images/demo/macarons-coffret.webp', nom: 'Coffret de macarons' },
    { src: 'images/demo/formule.webp', nom: 'Sandwich et boisson' },
    { src: 'images/demo/sandwich.webp', nom: 'Sandwich' },
    { src: 'images/demo/petrin.webp', nom: 'Pétrissage' }, { src: 'images/demo/four.webp', nom: 'Four à bois' },
    { src: 'images/demo/farine.webp', nom: 'Farine' }, { src: 'images/demo/croissants-comptoir.webp', nom: 'Comptoir' }
  ];
  BD.estDetouree = function (ref, p) {
    if (p && p.detoure === true) return !!(ref && ref.src);
    return !!(ref && ref.src && /^images\/produits\//.test(ref.src));
  };

  /* ---------- Modèle d'un commerce ---------- */
  function photo(src, x, y, z, alt) { return { src: src, x: x == null ? 50 : x, y: y == null ? 50 : y, z: z || 1, alt: alt || '' }; }
  BD.photo = photo;
  function horairesVides() {
    var h = {};
    u.JOURS.forEach(function (j) { h[j.id] = { etat: '', plages: [['', ''], ['', '']] }; });
    return h;
  }
  BD.textesParDefaut = function () {
    return {
      heroTitre: '', heroSousTitre: '', macaron: '',
      boutonProduits: 'Voir la carte', boutonAppeler: 'Appeler', boutonItineraire: 'Itinéraire',
      boutonCommander: 'Commander', boutonReserver: 'Réserver',
      bandeau: '',
      specialitesTitre: '', specialitesIntro: '',
      categoriesTitre: '',
      produitsTitre: 'La carte', produitsIntro: '',
      vedetteTitre: '', vedettePhrase: '', vedetteTexte: '', vedettePoints: '',
      histoireTitre: 'Notre histoire', histoireTexte: '', histoireSignature: '', videoTitre: 'En coulisses',
      galerieTitre: 'En images',
      servicesTitre: 'Sur commande', servicesIntro: '',
      avisTitre: 'Ils en parlent',
      infosTitre: 'Venir nous voir',
      contactTitre: 'À tout à l’heure.', contactTexte: '',
      mentionsLegales: '', piedTexte: ''
    };
  };
  BD.modeleVide = function (typeId) {
    var type = BD.type(typeId || 'boulangerie-patisserie');
    var th = BD.theme(type.theme);
    return {
      format: BD.FORMAT, version: BD.VERSION, id: u.id('c'), demo: false,
      cree: new Date().toISOString(), modifie: new Date().toISOString(),
      identite: { type: type.id, nom: 'Nouveau commerce', slogan: '', accroche: '', specialite: '', ville: '', logo: null, titreOnglet: '' },
      style: {
        theme: th.id, mode: th.mode, couleurs: u.clone(th.couleurs),
        policeTitres: th.titres, policeTextes: th.textes, tailleTitres: 100, arrondiBoutons: 6, arrondiCartes: 14,
        formePhotos: 'arrondi', filtrePhotos: 'aucun', presentationProduits: 'auto'
      },
      animations: { pack: type.pack, intensite: 'normale', vitesse: 1, hero: true, titres: true, produits: true, galerie: true, boutons: true },
      photos: { accueil: null, devanture: null, interieur: null, equipe: null, vedetteCroute: null, vedetteMie: null, galerie: [], video: { src: '', fondAccueil: false } },
      textes: BD.textesParDefaut(),
      annonces: [], recit: [], chiffres: [],
      categories: type.cats.map(function (n) { return { id: u.id('cat'), nom: n, description: '', photo: null, visible: true }; }),
      produits: [], services: [],
      avis: { visible: true, note: '', nombre: '', lien: '', liste: [] },
      infos: { adresse: '', lienMaps: '', telephone: '', email: '', horaires: horairesVides(), fermetures: [], livraison: '', retrait: '', paiement: '', acces: '' },
      reseaux: {
        instagram: { url: '', visible: true }, facebook: { url: '', visible: true }, tiktok: { url: '', visible: true },
        maps: { url: '', visible: true }, commander: { url: '', visible: true }, reserver: { url: '', visible: true }
      },
      sections: BD.SECTIONS.map(function (s) { return { id: s.id, visible: true }; }),
      options: { etiquette: true, macaron: true, mentionDemo: false }
    };
  };

  function memes(co, liste, cles) {
    return !!liste && cles.every(function (k, i) { return String(co[k] || '').toLowerCase() === liste[i]; });
  }
  // Passage aux versions récentes. Version 3 : palette fermée (fond, surface, texte, accent).
  function migrer(c) {
    var v = Number(c.version) || 1;
    if (v >= 3) return;
    var st = c.style = c.style || {}, co = st.couleurs = st.couleurs || {};
    var cles = ['principale', 'secondaire', 'fond', 'texte'];
    var themeNeuf = THEMES_ANCIENS[st.theme];
    if (v < 2) {
      if (Number(st.arrondiBoutons) === 999) st.arrondiBoutons = 6;
      if (st.formePhotos === 'arche') st.formePhotos = 'arrondi';
      var t = c.textes || {};
      // Les anciens titres avec un mot en italique deviennent des titres simples.
      ['produitsTitre', 'histoireTitre', 'galerieTitre', 'servicesTitre', 'avisTitre', 'infosTitre', 'contactTitre', 'videoTitre'].forEach(function (k) {
        if (typeof t[k] === 'string') t[k] = t[k].replace(/\*/g, '');
      });
      if (t.boutonProduits === 'Voir les produits') t.boutonProduits = 'Voir la carte';
    }
    // Couleurs jamais retouchées : la nouvelle palette du thème. Sinon, les couleurs choisies sont gardées.
    var intact = memes(co, THEMES_V2[st.theme], cles) || memes(co, THEMES_V1[st.theme], cles);
    if (intact && themeNeuf) {
      var th = BD.theme(themeNeuf);
      st.couleurs = u.clone(th.couleurs);
      st.mode = th.mode;
      st.policeTitres = th.titres; st.policeTextes = th.textes;
    } else {
      if (!u.couleurValide(co.accent)) co.accent = u.couleurValide(co.principale) ? co.principale : '#a63d2a';
      if (!u.couleurValide(co.fond)) co.fond = '#faf8f4';
      if (!u.couleurValide(co.texte)) co.texte = '#1c1714';
      if (!u.couleurValide(co.surface)) co.surface = u.melange(co.fond, co.texte, u.estSombre(co.fond) ? 0.08 : 0.06);
    }
    st.theme = themeNeuf || st.theme;
    if (st.degrade) st.degrade.actif = false;
    c.version = 3;
  }

  // Remet d'aplomb un commerce (ancienne version, import, champs manquants).
  BD.normaliser = function (c) {
    c = c && typeof c === 'object' ? c : {};
    migrer(c);
    var modele = BD.modeleVide(c.identite && c.identite.type);
    var idOrigine = c.id;
    u.completer(c, modele);
    if (!idOrigine) c.id = modele.id;
    c.format = BD.FORMAT;
    c.version = BD.VERSION;
    c.textes = u.completer(c.textes, BD.textesParDefaut());
    var co = c.style.couleurs, th = BD.theme(c.style.theme);
    ['fond', 'texte', 'accent'].forEach(function (k) { if (!u.couleurValide(co[k])) co[k] = th.couleurs[k]; });
    if (!u.couleurValide(co.surface)) co.surface = u.melange(co.fond, co.texte, u.estSombre(co.fond) ? 0.08 : 0.06);
    ['annonces', 'recit', 'chiffres', 'categories', 'produits', 'services'].forEach(function (k) {
      if (!Array.isArray(c[k])) c[k] = [];
      c[k].forEach(function (x) { if (!x.id) x.id = u.id(k.slice(0, 3)); });
    });
    c.recit.forEach(function (x) { if (typeof x.film !== 'string') x.film = ''; });
    if (!Array.isArray(c.avis.liste)) c.avis.liste = [];
    c.avis.liste.forEach(function (x) { if (!x.id) x.id = u.id('avis'); if (x.visible === undefined) x.visible = true; });
    if (!Array.isArray(c.photos.galerie)) c.photos.galerie = [];
    if (!Array.isArray(c.infos.fermetures)) c.infos.fermetures = [];
    c.infos.fermetures.forEach(function (x) { if (!x.id) x.id = u.id('fer'); });
    u.JOURS.forEach(function (j) {
      var d = c.infos.horaires[j.id];
      if (!d || typeof d !== 'object') d = c.infos.horaires[j.id] = { etat: '', plages: [] };
      if (!Array.isArray(d.plages)) d.plages = [];
      while (d.plages.length < 2) d.plages.push(['', '']);
    });
    c.produits.forEach(function (p) {
      p.badges = u.completer(p.badges, { nouveau: false, specialite: false, maison: false, populaire: false, promo: false, rupture: false });
      if (p.visible === undefined) p.visible = true;
      if (typeof p.geant !== 'string') p.geant = '';
      if (typeof p.detoure !== 'boolean') p.detoure = BD.estDetouree(p.photo);
    });
    // Sections : toutes présentes, une seule fois, dans l'ordre choisi.
    var vues = {}, sections = [];
    (Array.isArray(c.sections) ? c.sections : []).forEach(function (s) {
      if (s && BD.SECTIONS.some(function (d) { return d.id === s.id; }) && !vues[s.id]) { vues[s.id] = 1; sections.push({ id: s.id, visible: s.visible !== false }); }
    });
    BD.SECTIONS.forEach(function (d, i) {
      if (vues[d.id]) return;
      // Nouvelle section : rangée à sa place habituelle.
      var pos = sections.length;
      for (var k = i - 1; k >= 0; k--) {
        var idx = sections.map(function (s) { return s.id; }).indexOf(BD.SECTIONS[k].id);
        if (idx >= 0) { pos = idx + 1; break; }
      }
      sections.splice(pos, 0, { id: d.id, visible: true });
    });
    c.sections = sections;
    return c;
  };

  /* ---------- Les commerces d'exemple ---------- */
  var LOGO_BRINDILLE = 'data:image/svg+xml,' + encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">' +
    '<circle cx="60" cy="60" r="58" fill="#1c1714"/>' +
    '<g fill="#faf8f4"><path d="M60 20c3.4 5.6 3.4 11.2 0 15.6-3.4-4.4-3.4-10 0-15.6z"/>' +
    '<path d="M60 36c6.6 1 10 5.6 10 11-6.6-1-10-5.6-10-11zM60 36c-6.6 1-10 5.6-10 11 6.6-1 10-5.6 10-11z"/>' +
    '<path d="M60 48c6.6 1 10 5.6 10 11-6.6-1-10-5.6-10-11zM60 48c-6.6 1-10 5.6-10 11 6.6-1 10-5.6 10-11z"/></g>' +
    '<path d="M60 40v28" stroke="#faf8f4" stroke-width="2"/>' +
    '<text x="60" y="90" text-anchor="middle" font-family="Arial Narrow, Arial, sans-serif" font-weight="700" font-size="15" letter-spacing="1.5" fill="#faf8f4">BRINDILLE</text>' +
    '<text x="60" y="102" text-anchor="middle" font-family="Arial, sans-serif" font-size="6.5" letter-spacing="2.4" fill="#efe7dc">MAISON · TOURS</text>' +
    '</svg>');

  function prod(cat, nom, prix, o) {
    o = o || {};
    var ph = o.photo || null;
    return {
      id: o.id || u.id('p'), categorie: cat, nom: nom, description: o.desc || '', photo: ph, prix: prix || '', ancienPrix: o.ancien || '',
      format: o.format || '', ingredients: o.ingr || '', allergenes: o.allerg || '',
      badges: { nouveau: !!o.nouveau, specialite: !!o.specialite, maison: !!o.maison, populaire: !!o.populaire, promo: !!o.promo, rupture: !!o.rupture },
      vitrine: !!o.vitrine, couleur: o.couleur || '', geant: o.geant || '', detoure: BD.estDetouree(ph), visible: o.visible !== false
    };
  }
  function semaine(def) {
    var h = {};
    u.JOURS.forEach(function (j) {
      var v = def[j.id];
      if (v === 'ferme') h[j.id] = { etat: 'ferme', plages: [['', ''], ['', '']] };
      else if (v) h[j.id] = { etat: 'ouvert', plages: [v[0] || ['', ''], v[1] || ['', '']] };
      else h[j.id] = { etat: '', plages: [['', ''], ['', '']] };
    });
    return h;
  }
  function appliquerTheme(c, id) {
    var th = BD.theme(id);
    c.style.theme = th.id; c.style.mode = th.mode; c.style.couleurs = u.clone(th.couleurs);
    c.style.policeTitres = th.titres; c.style.policeTextes = th.textes;
  }

  BD.demoComplet = function () {
    var c = BD.modeleVide('boulangerie-patisserie');
    c.id = 'demo-complet'; c.demo = true;
    c.identite = { type: 'boulangerie-patisserie', nom: 'Maison Brindille', slogan: 'Boulangerie · Pâtisserie · Tours', ville: 'Tours',
      accroche: 'Du pain qui croustille, des viennoiseries dorées, des gâteaux qui donnent faim. Tout est fait ici, avec passion.',
      specialite: 'Baguette de tradition · faite ici', logo: photo(LOGO_BRINDILLE, 50, 50, 1, 'Logo Maison Brindille'),
      titreOnglet: '' };
    appliquerTheme(c, 'classique');
    c.animations.pack = 'energique';
    c.photos = {
      accueil: photo('images/demo/baguette.webp', 58, 40, 1, 'Deux baguettes dorées dans une corbeille'),
      devanture: photo('images/demo/etal.webp', 50, 45, 1, 'Des baguettes de tradition alignées sur l’étal'),
      interieur: photo('images/demo/four.webp', 50, 50, 1, 'Le four à bois allumé'),
      equipe: photo('images/demo/farine.webp', 52, 30, 1, 'Mains pleines de farine au-dessus du plan de travail'),
      vedetteCroute: photo('images/demo/tradition-croute.webp', 50, 50, 1, 'La croûte dorée de deux baguettes de tradition, en gros plan'),
      vedetteMie: photo('images/demo/tradition-mie.webp', 52, 50, 1, 'Une baguette de tradition coupée : la mie est crème et bien alvéolée'),
      galerie: [
        photo('images/demo/petrin.webp', 50, 50, 1, 'Pâte pétrie à la main'),
        photo('images/demo/croissants-comptoir.webp', 50, 50, 1, 'Croissants sur le comptoir'),
        photo('images/demo/four.webp', 60, 50, 1, 'Pains au four'),
        photo('images/demo/etal.webp', 50, 45, 1, 'Baguettes de tradition sur l’étal'),
        photo('images/demo/pain-levain.webp', 45, 50, 1, 'La mie du pain au levain'),
        photo('images/demo/brioche.webp', 45, 50, 1, 'Brioche tressée'),
        photo('images/demo/buche.webp', 62, 50, 1, 'Bûche chocolat-vanille')
      ],
      video: { src: '', fondAccueil: false }
    };
    var t = c.textes;
    t.macaron = 'Fait maison ✦ Depuis 2014 ✦ Tours ✦';
    t.bandeau = 'Fait maison ✦ Baguette de tradition ✦ Viennoiseries ✦ Pâtisseries ✦ Le goût avant tout';
    t.produitsTitre = 'La carte';
    t.produitsIntro = 'Les prix sont ceux de la boutique. La carte change avec les saisons.';
    t.vedetteTitre = 'La baguette de tradition.';
    t.vedettePhrase = 'Celle qu’on entame avant même d’être rentré.';
    t.vedetteTexte = 'À déguster avec plaisir !';
    t.vedettePoints = 'Faite sur place ✦ Sans additif';
    t.histoireTitre = 'Une affaire de famille';
    t.histoireTexte = 'Julien et Clara ont repris le fournil par passion. Chaque jour, les mêmes gestes, le même soin, et toujours ce petit bonheur de voir une fournée sortir bien dorée.\n\nLe reste, c’est l’expérience : sentir une pâte, écouter une croûte, goûter, recommencer. Et ne mettre en vitrine que ce qu’on a envie de manger soi-même.';
    t.histoireSignature = 'Julien et Clara';
    t.galerieTitre = 'Au fournil';
    t.servicesIntro = 'Pour vos fêtes, vos réunions et vos midis pressés.';
    t.contactTitre = 'À tout à l’heure.';
    t.contactTexte = 'Commandez la veille pour être sûr d’avoir votre pain.';
    t.mentionsLegales = 'Site de démonstration. Maison Brindille est un commerce fictif : nom, adresse, téléphone, prix et avis sont des exemples. Photos et films : Pexels et Unsplash (licences gratuites).';
    c.annonces = [{ id: 'ann1', texte: 'Nouveau : la brioche du week-end', actif: true, du: '', au: '' }];
    c.recit = [
      { id: 'r1', film: 'petrin', photo: photo('images/demo/petrin.webp', 46, 50, 1, 'Mains qui pétrissent la pâte'), mot: 'La passion', phrase: 'Notre équipe de passionnés façonne avec exigence tous nos produits dans notre fournil.' },
      { id: 'r2', film: 'four', photo: photo('images/demo/four.webp', 62, 50, 1, 'Pains dans le four à bois'), mot: 'L’expérience', phrase: 'Notre savoir-faire, depuis de nombreuses années, est à l’origine de notre succès.' },
      { id: 'r3', film: 'ouvert', photo: photo('images/demo/croissants-comptoir.webp', 50, 50, 1, 'Croissants dorés'), mot: 'Le goût', phrase: 'Un croustillant et une saveur inégalables, dus à notre process de fabrication respecté étape par étape.' }
    ];
    c.chiffres = [
      { id: 'ch1', valeur: '12 ans', texte: 'de passion et d’expérience' },
      { id: 'ch2', valeur: '100 %', texte: 'fait sur place' },
      { id: 'ch3', valeur: '6 jours', texte: 'sur 7, du bon pain vous attend' }
    ];
    c.categories = [
      { id: 'cat-pains', nom: 'Pains', description: 'Croustillants dehors, moelleux dedans.', photo: photo('images/demo/tradition-mie.webp'), visible: true },
      { id: 'cat-vien', nom: 'Viennoiseries', description: 'Dorées, feuilletées, à croquer encore tièdes.', photo: photo('images/demo/croissants-comptoir.webp', 50, 50), visible: true },
      { id: 'cat-pat', nom: 'Pâtisseries', description: 'Les classiques et les créations du moment.', photo: photo('images/demo/buche.webp', 66, 50), visible: true },
      { id: 'cat-snack', nom: 'Snacking', description: 'Sandwichs et formules, de 11 h 30 à 14 h.', photo: photo('images/demo/sandwich.webp'), visible: true }
    ];
    c.produits = [
      prod('cat-vien', 'Croissant', '1,20', { photo: photo('images/produits/croissant.webp', 50, 50, 1, 'Croissant doré et feuilleté, en forme de croissant de lune'), desc: 'Il croustille, il fond, il laisse des miettes partout. C’est bon signe.', ingr: 'Farine de blé, beurre, lait, œufs, sucre, sel, levure.', allerg: 'Gluten, lait, œufs.', populaire: true, vitrine: true, geant: 'Croissant' }),
      prod('cat-vien', 'Pain au chocolat', '1,40', { photo: photo('images/produits/pain-chocolat.webp', 50, 50, 1, 'Pain au chocolat bien feuilleté, avec ses deux barres de chocolat'), ancien: '1,50', desc: 'Un feuilletage qui craque et un cœur de chocolat noir.', allerg: 'Gluten, lait, œufs, soja.', promo: true, vitrine: true, geant: 'Chocolat' }),
      prod('cat-pains', 'Baguette de tradition', '1,30', { photo: photo('images/produits/baguette.webp', 50, 50, 1, 'Baguette de tradition aux grignes bien ouvertes'), format: '250 g', desc: 'Une croûte qui chante, une mie crème et bien alvéolée.', ingr: 'Farine de blé, eau, levain, sel.', allerg: 'Gluten.', specialite: true, maison: true, vitrine: true, geant: 'Tradition' }),
      prod('cat-pat', 'Tartelette aux fraises', '3,90', { photo: photo('images/produits/tartelette.webp', 50, 50, 1, 'Tartelette garnie de grosses fraises brillantes'), desc: 'Un sablé doré, une crème onctueuse et des fraises bien juteuses.', allerg: 'Gluten, lait, œufs.', nouveau: true, vitrine: true, geant: 'Tartelette' }),
      prod('cat-vien', 'Croissant aux amandes', '2,10', { photo: photo('images/produits/croissant-amande.webp', 50, 50, 1, 'Croissant aux amandes effilées'), desc: 'Une crème d’amande généreuse et des amandes bien grillées.', allerg: 'Gluten, lait, œufs, fruits à coque.', maison: true, vitrine: true, geant: 'Amandes' }),
      prod('cat-pains', 'Pain au levain', '4,80', { photo: photo('images/produits/pain-levain.webp', 50, 50, 1, 'Pain au levain coupé, la mie bien alvéolée'), format: '800 g', desc: 'Une croûte épaisse, une mie ouverte et parfumée.', ingr: 'Farines de blé et de seigle, eau, levain, sel.', allerg: 'Gluten.', maison: true, vitrine: true, geant: 'Au levain' }),
      prod('cat-pains', 'Pain aux céréales', '3,20', { photo: photo('images/demo/cereales.webp', 50, 50, 1, 'Pain couvert de graines de sésame et de pavot'), format: '400 g', desc: 'Lin, tournesol, sésame et pavot.', allerg: 'Gluten, sésame.', populaire: true }),
      prod('cat-pains', 'Pain de seigle', '3,60', { photo: photo('images/demo/seigle.webp', 50, 50, 1, 'Pain de seigle coupé, la croûte dorée et la mie brune'), format: '500 g', desc: 'Le compagnon des huîtres et du fromage.', allerg: 'Gluten.', rupture: true }),
      prod('cat-vien', 'Brioche tressée', '6,50', { photo: photo('images/demo/brioche.webp', 42, 50, 1, 'Brioche tressée bien dorée'), format: '6 parts', desc: 'Moelleuse, filante, avec ses grains de sucre. Le week-end.', allerg: 'Gluten, lait, œufs.', nouveau: true, maison: true }),
      prod('cat-vien', 'Chausson aux pommes', '1,90', { photo: photo('images/demo/chausson.webp', 50, 50, 1, 'Chaussons aux pommes dorés et brillants'), desc: 'Compote maison de pommes de Touraine.', allerg: 'Gluten, lait.' }),
      prod('cat-pat', 'Bûche chocolat-vanille', '32', { photo: photo('images/demo/buche-chocolat.webp', 50, 50, 1, 'Tranche de bûche au chocolat, roulée avec une crème à la vanille'), format: '6 à 8 parts', desc: 'Biscuit cacao roulé, crème vanille de Madagascar. Sur commande.', allerg: 'Gluten, lait, œufs.' }),
      prod('cat-pat', 'Tarte au citron meringuée', '3,90', { photo: photo('images/demo/tarte-citron.webp', 50, 50, 1, 'Tarte au citron couverte de meringue dorée'), format: 'la part', desc: 'Pâte sablée, crème citron vive, meringue italienne.', allerg: 'Gluten, lait, œufs.', populaire: true }),
      prod('cat-pat', 'Éclair au café', '3,20', { photo: photo('images/demo/eclair.webp', 50, 50, 1, 'Éclair au café au glaçage lisse, avec un grain de café'), desc: 'Crème pâtissière au café torréfié à Tours.', allerg: 'Gluten, lait, œufs.' }),
      prod('cat-pat', 'Flan pâtissier', '2,90', { photo: photo('images/demo/flan.webp', 50, 50, 1, 'Part de flan pâtissier à la vanille, bien dorée sur le dessus'), format: 'la part', desc: 'Vanille Bourbon, pâte feuilletée maison.', allerg: 'Gluten, lait, œufs.', maison: true }),
      prod('cat-snack', 'Sandwich jambon-fromage', '5,50', { photo: photo('images/demo/sandwich.webp', 45, 45, 1, 'Sandwich au jambon dans un pain à la mie bien ouverte'), desc: 'Dans notre pain croustillant, et bien garni.', allerg: 'Gluten, lait.' }),
      prod('cat-snack', 'Cookie aux pépites', '2,50', { photo: photo('images/produits/cookie.webp', 50, 50, 1, 'Cookie aux pépites de chocolat'), desc: 'Croustillant dehors, fondant dedans.', allerg: 'Gluten, lait, œufs, soja.' }),
      prod('cat-snack', 'Formule midi', '9,50', { photo: photo('images/demo/formule.webp', 50, 50, 1, 'Sandwich garni et boisson fraîche'), desc: 'Un sandwich, une boisson et une pâtisserie au choix.' })
    ];
    c.services = [
      { id: 's1', nom: 'Gâteaux personnalisés', texte: 'Anniversaires, baptêmes, mariages : on dessine votre gâteau avec vous.', visible: true },
      { id: 's2', nom: 'Plateaux et buffets', texte: 'Mini-viennoiseries, petits fours et pains surprises pour vos réunions.', visible: true },
      { id: 's3', nom: 'Formules déjeuner', texte: 'Sandwich, boisson et dessert, prêts de 11 h 30 à 14 h.', visible: true },
      { id: 's4', nom: 'Commande et retrait', texte: 'Appelez la veille : votre pain vous attend, même le dimanche.', visible: true }
    ];
    c.avis = { visible: true, note: '4,8', nombre: '214', lien: '', liste: [
      { id: 'a1', nom: 'Camille R.', texte: 'La meilleure tradition du quartier : croûte qui chante et mie parfaite. On fait la queue le dimanche, et ça vaut le coup.', etoiles: 5, visible: true },
      { id: 'a2', nom: 'Thomas B.', texte: 'Les croissants sont incroyables. Accueil adorable, même à 7 heures du matin.', etoiles: 5, visible: true },
      { id: 'a3', nom: 'Nadia K.', texte: 'Très bons pains au levain. Un peu d’attente le samedi, mais tout est fait maison.', etoiles: 4, visible: true }
    ] };
    c.infos = {
      adresse: '12 rue des Fourniers, 37000 Tours', lienMaps: '', telephone: '02 61 91 04 37', email: '',
      horaires: semaine({ lun: 'ferme', mar: [['07:00', '13:30'], ['15:30', '19:30']], mer: [['07:00', '13:30'], ['15:30', '19:30']],
        jeu: [['07:00', '13:30'], ['15:30', '19:30']], ven: [['07:00', '13:30'], ['15:30', '19:30']], sam: [['07:00', '19:30']], dim: [['07:00', '13:00']] }),
      fermetures: [{ id: 'f1', du: '2027-01-05', au: '2027-01-19', motif: 'Congés d’hiver' }],
      livraison: '', retrait: '', paiement: '', acces: ''
    };
    c.options = { etiquette: true, macaron: true, mentionDemo: true };
    c.edition = BD.EDITION_EXEMPLES;
    return BD.normaliser(c);
  };

  BD.demoSimple = function () {
    var c = BD.modeleVide('boulangerie');
    c.id = 'demo-simple'; c.demo = true;
    c.identite.nom = 'Boulangerie du Marché';
    c.identite.ville = 'Tours';
    appliquerTheme(c, 'ardoise');
    c.animations.pack = 'energique';
    c.photos.accueil = photo('images/demo/boule.webp', 50, 50, 1, 'Pain de campagne fariné');
    c.categories = [];
    c.produits = [
      prod('', 'Baguette de tradition', '1,20', { photo: photo('images/produits/baguette.webp', 50, 50, 1, 'Baguette de tradition aux grignes bien ouvertes'), vitrine: true, geant: 'Tradition' }),
      prod('', 'Pain de campagne', '3,40', { photo: photo('images/demo/boule.webp', 50, 50, 1, 'Pain de campagne fariné') }),
      prod('', 'Croissant', '1,10', { photo: photo('images/produits/croissant.webp', 50, 50, 1, 'Croissant doré et feuilleté, en forme de croissant de lune'), vitrine: true }),
      prod('', 'Pain au chocolat', '1,25', { photo: photo('images/produits/pain-chocolat.webp', 50, 50, 1, 'Pain au chocolat'), vitrine: true })
    ];
    c.infos.adresse = '3 place du Marché, 37000 Tours';
    c.infos.telephone = '02 61 91 08 12';
    c.infos.horaires = semaine({ lun: [['06:30', '19:30']], mar: [['06:30', '19:30']], mer: [['06:30', '19:30']], jeu: [['06:30', '19:30']],
      ven: [['06:30', '19:30']], sam: [['06:30', '19:30']], dim: [['07:00', '12:30']] });
    c.textes.mentionsLegales = 'Site de démonstration. Commerce fictif : nom, adresse, téléphone et prix sont des exemples. Photos : Pexels et Unsplash.';
    c.options = { etiquette: true, macaron: false, mentionDemo: true };
    c.edition = BD.EDITION_EXEMPLES;
    return BD.normaliser(c);
  };

  BD.demoPatisserie = function () {
    var c = BD.modeleVide('patisserie');
    c.id = 'demo-patisserie'; c.demo = true;
    c.identite = { type: 'patisserie', nom: 'Sucre Glace', slogan: 'Pâtisserie · Goûters · Tours', ville: 'Tours',
      accroche: 'Macarons, tartes de saison et gourmandises du goûter, faits chaque matin dans notre atelier.', specialite: '', logo: null, titreOnglet: '' };
    appliquerTheme(c, 'moderne');
    c.animations.pack = 'luxe';
    c.textes.macaron = 'Fait ce matin ✦ Sucre Glace ✦ Tours ✦';
    c.textes.bandeau = 'Macarons du jour ✦ Tartes de saison ✦ Goûters à emporter ✦ Gâteaux sur commande';
    c.textes.produitsIntro = 'Tout est fait dans l’atelier, derrière la boutique.';
    c.textes.histoireTitre = 'Petit atelier, grands goûters';
    c.textes.histoireTexte = 'Sucre Glace est née d’une envie simple : des pâtisseries qui ont le goût des fruits, pas du sucre. On travaille avec les maraîchers du marché et on change la vitrine à chaque saison.';
    c.textes.contactTitre = 'On vous garde une part ?';
    c.textes.mentionsLegales = 'Site de démonstration. Sucre Glace est un commerce fictif : nom, adresse, téléphone, prix et avis sont des exemples. Photos : Pexels et Unsplash (licences gratuites).';
    c.categories = [
      { id: 'cat-mac', nom: 'Macarons', description: '', photo: null, visible: true },
      { id: 'cat-tar', nom: 'Tartes', description: '', photo: null, visible: true },
      { id: 'cat-gou', nom: 'Goûters', description: '', photo: null, visible: true }
    ];
    c.produits = [
      prod('cat-mac', 'Macarons du jour', '2,20', { photo: photo('images/produits/macarons-trio.webp', 50, 50, 1, 'Trois macarons pastel'), format: 'la pièce', desc: 'Croquants dehors, fondants dedans. Les parfums changent souvent.', allerg: 'Fruits à coque, œufs, lait.', vitrine: true, geant: 'Macarons', populaire: true }),
      prod('cat-tar', 'Tartelette aux fraises', '4,20', { photo: photo('images/produits/tartelette.webp', 50, 50, 1, 'Tartelette garnie de grosses fraises brillantes'), desc: 'Un sablé doré, une crème onctueuse et des fraises bien juteuses.', allerg: 'Gluten, lait, œufs.', vitrine: true, geant: 'Tartelette', nouveau: true }),
      prod('cat-gou', 'Donut chocolat-noisette', '3,10', { photo: photo('images/produits/donut-choco-noix.webp', 50, 50, 1, 'Donut au chocolat et noisettes'), desc: 'Brioché, glaçage chocolat noir, noisettes torréfiées.', allerg: 'Gluten, lait, œufs, fruits à coque.', vitrine: true, geant: 'Donut' }),
      prod('cat-gou', 'Cookie aux pépites', '2,50', { photo: photo('images/produits/cookie.webp', 50, 50, 1, 'Cookie aux pépites'), desc: 'Croustillant dehors, fondant dedans.', allerg: 'Gluten, lait, œufs, soja.', vitrine: true, geant: 'Cookie' }),
      prod('cat-gou', 'Croissant aux amandes', '2,30', { photo: photo('images/produits/croissant-amande.webp', 50, 50, 1, 'Croissant aux amandes'), desc: 'Frangipane maison, amandes effilées.', allerg: 'Gluten, lait, œufs, fruits à coque.', vitrine: true, geant: 'Amandes' }),
      prod('cat-mac', 'Coffret de 12 macarons', '24', { photo: photo('images/demo/macarons-coffret.webp', 50, 50, 1, 'Coffret de douze macarons de toutes les couleurs'), desc: 'Composé selon vos goûts, joli ruban compris.', allerg: 'Fruits à coque, œufs, lait.' }),
      prod('cat-tar', 'Tarte au citron meringuée', '4,20', { photo: photo('images/demo/tarte-citron.webp', 50, 50, 1, 'Tarte au citron couverte de meringue dorée'), format: 'la part', desc: 'Citron de Menton, meringue brûlée minute.', allerg: 'Gluten, lait, œufs.' })
    ];
    c.services = [
      { id: 's1', nom: 'Gâteaux d’anniversaire', texte: 'Dites-nous l’âge et les goûts, on s’occupe du reste.', visible: true },
      { id: 's2', nom: 'Coffrets cadeaux', texte: 'Macarons et biscuits dans une jolie boîte, prêts à offrir.', visible: true }
    ];
    c.avis = { visible: true, note: '4,9', nombre: '87', lien: '', liste: [
      { id: 'a1', nom: 'Léa M.', texte: 'Les macarons sont dingues. Et la tartelette aux fraises a vraiment le goût de la fraise.', etoiles: 5, visible: true },
      { id: 'a2', nom: 'Hugo P.', texte: 'Le goûter du mercredi avec les enfants, c’est ici maintenant.', etoiles: 5, visible: true }
    ] };
    c.infos.adresse = '5 place des Gourmandises, 37000 Tours';
    c.infos.telephone = '02 61 91 06 53';
    c.infos.horaires = semaine({ lun: 'ferme', mar: [['10:00', '19:00']], mer: [['10:00', '19:00']], jeu: [['10:00', '19:00']],
      ven: [['10:00', '19:00']], sam: [['09:30', '19:30']], dim: [['09:30', '13:00']] });
    c.options = { etiquette: true, macaron: true, mentionDemo: true };
    c.edition = BD.EDITION_EXEMPLES;
    return BD.normaliser(c);
  };

  BD.DEMOS = [
    { id: 'demo-complet', f: function () { return BD.demoComplet(); } },
    { id: 'demo-simple', f: function () { return BD.demoSimple(); } },
    { id: 'demo-patisserie', f: function () { return BD.demoPatisserie(); } }
  ];
})();
