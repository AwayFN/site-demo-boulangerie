/* Données de base : types de commerces, thèmes, polices, packs d'animation, modèles et 2 commerces d'exemple. */
(function () {
  'use strict';
  var u = BD.u;
  BD.FORMAT = 'site-demo-boulangerie';
  BD.VERSION = 1;
  BD.ADRESSE_EN_LIGNE = 'https://awayfn.github.io/site-demo-boulangerie/';

  /* ---------- Types de commerces ---------- */
  BD.TYPES = [
    { id: 'boulangerie', nom: 'Boulangerie', cats: ['Pains', 'Pains spéciaux', 'Viennoiseries', 'Snacking'], theme: 'fournil', pack: 'artisanal' },
    { id: 'boulangerie-patisserie', nom: 'Boulangerie-pâtisserie', cats: ['Pains', 'Viennoiseries', 'Pâtisseries', 'Snacking'], theme: 'fournil', pack: 'artisanal' },
    { id: 'patisserie', nom: 'Pâtisserie', cats: ['Gâteaux individuels', 'Entremets', 'Tartes', 'Macarons'], theme: 'framboise', pack: 'luxe' },
    { id: 'viennoiserie', nom: 'Viennoiserie', cats: ['Croissants', 'Pains au chocolat', 'Brioches', 'Feuilletés'], theme: 'caramel', pack: 'artisanal' },
    { id: 'patisserie-fine', nom: 'Pâtisserie fine', cats: ['Créations', 'Entremets', 'Petits gâteaux', 'Chocolats'], theme: 'ardoise', pack: 'luxe' },
    { id: 'cake-design', nom: 'Cake design', cats: ['Gâteaux de mariage', 'Anniversaires', 'Pièces montées', 'Cupcakes'], theme: 'framboise', pack: 'luxe' },
    { id: 'biscuiterie', nom: 'Biscuiterie', cats: ['Sablés', 'Biscuits', 'Coffrets cadeaux'], theme: 'caramel', pack: 'artisanal' },
    { id: 'cookies-donuts', nom: 'Cookies, donuts et cupcakes', cats: ['Cookies', 'Donuts', 'Cupcakes', 'Boissons'], theme: 'framboise', pack: 'energique' },
    { id: 'chocolaterie', nom: 'Chocolaterie', cats: ['Bonbons de chocolat', 'Tablettes', 'Coffrets', 'Pâtes à tartiner'], theme: 'chocolat', pack: 'luxe' },
    { id: 'confiserie', nom: 'Confiserie', cats: ['Bonbons', 'Guimauves', 'Nougats', 'Coffrets'], theme: 'framboise', pack: 'energique' },
    { id: 'glacier', nom: 'Glacier artisanal', cats: ['Glaces', 'Sorbets', 'Coupes', 'Boissons'], theme: 'pistache', pack: 'energique' },
    { id: 'salon-de-the', nom: 'Salon de thé', cats: ['Thés et cafés', 'Pâtisseries', 'Brunch', 'Boissons fraîches'], theme: 'sauge', pack: 'minimal' },
    { id: 'creperie', nom: 'Crêperie sucrée et gaufres', cats: ['Crêpes', 'Gaufres', 'Boissons'], theme: 'caramel', pack: 'energique' },
    { id: 'sandwicherie', nom: 'Sandwicherie de boulangerie', cats: ['Sandwichs', 'Salades', 'Formules', 'Desserts', 'Boissons'], theme: 'fournil', pack: 'energique' },
    { id: 'briocherie', nom: 'Briocherie', cats: ['Brioches', 'Brioches garnies', 'Viennoiseries'], theme: 'caramel', pack: 'artisanal' }
  ];
  BD.type = function (id) { return BD.TYPES.filter(function (t) { return t.id === id; })[0] || BD.TYPES[1]; };

  /* ---------- Polices ----------
     « integree » : fonctionne sans Internet ; « bunny » : chargée depuis fonts.bunny.net (sans traçage) quand Internet est là. */
  BD.POLICES = [
    { id: 'fraunces', nom: 'Fraunces — chaleureuse', pile: '"Fraunces", "Bodoni Moda", Georgia, serif', accent: '"Fraunces", Georgia, serif', bunny: 'fraunces:400,500,600,700,400i,500i,600i', poids: 600, titre: true },
    { id: 'bodoni', nom: 'Bodoni Moda — élégante', pile: '"Bodoni Moda", "Bodoni MT", Didot, Georgia, serif', accent: '"Bodoni Moda", Didot, Georgia, serif', bunny: 'bodoni-moda:400i,500i,600i', poids: 600, titre: true, integree: true },
    { id: 'cormorant', nom: 'Cormorant — raffinée', pile: '"Cormorant Garamond", "Bodoni Moda", Georgia, serif', accent: '"Cormorant Garamond", Georgia, serif', bunny: 'cormorant-garamond:500,600,700,500i,600i', poids: 600, titre: true },
    { id: 'playfair', nom: 'Playfair — classique', pile: '"Playfair Display", "Bodoni Moda", Georgia, serif', accent: '"Playfair Display", Georgia, serif', bunny: 'playfair-display:500,600,700,800,500i,600i', poids: 700, titre: true },
    { id: 'instrument', nom: 'Instrument Serif — fine', pile: '"Instrument Serif", "Bodoni Moda", Georgia, serif', accent: '"Instrument Serif", Georgia, serif', bunny: 'instrument-serif:400,400i', poids: 400, titre: true },
    { id: 'dmserif', nom: 'DM Serif — gourmande', pile: '"DM Serif Display", "Bodoni Moda", Georgia, serif', accent: '"DM Serif Display", Georgia, serif', bunny: 'dm-serif-display:400,400i', poids: 400, titre: true },
    { id: 'archivo-etroite', nom: 'Archivo étroite — affiche', pile: '"Archivo", "Arial Narrow", sans-serif', accent: '"Instrument Serif", Georgia, serif', bunny: 'instrument-serif:400i', poids: 800, etirement: '68%', casse: 'uppercase', espacement: '-0.01em', titre: true, integree: true },
    { id: 'anton', nom: 'Anton — très grasse', pile: '"Anton", "Archivo", Impact, sans-serif', accent: '"Instrument Serif", Georgia, serif', bunny: 'anton:400|instrument-serif:400i', poids: 400, casse: 'uppercase', titre: true },
    { id: 'bricolage', nom: 'Bricolage — moderne', pile: '"Bricolage Grotesque", "Archivo", system-ui, sans-serif', accent: '"Instrument Serif", Georgia, serif', bunny: 'bricolage-grotesque:400,600,700,800|instrument-serif:400i', poids: 700, espacement: '-0.02em', titre: true, texte: true },
    { id: 'caveat', nom: 'Caveat — écrite à la main', pile: '"Caveat", "Segoe Print", cursive', accent: '"Caveat", cursive', bunny: 'caveat:500,700', poids: 700, titre: true },
    { id: 'archivo', nom: 'Archivo — nette', pile: '"Archivo", "Segoe UI", system-ui, sans-serif', accent: '"Instrument Serif", Georgia, serif', bunny: 'instrument-serif:400i', poids: 600, espacement: '-0.02em', titre: true, texte: true, integree: true },
    { id: 'manrope', nom: 'Manrope — douce', pile: '"Manrope", "Archivo", system-ui, sans-serif', accent: '"Instrument Serif", Georgia, serif', bunny: 'manrope:400,500,600,700,800', poids: 700, titre: true, texte: true },
    { id: 'dmsans', nom: 'DM Sans — ronde', pile: '"DM Sans", "Archivo", system-ui, sans-serif', accent: '"Instrument Serif", Georgia, serif', bunny: 'dm-sans:400,500,700', poids: 700, titre: true, texte: true },
    { id: 'source-serif', nom: 'Source Serif — livre', pile: '"Source Serif 4", Georgia, serif', accent: '"Source Serif 4", Georgia, serif', bunny: 'source-serif-4:400,600,400i', poids: 600, titre: true, texte: true },
    { id: 'georgia', nom: 'Georgia — de l’ordinateur', pile: 'Georgia, "Times New Roman", serif', accent: 'Georgia, serif', bunny: '', poids: 700, titre: true, texte: true, integree: true },
    { id: 'systeme', nom: 'Police du téléphone', pile: 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif', accent: 'Georgia, serif', bunny: '', poids: 700, titre: true, texte: true, integree: true }
  ];
  BD.police = function (id) { return BD.POLICES.filter(function (p) { return p.id === id; })[0] || BD.POLICES[1]; };

  /* ---------- Thèmes de couleurs ---------- */
  BD.THEMES = [
    { id: 'fournil', nom: 'Fournil', mode: 'clair', titres: 'fraunces', textes: 'archivo',
      couleurs: { principale: '#b4532a', secondaire: '#5f6b3c', fond: '#f4ecdf', texte: '#2b1b12', boutons: '#2b1b12', cartes: '#fbf6ee' },
      vitrine: ['#e7cfa2', '#c8693f', '#a9ad86', '#6b4430'] },
    { id: 'chocolat', nom: 'Chocolat et or', mode: 'sombre', titres: 'bodoni', textes: 'archivo',
      couleurs: { principale: '#d4a85f', secondaire: '#a33a4a', fond: '#1a110c', texte: '#f2e7d7', boutons: '#d4a85f', cartes: '#26180f' },
      vitrine: ['#3b2416', '#6e2b2b', '#2d3a2a', '#5a4026'] },
    { id: 'nuit', nom: 'Nuit de fournil', mode: 'sombre', titres: 'archivo-etroite', textes: 'archivo',
      couleurs: { principale: '#f08a4b', secondaire: '#f4c95d', fond: '#15100d', texte: '#f4ecdf', boutons: '#f08a4b', cartes: '#211915' },
      vitrine: ['#3a2418', '#7a3f1d', '#2b2b2b', '#8a5a22'] },
    { id: 'framboise', nom: 'Framboise', mode: 'clair', titres: 'playfair', textes: 'archivo',
      couleurs: { principale: '#c92d55', secondaire: '#e9a23b', fond: '#fff3ee', texte: '#2e0e17', boutons: '#c92d55', cartes: '#ffffff' },
      vitrine: ['#f7c6cf', '#c92d55', '#f6d58a', '#7a2e3f'] },
    { id: 'pistache', nom: 'Pistache', mode: 'clair', titres: 'dmserif', textes: 'archivo',
      couleurs: { principale: '#c9415c', secondaire: '#6f8f3a', fond: '#f1f2e4', texte: '#1e2a19', boutons: '#1e2a19', cartes: '#ffffff' },
      vitrine: ['#b9cf8a', '#f2a7b4', '#f6c66b', '#8b5a3c'] },
    { id: 'caramel', nom: 'Caramel', mode: 'clair', titres: 'cormorant', textes: 'archivo',
      couleurs: { principale: '#b45f17', secondaire: '#3d5a80', fond: '#fbf1e2', texte: '#2a1a0e', boutons: '#b45f17', cartes: '#fff9f0' },
      vitrine: ['#f2c48d', '#c46a1b', '#e9dcc3', '#5b3a1e'] },
    { id: 'sauge', nom: 'Sauge', mode: 'clair', titres: 'cormorant', textes: 'archivo',
      couleurs: { principale: '#3f5b45', secondaire: '#b98d4f', fond: '#eef0e8', texte: '#1c2620', boutons: '#3f5b45', cartes: '#f8f9f4' },
      vitrine: ['#c9d3bf', '#e7d7b8', '#9db0a0', '#3f5b45'] },
    { id: 'ardoise', nom: 'Ardoise', mode: 'clair', titres: 'instrument', textes: 'archivo',
      couleurs: { principale: '#1a1a1a', secondaire: '#9c8b74', fond: '#f5f3ef', texte: '#161616', boutons: '#161616', cartes: '#ffffff' },
      vitrine: ['#e4ded4', '#cfc6b8', '#b8ad9c', '#2b2b2b'] }
  ];
  BD.theme = function (id) { return BD.THEMES.filter(function (t) { return t.id === id; })[0] || BD.THEMES[0]; };

  /* ---------- Packs d'animation ---------- */
  BD.PACKS = [
    { id: 'artisanal', nom: 'Artisanal doux', desc: 'Lent et chaleureux : la photo d’accueil se pose, un peu de farine vole, les titres montent doucement.' },
    { id: 'luxe', nom: 'Luxe pâtisserie', desc: 'Raffiné : rideau qui s’ouvre, textes qui sortent du flou, fin trait doré, macaron qui tourne lentement.' },
    { id: 'energique', nom: 'Énergique moderne', desc: 'Style réseaux sociaux : ça rebondit, bandeaux croisés, boutons « élastiques », macaron qui tourne.' },
    { id: 'minimal', nom: 'Minimal premium', desc: 'Presque rien ne bouge : de simples fondus, très propre et très rapide.' }
  ];

  /* ---------- Sections ---------- */
  BD.SECTIONS = [
    { id: 'accueil', nom: 'Accueil (grande photo)' },
    { id: 'bandeau', nom: 'Bandeau défilant' },
    { id: 'specialites', nom: 'Spécialités (la vitrine)' },
    { id: 'recit', nom: 'Le geste (récit au défilement)' },
    { id: 'categories', nom: 'Catégories' },
    { id: 'produits', nom: 'Produits (la carte)' },
    { id: 'histoire', nom: 'Notre histoire' },
    { id: 'galerie', nom: 'Galerie' },
    { id: 'services', nom: 'Services' },
    { id: 'avis', nom: 'Avis' },
    { id: 'infos', nom: 'Infos pratiques' },
    { id: 'contact', nom: 'Contact' }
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

  /* Photos fournies avec le site (libres de droits, Pexels), utilisables dans tous les commerces. */
  BD.BIBLIOTHEQUE = [
    { src: 'images/demo/baguette.webp', nom: 'Baguettes' }, { src: 'images/demo/boule.webp', nom: 'Pain au levain' },
    { src: 'images/demo/croissant.webp', nom: 'Croissants' }, { src: 'images/demo/pain-chocolat.webp', nom: 'Pains au chocolat' },
    { src: 'images/demo/brioche.webp', nom: 'Brioche' }, { src: 'images/demo/buche.webp', nom: 'Bûche' },
    { src: 'images/demo/sandwich.webp', nom: 'Sandwich' }, { src: 'images/demo/devanture.webp', nom: 'Vitrine' },
    { src: 'images/demo/petrin.webp', nom: 'Pétrissage' }, { src: 'images/demo/four.webp', nom: 'Four à bois' },
    { src: 'images/demo/farine.webp', nom: 'Farine' }, { src: 'images/demo/croissants-comptoir.webp', nom: 'Comptoir' }
  ];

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
      heroTitre: '', heroSousTitre: '',
      boutonProduits: 'Voir les produits', boutonAppeler: 'Appeler', boutonItineraire: 'Itinéraire',
      boutonCommander: 'Commander', boutonReserver: 'Réserver',
      bandeau: '',
      specialitesTitre: 'Nos *spécialités*', specialitesIntro: '',
      categoriesTitre: 'Nos *rayons*',
      produitsTitre: 'La *carte*', produitsIntro: '',
      histoireTitre: 'Notre *histoire*', histoireTexte: '', histoireSignature: '', videoTitre: 'En *coulisses*',
      galerieTitre: 'En *images*',
      servicesTitre: 'Sur *commande*', servicesIntro: '',
      avisTitre: 'Ils en *parlent*',
      infosTitre: 'Venir *nous voir*',
      contactTitre: 'À très *bientôt*', contactTexte: '',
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
        theme: th.id, mode: th.mode, couleurs: u.clone(th.couleurs), degrade: { actif: false, de: th.couleurs.principale, vers: th.couleurs.secondaire },
        policeTitres: th.titres, policeTextes: th.textes, tailleTitres: 100, arrondiBoutons: 999, arrondiCartes: 18,
        formePhotos: 'arche', filtrePhotos: 'aucun', grain: true, presentationProduits: 'auto'
      },
      animations: { pack: type.pack, intensite: 'normale', vitesse: 1, hero: true, titres: true, produits: true, galerie: true, boutons: true },
      photos: { accueil: null, devanture: null, interieur: null, equipe: null, galerie: [], video: { src: '', fondAccueil: false } },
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

  // Remet d'aplomb un commerce (ancienne version, import, champs manquants).
  BD.normaliser = function (c) {
    c = c && typeof c === 'object' ? c : {};
    var modele = BD.modeleVide(c.identite && c.identite.type);
    var idOrigine = c.id;
    u.completer(c, modele);
    if (!idOrigine) c.id = modele.id;
    c.format = BD.FORMAT;
    c.textes = u.completer(c.textes, BD.textesParDefaut());
    ['annonces', 'recit', 'chiffres', 'categories', 'produits', 'services'].forEach(function (k) {
      if (!Array.isArray(c[k])) c[k] = [];
      c[k].forEach(function (x) { if (!x.id) x.id = u.id(k.slice(0, 3)); });
    });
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
    });
    // Sections : toutes présentes, une seule fois, dans l'ordre choisi.
    var vues = {}, sections = [];
    (Array.isArray(c.sections) ? c.sections : []).forEach(function (s) {
      if (s && BD.SECTIONS.some(function (d) { return d.id === s.id; }) && !vues[s.id]) { vues[s.id] = 1; sections.push({ id: s.id, visible: s.visible !== false }); }
    });
    BD.SECTIONS.forEach(function (d) { if (!vues[d.id]) sections.push({ id: d.id, visible: true }); });
    c.sections = sections;
    return c;
  };

  /* ---------- Les deux commerces d'exemple ---------- */
  var LOGO_BRINDILLE = 'data:image/svg+xml,' + encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">' +
    '<circle cx="60" cy="60" r="58" fill="#2b1b12"/>' +
    '<circle cx="60" cy="60" r="50" fill="none" stroke="#e7cfa2" stroke-width="1.2"/>' +
    '<g fill="#e7cfa2"><path d="M60 22c3 5 3 10 0 14-3-4-3-9 0-14z"/>' +
    '<path d="M60 36c6 1 9 5 9 10-6-1-9-5-9-10zM60 36c-6 1-9 5-9 10 6-1 9-5 9-10z"/>' +
    '<path d="M60 47c6 1 9 5 9 10-6-1-9-5-9-10zM60 47c-6 1-9 5-9 10 6-1 9-5 9-10z"/></g>' +
    '<path d="M60 40v26" stroke="#e7cfa2" stroke-width="1.6"/>' +
    '<text x="60" y="88" text-anchor="middle" font-family="Georgia, serif" font-style="italic" font-size="21" fill="#f4ecdf">Brindille</text>' +
    '<text x="60" y="101" text-anchor="middle" font-family="Georgia, serif" font-size="7.5" letter-spacing="2.2" fill="#e7cfa2">MAISON · TOURS</text>' +
    '</svg>');

  function prod(cat, nom, prix, o) {
    o = o || {};
    return {
      id: u.id('p'), categorie: cat, nom: nom, description: o.desc || '', photo: o.photo || null, prix: prix || '', ancienPrix: o.ancien || '',
      format: o.format || '', ingredients: o.ingr || '', allergenes: o.allerg || '',
      badges: { nouveau: !!o.nouveau, specialite: !!o.specialite, maison: !!o.maison, populaire: !!o.populaire, promo: !!o.promo, rupture: !!o.rupture },
      vitrine: !!o.vitrine, couleur: o.couleur || '', visible: o.visible !== false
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

  BD.demoComplet = function () {
    var c = BD.modeleVide('boulangerie-patisserie');
    c.id = 'demo-complet'; c.demo = true;
    c.identite = { type: 'boulangerie-patisserie', nom: 'Maison Brindille', slogan: 'Boulangerie · Pâtisserie depuis 2014', ville: 'Tours',
      accroche: 'Levain naturel, farines de Touraine et viennoiseries pur beurre, cuits chaque matin rue des Fourniers.',
      specialite: 'Pain au levain · fait ici chaque nuit', logo: photo(LOGO_BRINDILLE, 50, 50, 1, 'Logo Maison Brindille'),
      titreOnglet: '' };
    c.style.theme = 'fournil';
    c.animations.pack = 'artisanal';
    c.photos = {
      accueil: photo('images/demo/baguette.webp', 58, 40, 1, 'Deux baguettes dorées dans une corbeille'),
      devanture: photo('images/demo/devanture.webp', 50, 30, 1, 'La vitrine pleine de pains'),
      interieur: photo('images/demo/four.webp', 50, 50, 1, 'Le four à bois allumé'),
      equipe: photo('images/demo/farine.webp', 52, 30, 1, 'Mains pleines de farine au-dessus du plan de travail'),
      galerie: [
        photo('images/demo/petrin.webp', 50, 50, 1, 'Pâte pétrie à la main'),
        photo('images/demo/croissants-comptoir.webp', 50, 50, 1, 'Croissants sur le comptoir'),
        photo('images/demo/four.webp', 60, 50, 1, 'Pains au four'),
        photo('images/demo/devanture.webp', 50, 25, 1, 'Pains en vitrine'),
        photo('images/demo/farine.webp', 50, 40, 1, 'Farine sur le plan de travail'),
        photo('images/demo/boule.webp', 50, 50, 1, 'Pain au levain')
      ],
      video: { src: '', fondAccueil: false }
    };
    var t = c.textes;
    t.heroTitre = 'Le bon pain *prend son temps.*';
    t.heroSousTitre = '';
    t.bandeau = 'Levain naturel ✦ Farines de Touraine ✦ Pur beurre ✦ Cuit chaque matin ✦ Fait ici';
    t.specialitesTitre = 'En vitrine *ce matin*';
    t.specialitesIntro = 'Ce qui part en premier. Faites glisser pour voir la suite.';
    t.produitsIntro = 'Les prix sont ceux de la boutique. La carte change avec les saisons.';
    t.histoireTitre = 'Une affaire *de famille*';
    t.histoireTexte = 'Julien et Clara ont repris le fournil de la rue des Fourniers en 2014. Ils ont gardé le vieux four à sole, remis le levain au centre de tout et choisi des farines de meuniers de Touraine.\n\nChaque pâte repose vingt-quatre heures avant d’être façonnée à la main. C’est plus long, mais c’est ce qui donne cette mie et ce goût.';
    t.histoireSignature = 'Julien et Clara';
    t.galerieTitre = 'Au *fournil*';
    t.servicesIntro = 'Pour vos fêtes, vos réunions et vos midis pressés.';
    t.contactTitre = 'À tout *à l’heure.*';
    t.contactTexte = 'Commandez la veille pour être sûr d’avoir votre pain.';
    t.mentionsLegales = 'Site de démonstration. Maison Brindille est un commerce fictif : nom, adresse, téléphone, prix et avis sont des exemples. Photos : Pexels (licence Pexels).';
    c.annonces = [{ id: 'ann1', texte: 'Nouveau : notre brioche maison au beurre de Touraine, tous les week-ends', actif: true, du: '', au: '' }];
    c.recit = [
      { id: 'r1', photo: photo('images/demo/petrin.webp', 46, 50, 1, 'Mains qui pétrissent la pâte'), mot: 'Pétri.', phrase: 'À la main, dès 4 heures du matin.' },
      { id: 'r2', photo: photo('images/demo/four.webp', 62, 50, 1, 'Pains dans le four à bois'), mot: 'Cuit.', phrase: 'Au feu de bois, dans un four à sole.' },
      { id: 'r3', photo: photo('images/demo/croissants-comptoir.webp', 50, 50, 1, 'Croissants dorés'), mot: 'Doré.', phrase: 'Et sur le comptoir avant 7 heures.' }
    ];
    c.chiffres = [
      { id: 'ch1', valeur: '24 h', texte: 'de repos pour chaque pâte' },
      { id: 'ch2', valeur: '4 h', texte: 'le premier pétrissage' },
      { id: 'ch3', valeur: '2014', texte: 'la reprise du fournil' }
    ];
    c.categories = [
      { id: 'cat-pains', nom: 'Pains', description: 'Au levain naturel, cuits plusieurs fois par jour.', photo: photo('images/demo/boule.webp'), visible: true },
      { id: 'cat-vien', nom: 'Viennoiseries', description: 'Pur beurre, feuilletées sur trois jours.', photo: photo('images/demo/croissant.webp', 50, 60), visible: true },
      { id: 'cat-pat', nom: 'Pâtisseries', description: 'Les classiques et les créations du moment.', photo: photo('images/demo/buche.webp', 66, 50), visible: true },
      { id: 'cat-snack', nom: 'Snacking', description: 'Sandwichs et formules, de 11 h 30 à 14 h.', photo: photo('images/demo/sandwich.webp'), visible: true }
    ];
    c.produits = [
      prod('cat-pains', 'Baguette tradition', '1,30', { photo: photo('images/demo/baguette.webp', 50, 45), format: '250 g', desc: 'Croûte qui chante, mie crème et alvéolée.', ingr: 'Farine de blé (Touraine), eau, levain, sel de Guérande.', allerg: 'Gluten.', specialite: true, maison: true, vitrine: true, couleur: '#e7cfa2' }),
      prod('cat-pains', 'Pain au levain', '4,80', { photo: photo('images/demo/boule.webp'), format: '800 g', desc: 'Croûte épaisse, mie dense et parfumée. Se garde 4 jours.', ingr: 'Farines de blé et de seigle, eau, levain, sel.', allerg: 'Gluten.', maison: true, vitrine: true, couleur: '#c8693f' }),
      prod('cat-pains', 'Pain aux céréales', '3,20', { format: '400 g', desc: 'Lin, tournesol, sésame et pavot.', allerg: 'Gluten, sésame.', populaire: true }),
      prod('cat-pains', 'Pain de seigle', '3,60', { format: '500 g', desc: 'Le compagnon des huîtres et du fromage.', allerg: 'Gluten.', rupture: true }),
      prod('cat-vien', 'Croissant au beurre', '1,20', { photo: photo('images/demo/croissant.webp', 50, 62), desc: 'Feuilleté sur trois jours, beurre AOP.', ingr: 'Farine de blé, beurre AOP, lait, œufs, sucre, sel, levure.', allerg: 'Gluten, lait, œufs.', populaire: true, vitrine: true, couleur: '#d9a55b' }),
      prod('cat-vien', 'Pain au chocolat', '1,40', { photo: photo('images/demo/pain-chocolat.webp'), ancien: '1,50', desc: 'Deux barres de chocolat noir 64 %.', allerg: 'Gluten, lait, œufs, soja.', promo: true, vitrine: true, couleur: '#6b4430' }),
      prod('cat-vien', 'Brioche maison', '6,50', { photo: photo('images/demo/brioche.webp', 50, 45), format: '6 parts', desc: 'Au beurre de Touraine, filante et légère. Le week-end.', allerg: 'Gluten, lait, œufs.', nouveau: true, maison: true, vitrine: true, couleur: '#a9ad86' }),
      prod('cat-vien', 'Chausson aux pommes', '1,90', { desc: 'Compote maison de pommes de Touraine.', allerg: 'Gluten, lait.' }),
      prod('cat-pat', 'Bûche chocolat-vanille', '32', { photo: photo('images/demo/buche.webp', 66, 52), format: '6 à 8 parts', desc: 'Biscuit cacao roulé, crème vanille de Madagascar. Sur commande.', allerg: 'Gluten, lait, œufs.', nouveau: true }),
      prod('cat-pat', 'Tarte au citron meringuée', '3,90', { format: 'la part', desc: 'Pâte sablée, crème citron vive, meringue italienne.', allerg: 'Gluten, lait, œufs.', populaire: true }),
      prod('cat-pat', 'Éclair au café', '3,20', { desc: 'Crème pâtissière au café torréfié à Tours.', allerg: 'Gluten, lait, œufs.' }),
      prod('cat-pat', 'Flan pâtissier', '2,90', { format: 'la part', desc: 'Vanille bourbon, pâte feuilletée maison.', allerg: 'Gluten, lait, œufs.', maison: true }),
      prod('cat-snack', 'Jambon-beurre-comté', '5,50', { photo: photo('images/demo/sandwich.webp'), desc: 'Sur baguette tradition, comté 18 mois.', allerg: 'Gluten, lait.' }),
      prod('cat-snack', 'Formule midi', '9,50', { desc: 'Un sandwich, une boisson et une pâtisserie au choix.' })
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
      adresse: '12 rue des Fourniers, 37000 Tours', lienMaps: '', telephone: '02 61 91 04 37', email: 'bonjour@maison-brindille.example',
      horaires: semaine({ lun: 'ferme', mar: [['07:00', '13:30'], ['15:30', '19:30']], mer: [['07:00', '13:30'], ['15:30', '19:30']],
        jeu: [['07:00', '13:30'], ['15:30', '19:30']], ven: [['07:00', '13:30'], ['15:30', '19:30']], sam: [['07:00', '19:30']], dim: [['07:00', '13:00']] }),
      fermetures: [{ id: 'f1', du: '2027-01-05', au: '2027-01-19', motif: 'Congés d’hiver' }],
      livraison: 'Livraison dans Tours pour les commandes de plus de 30 €, sur rendez-vous.',
      retrait: 'Commandes à retirer en boutique dès 7 h.',
      paiement: 'Carte bancaire, espèces et titres-restaurant.',
      acces: 'Arrêt de tram à 3 minutes. Boutique de plain-pied.'
    };
    c.reseaux.instagram = { url: 'https://www.instagram.com/', visible: true };
    c.reseaux.facebook = { url: 'https://www.facebook.com/', visible: true };
    c.reseaux.tiktok = { url: 'https://www.tiktok.com/', visible: true };
    c.options = { etiquette: true, macaron: true, mentionDemo: true };
    return BD.normaliser(c);
  };

  BD.demoSimple = function () {
    var c = BD.modeleVide('boulangerie');
    c.id = 'demo-simple'; c.demo = true;
    c.identite.nom = 'Boulangerie du Marché';
    c.style.theme = 'nuit';
    var th = BD.theme('nuit');
    c.style.mode = th.mode; c.style.couleurs = u.clone(th.couleurs); c.style.policeTitres = th.titres; c.style.policeTextes = th.textes;
    c.style.degrade = { actif: false, de: th.couleurs.principale, vers: th.couleurs.secondaire };
    c.animations.pack = 'energique';
    c.photos.accueil = photo('images/demo/boule.webp', 50, 50, 1, 'Pain de campagne fariné');
    c.categories = [];
    c.produits = [
      prod('', 'Baguette', '1,20'),
      prod('', 'Pain de campagne', '3,40'),
      prod('', 'Croissant', '1,10'),
      prod('', 'Pain au chocolat', '1,25')
    ];
    c.infos.adresse = '3 place du Marché, 37000 Tours';
    c.infos.telephone = '02 61 91 08 12';
    c.infos.horaires = semaine({ lun: [['06:30', '19:30']], mar: [['06:30', '19:30']], mer: [['06:30', '19:30']], jeu: [['06:30', '19:30']],
      ven: [['06:30', '19:30']], sam: [['06:30', '19:30']], dim: [['07:00', '12:30']] });
    c.textes.mentionsLegales = 'Site de démonstration. Commerce fictif : nom, adresse, téléphone et prix sont des exemples. Photo : Pexels.';
    c.options = { etiquette: true, macaron: true, mentionDemo: true };
    return BD.normaliser(c);
  };
})();
