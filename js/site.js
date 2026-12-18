/* Affichage du site à partir d'un commerce.
   Chaque section est un morceau de HTML : seules les sections qui ont changé sont remplacées,
   le reste ne bouge pas pendant les réglages. Une section sans contenu n'est pas affichée du tout. */
(function () {
  'use strict';
  var u = BD.u;
  var S = BD.site = {};
  var c = null, cache = {}, premier = true, refs = {}, etat = { presentes: {} };

  /* ---------- Petits outils d'écriture ---------- */
  function e(s) { return u.echapper(s); }
  function ico(id) { return '<svg class="ic" aria-hidden="true" focusable="false"><use href="#i-' + id + '"></use></svg>'; }
  function initiale(s) { var t = u.brut(s); return t ? t.charAt(0).toUpperCase() : '·'; }
  function deux(n) { return (n < 10 ? '0' : '') + n; }
  function num(v, d) { v = parseFloat(v); return isNaN(v) ? d : v; }
  function styleImg(x, y, z) { return 'object-position:' + x + '% ' + y + '%;--ox:' + x + '%;--oy:' + y + '%;--z:' + z; }
  S.styleImg = styleImg;
  function img(ref, o) {
    o = o || {};
    if (!ref || !ref.src) return '';
    var x = num(ref.x, 50), y = num(ref.y, 50), z = num(ref.z, 1);
    return '<img src="' + e(u.source(ref.src)) + '" alt="' + e(o.alt != null ? o.alt : (ref.alt || '')) + '"' +
      (o.cle ? ' data-img="' + e(o.cle) + '"' : '') +
      (o.prioritaire ? ' fetchpriority="high" decoding="sync"' : ' loading="lazy" decoding="async"') +
      ' style="' + styleImg(x, y, z) + '">';
  }
  // Titre découpé en mots (pour les animations) ; *mots* = accent en italique.
  function titreHTML(s) {
    var html = '', m = 0;
    String(s || '').split(/(\*[^*]+\*)/).forEach(function (p) {
      if (!p) return;
      var accent = /^\*[^*]+\*$/.test(p);
      var t = (accent ? p.slice(1, -1) : p).replace(/\*/g, '');
      var morceau = t.split(/\r?\n/).map(function (ligne) {
        return ligne.split(/(\s+)/).map(function (w) {
          if (!w) return '';
          if (/^\s+$/.test(w)) return ' ';
          return '<span class="mot"><span style="--m:' + (m++) + '">' + e(w) + '</span></span>';
        }).join('');
      }).join('<br>');
      html += accent ? '<em class="accent">' + morceau + '</em>' : morceau;
    });
    return html;
  }
  S.titreHTML = titreHTML;
  function titre(texte, classe, niveau) {
    if (!u.rempli(texte)) return '';
    niveau = niveau || 'h2';
    return '<' + niveau + ' class="' + (classe || 'titre-section') + '" data-r="titre">' + titreHTML(texte) + '</' + niveau + '>';
  }
  function intro(texte) { return u.rempli(texte) ? '<p class="intro" data-r="bloc" style="--i:2">' + u.fmt(texte) + '</p>' : ''; }
  function tete(t, i) { var h = titre(t) + intro(i); return h ? '<div class="tete-section">' + h + '</div>' : ''; }
  function etoiles(n) {
    var r = Math.round(n), s = '';
    for (var i = 1; i <= 5; i++) s += '<svg class="' + (i <= r ? 'pleine' : 'vide') + '" aria-hidden="true" focusable="false"><use href="#i-etoile"></use></svg>';
    return '<span class="etoiles" role="img" aria-label="' + e(String(n).replace('.', ',')) + ' sur 5">' + s + '</span>';
  }
  function lienExterne(href, contenu, classe, etiquette) {
    return '<a class="' + classe + '" href="' + e(href) + '" target="_blank" rel="noopener"' + (etiquette ? ' aria-label="' + e(etiquette) + '"' : '') + '>' + contenu + '</a>';
  }

  /* ---------- Données dérivées ---------- */
  function categoriesVisibles(com) { return com.categories.filter(function (k) { return k.visible !== false && u.rempli(k.nom); }); }
  function produitsVisibles(com) {
    var cats = {};
    com.categories.forEach(function (k) { cats[k.id] = k; });
    return com.produits.filter(function (p) {
      if (p.visible === false || !u.rempli(p.nom)) return false;
      var k = cats[p.categorie];
      return !k || !u.rempli(k.nom) || k.visible !== false;
    });
  }
  function groupes(com) {
    var prods = produitsVisibles(com), res = [], ids = {};
    categoriesVisibles(com).forEach(function (k) {
      ids[k.id] = 1;
      var ps = prods.filter(function (p) { return p.categorie === k.id; });
      if (ps.length) res.push({ id: k.id, nom: k.nom, description: k.description, produits: ps });
    });
    var autres = prods.filter(function (p) { return !ids[p.categorie]; });
    if (autres.length) res.push({ id: 'autres', nom: 'Autres', description: '', produits: autres });
    return res;
  }
  S.groupes = groupes;
  function itineraire(com) {
    var m = com.reseaux && com.reseaux.maps;
    return u.lienMaps({ lienMaps: com.infos.lienMaps || (m && m.visible !== false ? m.url : ''), adresse: com.infos.adresse });
  }
  S.itineraire = itineraire;
  function lienReseau(r) { return r && r.visible !== false ? u.url(r.url) : ''; }
  function reseauxVisibles(com) {
    return [['instagram', 'Instagram'], ['facebook', 'Facebook'], ['tiktok', 'TikTok']].map(function (x) {
      var url = lienReseau(com.reseaux[x[0]]);
      return url ? { id: x[0], nom: x[1], url: url } : null;
    }).filter(Boolean);
  }
  function tonsVitrine(com) {
    var st = com.style, th = BD.theme(st.theme), co = st.couleurs;
    var memes = ['principale', 'secondaire', 'fond', 'texte'].every(function (k) {
      return String(th.couleurs[k]).toLowerCase() === String(co[k]).toLowerCase();
    });
    if (memes && th.vitrine) return th.vitrine;
    return [u.melange(co.fond, co.principale, 0.28), u.melange(co.fond, co.secondaire, 0.35), u.melange(co.fond, co.principale, 0.6), u.melange(co.fond, co.texte, 0.12)];
  }
  function annoncesActives(com) {
    var auj = u.dateISO(new Date());
    return (com.annonces || []).filter(function (a) {
      return a.actif !== false && u.rempli(a.texte) && (!a.du || a.du <= auj) && (!a.au || a.au >= auj);
    });
  }
  function cleAnnonces(l) { return l.map(function (a) { return a.texte; }).join('|'); }
  function annonceFermee(l) { try { return sessionStorage.getItem('bd-annonce-fermee') === cleAnnonces(l); } catch (er) { return false; } }
  function fermeturesAVenir(i) {
    var auj = u.dateISO(new Date());
    return (i.fermetures || []).filter(function (f) { return f.du && (f.au || f.du) >= auj; })
      .sort(function (a, b) { return a.du < b.du ? -1 : 1; }).slice(0, 3);
  }
  function texteFermeture(f) {
    var auj = u.dateISO(new Date()), long = f.au && f.au !== f.du, enCours = f.du <= auj;
    var t = enCours ? (long ? 'Fermé jusqu’au ' + u.date(f.au) + ' inclus' : 'Fermé aujourd’hui')
      : (long ? 'Fermé du ' + u.date(f.du) + ' au ' + u.date(f.au, true) : 'Fermé le ' + u.date(f.du, true));
    return t + (u.rempli(f.motif) ? ' · ' + f.motif : '');
  }
  function badges(p) {
    var l = BD.BADGES.filter(function (b) { return p.badges && p.badges[b.id]; });
    return l.length ? '<ul class="badges" aria-label="Étiquettes">' + l.map(function (b) { return '<li class="badge badge-' + b.id + '">' + e(b.nom) + '</li>'; }).join('') + '</ul>' : '';
  }
  function prixHTML(p, classe) {
    var prix = u.prix(p.prix), ancien = u.prix(p.ancienPrix);
    if (!prix) return '';
    return '<span class="' + classe + '">' + (ancien && ancien !== prix ? '<s><span class="sr">Prix habituel : </span>' + e(ancien) + '</s> <span class="sr">Prix actuel : </span>' : '') + e(prix) + '</span>';
  }

  /* ---------- Sections ---------- */
  var R = {};

  R.accueil = function (com) {
    var id = com.identite, t = com.textes, ph = com.photos, o = com.options || {};
    var p = ph.accueil && ph.accueil.src ? ph.accueil : null;
    var v = ph.video && ph.video.src && ph.video.fondAccueil ? ph.video : null;
    var avecPhoto = !!(p || v);
    var grand = u.rempli(t.heroTitre) ? t.heroTitre : id.nom;
    var sous = [t.heroSousTitre, id.accroche, id.slogan].filter(u.rempli)[0] || '';
    var tel = u.lienTel(com.infos.telephone), maps = itineraire(com), cible = etat.cibleProduits;
    var acts = [];
    if (cible) acts.push('<a class="btn" href="#' + cible + '">' + e(t.boutonProduits || 'Voir les produits') + ico('fleche') + '</a>');
    if (tel) acts.push('<a class="btn" href="' + tel + '">' + ico('tel') + e(t.boutonAppeler || 'Appeler') + '</a>');
    if (maps) acts.push(lienExterne(maps, ico('pin') + e(t.boutonItineraire || 'Itinéraire') + '<span class="sr"> (Google Maps)</span>', 'btn'));
    acts = acts.map(function (a, i) {
      var cl = i === 0 ? 'btn btn-principal' + (avecPhoto ? ' btn-clair' : '') : 'btn ' + (avecPhoto ? 'btn-ligne-clair' : 'btn-ligne');
      return a.replace('class="btn"', 'class="' + cl + '"');
    });
    var media = '';
    if (avecPhoto) {
      media = '<div class="accueil-fond" aria-hidden="' + (v ? 'true' : 'false') + '"><div class="accueil-media">' +
        (v ? '<video src="' + e(u.source(v.src)) + '"' + (p ? ' poster="' + e(u.source(p.src)) + '"' : '') + ' muted playsinline loop autoplay preload="auto"></video>'
          : img(p, { prioritaire: true, cle: 'photos.accueil' })) +
        '</div><div class="accueil-voile"></div></div>';
    }
    var horaires = u.horairesRenseignes(com.infos.horaires);
    var etiquette = o.etiquette !== false && horaires
      ? '<div class="etiquette" data-etiquette><span class="etiquette-ficelle"></span>' +
        '<a class="etiquette-carte" href="#' + (etat.presentes.infos ? 'infos' : 'accueil') + '" draggable="false">' +
        '<span class="etiquette-trou" aria-hidden="true"></span><span class="etiquette-etat"><span class="point" aria-hidden="true"></span><span data-statut-titre></span></span>' +
        '<span class="etiquette-detail" data-statut-detail></span><span class="sr"> Voir les horaires</span></a></div>'
      : '';
    var texteMacaron = u.brut(id.specialite || id.slogan || BD.type(id.type).nom);
    var macaron = '';
    if (o.macaron !== false && texteMacaron) {
      var tm = texteMacaron + ' · ';
      var fs = Math.max(7, Math.min(11, 270 / (tm.length * 0.82)));
      macaron = '<div class="macaron" aria-hidden="true"><svg viewBox="0 0 120 120"><defs><path id="macaron-cercle" d="M60,60 m-45,0 a45,45 0 1,1 90,0 a45,45 0 1,1 -90,0"/></defs>' +
        '<circle class="coeur" cx="60" cy="60" r="58"/><text style="font-size:' + fs.toFixed(1) + 'px"><textPath href="#macaron-cercle" textLength="279" lengthAdjust="spacing">' + e(tm) + '</textPath></text>' +
        '<text class="initiale" x="60" y="60" text-anchor="middle" dominant-baseline="central">' + e(initiale(id.nom)) + '</text></svg></div>';
    }
    var farine = com.animations.pack === 'artisanal' ? '<canvas class="accueil-farine" aria-hidden="true"></canvas>' : '';
    var bas = [];
    if (u.rempli(com.infos.adresse)) bas.push('<span class="accueil-adresse">' + ico('pin') + e(com.infos.adresse) + '</span>');
    if (v) bas.push('<button class="rond accueil-pause" type="button" aria-label="Mettre la vidéo en pause">' + ico('pause') + '</button>');
    return '<section id="accueil" class="accueil ' + (avecPhoto ? 'avec-photo' : 'sans-photo') + '" aria-label="Accueil">' + media + farine +
      '<div class="accueil-contenu enveloppe">' +
      '<h1 class="accueil-titre" data-r="titre">' + titreHTML(grand) + '</h1>' +
      (u.rempli(sous) ? '<p class="accueil-sous" data-r="bloc" style="--i:4">' + u.fmt(sous) + '</p>' : '') +
      (acts.length ? '<div class="actions accueil-actions" data-r="bloc" style="--i:6">' + acts.join('') + '</div>' : '') +
      (bas.length ? '<div class="accueil-bas" data-r="bloc" style="--i:8">' + bas.join('') + '</div>' : '') +
      '</div>' + etiquette + macaron + '</section>';
  };

  R.bandeau = function (com) {
    var items = String(com.textes.bandeau || '').split(/\s*[✦•|\n]\s*/).map(function (s) { return s.trim(); }).filter(Boolean);
    if (!items.length) return '';
    var unite = items.map(function (i) { return '<span class="ruban-item">' + e(i) + '</span>'; }).join('');
    var lettres = items.join('').length;
    var contenu = new Array(Math.max(1, Math.ceil(70 / Math.max(1, lettres))) + 1).join(unite);
    var duree = Math.max(16, Math.min(60, lettres * Math.ceil(70 / Math.max(1, lettres)) * 0.32));
    function ruban(inverse) {
      return '<div class="ruban' + (inverse ? ' inverse' : '') + '" aria-hidden="true" style="--duree:' + duree.toFixed(0) + 's">' +
        '<div class="ruban-piste">' + contenu + '</div><div class="ruban-piste">' + contenu + '</div></div>';
    }
    return '<section id="bandeau" class="bandeau" aria-label="En bref"><p class="sr">' + e(items.join(', ')) + '</p>' + ruban(false) +
      (com.animations.pack === 'energique' ? ruban(true) : '') +
      '<button class="bandeau-pause" type="button" aria-pressed="false" aria-label="Mettre le bandeau en pause">' + ico('pause') + '</button></section>';
  };

  R.specialites = function (com) {
    var prods = produitsVisibles(com).filter(function (p) { return p.vitrine; });
    if (!prods.length) return '';
    var tons = tonsVitrine(com), t = com.textes, n = prods.length, co = com.style.couleurs;
    var premierFond = '', premierTexte = '';
    var items = prods.map(function (p, i) {
      var fond = u.couleurValide(p.couleur) ? p.couleur : tons[i % tons.length];
      var texte = u.texteSur(fond, [co.texte, co.fond]);
      if (!i) { premierFond = fond; premierTexte = texte; }
      var prix = prixHTML(p, 'vitrine-prix-montant');
      var ligne = prix || u.rempli(p.format) ? '<p class="vitrine-prix">' + prix + (u.rempli(p.format) ? (prix ? ' <span class="vitrine-format">· ' : '<span class="vitrine-format">') + e(p.format) + '</span>' : '') + '</p>' : '';
      return '<article class="vitrine-item' + (i ? '' : ' actif') + '" data-fond="' + e(fond) + '" data-texte="' + e(texte) + '" data-nom="' + e(p.nom) + '">' +
        '<div class="vitrine-photo"><div class="cadre forme">' +
        (p.photo && p.photo.src ? img(p.photo, { alt: p.photo.alt || p.nom, cle: 'produits:' + p.id }) : '<div class="vitrine-sans-photo" aria-hidden="true"><span>' + e(initiale(p.nom)) + '</span></div>') +
        '</div></div><div class="vitrine-infos"><h3>' + e(p.nom) + '</h3>' + ligne +
        (u.rempli(p.description) ? '<p>' + u.fmt(p.description) + '</p>' : '') + badges(p) + '</div></article>';
    }).join('');
    var nav = n > 1 ? '<div class="vitrine-nav"><button class="rond" type="button" data-dir="-1" aria-label="Produit précédent">' + ico('prec') + '</button>' +
      '<div class="vitrine-points">' + prods.map(function (p, i) { return '<button type="button" aria-label="' + e(p.nom) + '"' + (i ? '' : ' aria-current="true"') + '></button>'; }).join('') + '</div>' +
      '<button class="rond" type="button" data-dir="1" aria-label="Produit suivant">' + ico('suiv') + '</button></div>' : '';
    return '<section id="specialites" class="section vitrine texture" style="--v-fond:' + premierFond + ';--v-texte:' + premierTexte + '" aria-roledescription="carrousel">' +
      '<div class="enveloppe vitrine-tete">' + tete(t.specialitesTitre, t.specialitesIntro) +
      (n > 1 ? '<p class="vitrine-compteur" aria-hidden="true"><span data-n>01</span> / ' + deux(n) + '</p>' : '') + '</div>' +
      '<div class="vitrine-scene" data-r="bloc"><p class="vitrine-geant" aria-hidden="true"><span>' + e(prods[0].nom) + '</span></p>' +
      '<div class="vitrine-piste' + (n === 1 ? ' seul' : '') + '" tabindex="0" role="group" aria-label="Produits mis en avant' + (n > 1 ? ', faites glisser' : '') + '">' + items + '</div></div>' + nav + '</section>';
  };

  R.recit = function (com) {
    var et = (com.recit || []).filter(function (r) { return (r.photo && r.photo.src) || u.rempli(r.mot) || u.rempli(r.phrase); });
    if (!et.length) return '';
    return '<section id="recit" class="recit" style="--n:' + et.length + '" aria-label="Le savoir-faire"><div class="recit-scene">' +
      et.map(function (r, i) {
        return '<div class="recit-etape' + (i ? '' : ' actif') + '">' +
          (r.photo && r.photo.src ? '<div class="recit-media">' + img(r.photo, { cle: 'recit:' + r.id }) + '</div>' : '') +
          '<div class="recit-voile"></div><div class="recit-texte">' +
          (u.rempli(r.mot) ? '<h2 class="recit-mot">' + u.fmt(r.mot) + '</h2>' : '') +
          (u.rempli(r.phrase) ? '<p class="recit-phrase">' + u.fmt(r.phrase) + '</p>' : '') + '</div></div>';
      }).join('') +
      (et.length > 1 ? '<div class="recit-progression" aria-hidden="true">' + et.map(function (r, i) { return '<i' + (i ? '' : ' class="actif"') + '></i>'; }).join('') + '</div>' : '') +
      '</div></section>';
  };

  R.categories = function (com) {
    var gs = groupes(com).filter(function (g) { return g.id !== 'autres'; });
    if (!gs.length) return '';
    var cats = {}, tons = tonsVitrine(com), co = com.style.couleurs, n = gs.length, lien = etat.presentes.produits;
    com.categories.forEach(function (k) { cats[k.id] = k; });
    var cartes = gs.map(function (g, i) {
      var k = cats[g.id], fond = tons[i % tons.length], tt = u.texteSur(fond, [co.texte, co.fond]);
      var dedans = (k.photo && k.photo.src
        ? '<div class="categorie-photo cadre forme">' + img(k.photo, { alt: '', cle: 'categories:' + k.id }) + '</div>'
        : '<div class="categorie-tuile forme" style="--tuile:' + fond + ';--tuile-texte:' + tt + '" aria-hidden="true"><span>' + e(initiale(k.nom)) + '</span></div>') +
        '<h3 class="categorie-nom">' + e(k.nom) + '</h3>' +
        (u.rempli(k.description) ? '<p class="categorie-desc">' + e(k.description) + '</p>' : '') +
        '<span class="categorie-nb">' + g.produits.length + ' produit' + (g.produits.length > 1 ? 's' : '') + (lien ? ico('fleche') : '') + '</span>';
      return lien ? '<a class="categorie" href="#produits" data-cat="' + e(g.id) + '" data-r="carte" style="--i:' + i + '">' + dedans + '</a>'
        : '<div class="categorie" data-r="carte" style="--i:' + i + '">' + dedans + '</div>';
    }).join('');
    return '<section id="categories" class="section categories"><div class="enveloppe">' + tete(com.textes.categoriesTitre, '') + '</div>' +
      '<div class="categories-piste' + (n <= 2 ? ' peu' : '') + '" style="--nb:' + n + '">' + cartes + '</div></section>';
  };

  function htmlProduit(p, j, mode) {
    var photo = p.photo && p.photo.src;
    var visuel = photo ? '<div class="produit-photo cadre forme">' + img(p.photo, { alt: p.photo.alt || p.nom, cle: 'produits:' + p.id }) + '</div>'
      : (mode === 'grille' ? '<div class="produit-photo produit-sans-photo forme" aria-hidden="true"><span>' + e(initiale(p.nom)) + '</span></div>' : '');
    var prix = prixHTML(p, 'produit-prix');
    var ingr = u.rempli(p.ingredients), all = u.rempli(p.allergenes);
    var details = ingr || all ? '<details class="allergenes"><summary>' + (ingr ? 'Ingrédients et allergènes' : 'Allergènes') + '</summary>' +
      (ingr ? '<p><strong>Ingrédients :</strong> ' + e(p.ingredients) + '</p>' : '') + (all ? '<p><strong>Allergènes :</strong> ' + e(p.allergenes) + '</p>' : '') + '</details>' : '';
    return '<article class="produit' + (photo ? ' avec-photo' : '') + (p.badges && p.badges.rupture ? ' epuise' : '') + '" data-r="carte" style="--i:' + (j % 6) + '">' + visuel +
      '<div class="produit-corps"><div class="produit-ligne"><h3 class="produit-nom">' + e(p.nom) + '</h3>' +
      (prix ? '<span class="produit-points" aria-hidden="true"></span>' + prix : '') + '</div>' +
      (u.rempli(p.format) ? '<p class="produit-format">' + e(p.format) + '</p>' : '') +
      (u.rempli(p.description) ? '<p class="produit-desc">' + u.fmt(p.description) + '</p>' : '') + badges(p) + details + '</div></article>';
  }

  R.produits = function (com) {
    var gs = groupes(com);
    if (!gs.length) return '';
    var tous = [].concat.apply([], gs.map(function (g) { return g.produits; }));
    var mode = com.style.presentationProduits;
    if (mode !== 'liste' && mode !== 'grille') {
      mode = tous.filter(function (p) { return p.photo && p.photo.src; }).length / tous.length >= 0.6 ? 'grille' : 'liste';
    }
    var plusieurs = gs.length > 1;
    var onglets = plusieurs ? '<div class="onglets" role="tablist" aria-label="Catégories de produits">' + gs.map(function (g, i) {
      return '<button class="onglet" type="button" role="tab" id="onglet-' + e(g.id) + '" aria-controls="liste-' + e(g.id) + '" aria-selected="' + (i === 0) + '"' + (i ? ' tabindex="-1"' : '') + ' data-cat="' + e(g.id) + '">' + e(g.nom) + '</button>';
    }).join('') + '</div>' : '';
    var listes = gs.map(function (g, i) {
      return '<div class="produits-liste" id="liste-' + e(g.id) + '"' + (plusieurs ? ' role="tabpanel" aria-labelledby="onglet-' + e(g.id) + '" tabindex="0"' + (i ? ' hidden' : '') : '') + '>' +
        (plusieurs && u.rempli(g.description) ? '<p class="groupe-desc">' + e(g.description) + '</p>' : '') +
        g.produits.map(function (p, j) { return htmlProduit(p, j, mode); }).join('') + '</div>';
    }).join('');
    return '<section id="produits" class="section produits mode-' + mode + '"><div class="enveloppe">' + tete(com.textes.produitsTitre, com.textes.produitsIntro) + onglets + listes + '</div></section>';
  };

  R.histoire = function (com) {
    var t = com.textes, ph = com.photos;
    var photos = [['equipe', -2], ['interieur', 3], ['devanture', -1]].filter(function (x) { return ph[x[0]] && ph[x[0]].src; });
    var chiffres = (com.chiffres || []).filter(function (x) { return u.rempli(x.valeur); });
    var video = ph.video && ph.video.src && !ph.video.fondAccueil;
    var texte = u.rempli(t.histoireTexte);
    if (!texte && !chiffres.length && !video) return '';
    etat.histoireAffichee = true;
    var lesPhotos = photos.length ? '<div class="histoire-photos' + (photos.length === 1 ? ' une' : '') + '">' + photos.map(function (x, i) {
      return '<div class="cadre ' + (i ? 'coin' : 'forme') + '" data-r="photo" style="--i:' + i + ';--rot:' + x[1] + 'deg">' + img(ph[x[0]], { cle: 'photos.' + x[0] }) + '</div>';
    }).join('') + '</div>' : '';
    var lesChiffres = chiffres.length ? '<dl class="chiffres">' + chiffres.map(function (x, i) {
      var m = /^(\D*)(\d+)(.*)$/.exec(String(x.valeur).trim());
      var cpt = m && +m[2] < 1000 ? ' data-compteur="' + m[2] + '" data-avant="' + e(m[1]) + '" data-apres="' + e(m[3]) + '"' : '';
      return '<div class="chiffre" data-r="bloc" style="--i:' + i + '"><dt' + cpt + '>' + e(x.valeur) + '</dt>' + (u.rempli(x.texte) ? '<dd>' + e(x.texte) + '</dd>' : '') + '</div>';
    }).join('') + '</dl>' : '';
    var laVideo = video ? '<div class="video-bloc" data-r="bloc">' + (u.rempli(t.videoTitre) ? '<h3 class="video-titre">' + u.fmt(t.videoTitre) + '</h3>' : '') +
      '<div class="video-cadre"><video src="' + e(u.source(ph.video.src)) + '" muted playsinline loop preload="metadata"></video>' +
      '<button class="btn btn-clair video-bouton" type="button">' + ico('lecture') + '<span>Lecture</span></button></div></div>' : '';
    var signature = u.rempli(t.histoireSignature) ? '<p class="histoire-signature" data-r="bloc">— ' + e(String(t.histoireSignature).replace(/^[—–-]\s*/, '')) + '</p>' : '';
    return '<section id="histoire" class="section histoire texture"><div class="enveloppe"><div class="histoire-grille' + (photos.length ? '' : ' sans-photos') + '">' + lesPhotos +
      '<div class="histoire-texte">' + titre(t.histoireTitre) + (texte ? '<div class="histoire-corps" data-r="bloc">' + u.paragraphes(t.histoireTexte) + '</div>' : '') + signature + lesChiffres + '</div></div>' +
      laVideo + '</div></section>';
  };

  R.galerie = function (com) {
    var ph = com.photos;
    var photos = (ph.galerie || []).map(function (p, i) { return p && p.src ? { p: p, cle: 'galerie:' + i } : null; }).filter(Boolean);
    if (!etat.histoireAffichee) {
      ['devanture', 'interieur', 'equipe'].forEach(function (k) {
        var p = ph[k];
        if (p && p.src && !photos.some(function (x) { return x.p.src === p.src; })) photos.push({ p: p, cle: 'photos.' + k });
      });
    }
    if (!photos.length) return '';
    var n = photos.length, cl = n === 1 ? 'g-1' : n === 2 ? 'g-2' : n === 3 ? 'g-3' : 'g-n';
    var rot = [-2, 1.5, -1, 2, -1.5, 1];
    return '<section id="galerie" class="section galerie ' + cl + '"><div class="enveloppe">' + tete(com.textes.galerieTitre, '') + '</div>' +
      '<div class="galerie-grille">' + photos.map(function (x, i) {
        return '<button class="galerie-item" type="button" data-r="photo" style="--i:' + (i % 3) + ';--rot:' + rot[i % rot.length] + 'deg" aria-label="Agrandir la photo' + (x.p.alt ? ' : ' + e(x.p.alt) : '') + '">' + img(x.p, { cle: x.cle }) + '</button>';
      }).join('') + '</div></section>';
  };

  R.services = function (com) {
    var l = com.services.filter(function (s) { return s.visible !== false && u.rempli(s.nom); });
    if (!l.length) return '';
    var t = com.textes, cmd = lienReseau(com.reseaux.commander), tel = u.lienTel(com.infos.telephone);
    var action = cmd ? lienExterne(cmd, ico('panier') + e(t.boutonCommander || 'Commander'), 'btn')
      : tel ? '<a class="btn" href="' + tel + '">' + ico('tel') + 'Appeler pour commander</a>' : '';
    return '<section id="services" class="section services"><div class="enveloppe">' + tete(t.servicesTitre, t.servicesIntro) +
      '<ol class="services-liste">' + l.map(function (s, i) {
        return '<li class="service" data-r="bloc" style="--i:' + (i % 4) + '"><span class="service-num" aria-hidden="true">' + deux(i + 1) + '</span><h3>' + e(s.nom) + '</h3>' +
          (u.rempli(s.texte) ? '<p>' + u.fmt(s.texte) + '</p>' : '') + '</li>';
      }).join('') + '</ol>' + (action ? '<div class="actions services-action" data-r="bloc">' + action + '</div>' : '') + '</div></section>';
  };

  R.avis = function (com) {
    var a = com.avis;
    if (!a || a.visible === false) return '';
    var l = (a.liste || []).filter(function (x) { return x.visible !== false && u.rempli(x.texte); });
    var note = parseFloat(String(a.note || '').replace(',', '.'));
    var aNote = note > 0 && note <= 5, lien = u.url(a.lien);
    if (!aNote && !l.length) return '';
    var lire = lien ? lienExterne(lien, 'Lire les avis' + ico('fleche'), 'lien-fleche') : '';
    var bloc = aNote ? '<div class="avis-note" data-r="bloc"><p class="avis-chiffre">' + e(String(a.note).trim().replace('.', ',')) + '</p><div>' + etoiles(note) +
      '<p class="avis-sous">' + (u.rempli(a.nombre) ? e(a.nombre) + ' avis Google' : 'Note Google') + '</p>' + lire + '</div></div>' : '';
    var cartes = l.length ? '<div class="avis-piste">' + l.map(function (x, i) {
      var et = parseInt(x.etoiles, 10);
      return '<figure class="avis-carte" data-r="carte" style="--i:' + (i % 3) + '"><blockquote>« ' + e(x.texte) + ' »</blockquote><figcaption><span>' + e(x.nom || 'Client') + '</span>' + (et > 0 ? etoiles(et) : '') + '</figcaption></figure>';
    }).join('') + '</div>' : '';
    return '<section id="avis" class="section avis"><div class="enveloppe">' + tete(com.textes.avisTitre, '') + bloc + cartes + (!aNote && lire ? '<p>' + lire + '</p>' : '') + '</div></section>';
  };

  R.infos = function (com) {
    var i = com.infos, t = com.textes;
    var h = u.horairesRenseignes(i.horaires), tel = u.lienTel(i.telephone), maps = itineraire(com), mail = String(i.email || '').trim();
    var prat = [['livraison', 'Livraison'], ['retrait', 'Retrait des commandes'], ['paiement', 'Paiement'], ['acces', 'Accès']].filter(function (x) { return u.rempli(i[x[0]]); });
    var ferm = fermeturesAVenir(i);
    if (!h && !u.rempli(i.adresse) && !tel && !mail && !prat.length && !ferm.length) return '';
    var blocs = [], k = 0;
    if (h || ferm.length) {
      var auj = u.indexJour(new Date());
      var lignes = u.JOURS.map(function (j, n) {
        var txt = u.texteHoraires(i.horaires[j.id]);
        var cell = txt.split(' · ').map(function (x) { return '<span class="plage">' + e(x) + '</span>'; }).join(' · ');
        return txt ? '<tr' + (n === auj ? ' class="aujourdhui"' : '') + '><th scope="row">' + j.nom + '</th><td>' + cell + '</td></tr>' : '';
      }).join('');
      blocs.push('<div class="infos-bloc infos-horaires" data-r="carte" style="--i:' + (k++) + '"><h3>Horaires</h3>' +
        (h ? '<p class="statut" data-statut-pastille hidden></p>' : '') +
        ferm.map(function (f) { return '<p class="avis-fermeture">' + ico('calendrier') + '<span>' + e(texteFermeture(f)) + '</span></p>'; }).join('') +
        (lignes ? '<table class="horaires"><caption class="sr">Horaires d’ouverture</caption><tbody>' + lignes + '</tbody></table>' : '') + '</div>');
    }
    if (u.rempli(i.adresse)) {
      blocs.push('<div class="infos-bloc infos-adresse" data-r="carte" style="--i:' + (k++) + '"><h3>Adresse</h3><address>' + e(i.adresse) + '</address>' +
        (maps ? lienExterne(maps, ico('pin') + e(t.boutonItineraire || 'Itinéraire') + '<span class="sr"> (Google Maps)</span>', 'btn') : '') + '</div>');
    } else if (maps) {
      blocs.push('<div class="infos-bloc infos-adresse" data-r="carte" style="--i:' + (k++) + '"><h3>Nous trouver</h3>' + lienExterne(maps, ico('pin') + e(t.boutonItineraire || 'Itinéraire'), 'btn') + '</div>');
    }
    if (tel || mail) {
      blocs.push('<div class="infos-bloc infos-contact" data-r="carte" style="--i:' + (k++) + '"><h3>Contact</h3>' +
        (tel ? '<a class="infos-tel" href="' + tel + '">' + e(i.telephone) + '</a><div class="actions"><a class="btn" href="' + tel + '">' + ico('tel') + e(t.boutonAppeler || 'Appeler') + '</a></div>' : '') +
        (mail ? '<p class="infos-mail-ligne"><a class="infos-mail" href="mailto:' + e(mail) + '">' + ico('mail') + e(mail) + '</a></p>' : '') + '</div>');
    }
    if (prat.length) {
      blocs.push('<div class="infos-bloc infos-pratique" data-r="carte" style="--i:' + (k++) + '"><h3>Bon à savoir</h3><dl>' +
        prat.map(function (x) { return '<div><dt>' + x[1] + '</dt><dd>' + u.fmt(i[x[0]]) + '</dd></div>'; }).join('') + '</dl></div>');
    }
    return '<section id="infos" class="section infos"><div class="enveloppe">' + tete(t.infosTitre, '') + '<div class="infos-grille n' + blocs.length + '">' + blocs.join('') + '</div></div></section>';
  };

  R.contact = function (com) {
    var i = com.infos, r = com.reseaux, t = com.textes;
    var tel = u.lienTel(i.telephone), maps = itineraire(com), res = reseauxVisibles(com);
    var cmd = lienReseau(r.commander), resv = lienReseau(r.reserver);
    if (!tel && !maps && !res.length && !cmd && !resv) return '';
    var b = [];
    if (cmd) b.push(lienExterne(cmd, ico('panier') + e(t.boutonCommander || 'Commander'), 'btn'));
    if (resv) b.push(lienExterne(resv, ico('calendrier') + e(t.boutonReserver || 'Réserver'), 'btn' + (cmd ? ' btn-ligne' : '')));
    if (maps) b.push(lienExterne(maps, ico('pin') + e(t.boutonItineraire || 'Itinéraire') + '<span class="sr"> (Google Maps)</span>', 'btn' + (b.length ? ' btn-ligne' : '')));
    return '<section id="contact" class="section contact"><div class="enveloppe">' + titre(t.contactTitre, 'contact-titre') +
      (u.rempli(t.contactTexte) ? '<p data-r="bloc">' + u.fmt(t.contactTexte) + '</p>' : '') +
      (tel ? '<a class="contact-tel" href="' + tel + '" data-r="bloc">' + ico('tel') + '<span>' + e(i.telephone) + '</span></a>' : '') +
      (b.length ? '<div class="actions" data-r="bloc">' + b.join('') + '</div>' : '') +
      (res.length ? '<ul class="reseaux" data-r="bloc">' + res.map(function (x) { return '<li>' + lienExterne(x.url, ico(x.id), 'rond', x.nom) + '</li>'; }).join('') + '</ul>' : '') +
      '</div><p class="contact-geant" aria-hidden="true"><span>' + e(com.identite.nom) + '</span></p></section>';
  };

  /* ---------- En-tête, menu, pied, barre ---------- */
  var NAV = [['specialites', 'Spécialités'], ['produits', 'Produits'], ['histoire', 'Histoire'], ['galerie', 'Galerie'], ['services', 'Services'], ['avis', 'Avis'], ['infos', 'Infos pratiques'], ['contact', 'Contact']];
  function navLiens(com) {
    var ordre = com.sections.map(function (s) { return s.id; });
    return NAV.filter(function (x) { return etat.presentes[x[0]]; })
      .sort(function (a, b) { return ordre.indexOf(a[0]) - ordre.indexOf(b[0]); });
  }
  function htmlHaut(com) {
    var id = com.identite, i = com.infos, tel = u.lienTel(i.telephone);
    var ann = annoncesActives(com), annonce = '';
    if (ann.length && !annonceFermee(ann)) {
      annonce = '<div class="annonce">' + ann.map(function (a, n) { return '<p class="annonce-texte"' + (n ? ' hidden' : '') + '>' + u.fmt(a.texte) + '</p>'; }).join('') +
        '<button class="annonce-fermer" type="button" aria-label="Fermer l’annonce">' + ico('fermer') + '</button></div>';
    }
    var liens = navLiens(com), pleins = liens.filter(function (x) { return ['produits', 'histoire', 'services', 'infos', 'contact'].indexOf(x[0]) >= 0; });
    var logo = id.logo && id.logo.src ? '<img class="marque-logo" src="' + e(u.source(id.logo.src)) + '" alt="">' : '';
    return annonce + '<header class="entete"><div class="entete-int">' +
      '<a class="marque" href="#contenu" aria-label="' + e(id.nom) + ', haut de page">' + logo + '<span class="marque-nom">' + e(id.nom) + '</span></a>' +
      (pleins.length ? '<nav class="entete-nav" aria-label="Sections">' + pleins.map(function (x) { return '<a href="#' + x[0] + '">' + x[1] + '</a>'; }).join('') + '</nav>' : '') +
      '<div class="entete-actions">' +
      (tel ? '<a class="btn btn-appel" href="' + tel + '">' + ico('tel') + e(i.telephone) + '</a><a class="rond rond-tel" href="' + tel + '" aria-label="Appeler le ' + e(i.telephone) + '">' + ico('tel') + '</a>' : '') +
      (liens.length > 1 ? '<button class="rond rond-menu" type="button" aria-label="Ouvrir le menu" aria-expanded="false" aria-controls="menu-mobile">' + ico('menu') + '</button>' : '') +
      '</div></div></header>';
  }
  function htmlMenu(com) {
    var liens = navLiens(com);
    if (liens.length < 2) return '';
    var i = com.infos, tel = u.lienTel(i.telephone);
    var auj = u.texteHoraires(i.horaires[u.JOURS[u.indexJour(new Date())].id]);
    return '<div class="menu-mobile" id="menu-mobile" role="dialog" aria-modal="true" aria-label="Menu" hidden>' +
      '<button class="rond rond-fermer" type="button" aria-label="Fermer le menu">' + ico('fermer') + '</button>' +
      '<nav aria-label="Menu">' + liens.map(function (x) { return '<a href="#' + x[0] + '">' + x[1] + '</a>'; }).join('') + '</nav>' +
      '<div class="menu-infos">' + (auj ? '<p>' + ico('horloge') + ' Aujourd’hui : ' + auj + '</p>' : '') +
      (u.rempli(i.adresse) ? '<p>' + ico('pin') + ' ' + e(i.adresse) + '</p>' : '') +
      (tel ? '<a class="btn" href="' + tel + '">' + ico('tel') + e(com.textes.boutonAppeler || 'Appeler') + ' · ' + e(i.telephone) + '</a>' : '') + '</div></div>';
  }
  function htmlPied(com) {
    var id = com.identite, i = com.infos, t = com.textes, res = reseauxVisibles(com), tel = u.lienTel(i.telephone), mail = String(i.email || '').trim();
    var calme = BD.anim.calmeVisiteur();
    var col1 = '<div><p class="pied-nom">' + e(id.nom) + '</p>' + (u.rempli(id.slogan) ? '<p>' + e(u.brut(id.slogan)) + '</p>' : '') + (u.rempli(t.piedTexte) ? '<p>' + u.fmt(t.piedTexte) + '</p>' : '') + '</div>';
    var coord = (u.rempli(i.adresse) ? '<p>' + e(i.adresse) + '</p>' : '') + (tel ? '<p><a href="' + tel + '">' + e(i.telephone) + '</a></p>' : '') + (mail ? '<p><a href="mailto:' + e(mail) + '">' + e(mail) + '</a></p>' : '');
    var col3 = (res.length ? '<ul class="reseaux">' + res.map(function (x) { return '<li>' + lienExterne(x.url, ico(x.id), 'rond', x.nom) + '</li>'; }).join('') + '</ul>' : '') +
      (u.rempli(t.mentionsLegales) ? '<details><summary>Mentions légales</summary><p>' + u.fmt(t.mentionsLegales) + '</p></details>' : '') +
      '<p><button class="pied-bascule" type="button" data-bascule-calme aria-pressed="' + calme + '">' + (calme ? 'Réactiver les animations' : 'Réduire les animations') + '</button></p>';
    return '<div class="enveloppe"><div class="pied-grille">' + col1 + (coord ? '<div>' + coord + '</div>' : '') + '<div>' + col3 + '</div></div>' +
      '<p class="pied-signature">© ' + new Date().getFullYear() + ' ' + e(id.nom) + '</p>' +
      (com.options && com.options.mentionDemo ? '<p class="pied-demo">Site de démonstration : commerce fictif.</p>' : '') + '</div>';
  }
  function htmlBarre(com) {
    var t = com.textes, tel = u.lienTel(com.infos.telephone), maps = itineraire(com), l = [];
    if (tel) l.push('<a class="principal" href="' + tel + '">' + ico('tel') + '<span>' + e(t.boutonAppeler || 'Appeler') + '</span></a>');
    if (maps) l.push(lienExterne(maps, ico('pin') + '<span>' + e(t.boutonItineraire || 'Itinéraire') + '</span>', tel ? '' : 'principal'));
    if (etat.cibleProduits) l.push('<a href="#' + etat.cibleProduits + '">' + ico('plat') + '<span>Produits</span></a>');
    return l.join('');
  }

  /* ---------- Style ---------- */
  function assurer(couleur, fond, mini) {
    var x = couleur, vers = u.estSombre(fond) ? '#ffffff' : '#000000';
    for (var k = 1; k <= 20 && u.contraste(x, fond) < mini; k++) x = u.melange(couleur, vers, k * 0.05);
    return x;
  }
  var policesChargees = {};
  function chargerPolice(p) {
    if (!p || !p.bunny || policesChargees[p.bunny] || !navigator.onLine) return;
    policesChargees[p.bunny] = true;
    var l = document.createElement('link');
    l.rel = 'stylesheet';
    l.href = 'https://fonts.bunny.net/css?family=' + p.bunny + '&display=swap';
    l.onload = function () { setTimeout(S.ajuster, 200); if (document.fonts) document.fonts.ready.then(S.ajuster); };
    document.head.appendChild(l);
  }
  S.appliquerStyle = function (com) {
    var st = com.style, co = st.couleurs, d = document.documentElement;
    var sombre = u.estSombre(co.fond);
    var pt = BD.police(st.policeTitres), px = BD.police(st.policeTextes);
    chargerPolice(pt); chargerPolice(px);
    var filtres = { chaud: 'sepia(.16) saturate(1.12) contrast(1.02)', doux: 'saturate(.86) brightness(1.04) contrast(.95)', contraste: 'contrast(1.14) saturate(1.08)', 'noir-blanc': 'grayscale(1) contrast(1.06)' };
    var v = {
      '--c-fond': co.fond, '--c-texte': co.texte, '--c-principale': assurer(co.principale, co.fond, 3), '--c-secondaire': co.secondaire,
      '--c-boutons': co.boutons, '--c-boutons-texte': u.texteSur(co.boutons, [co.fond, co.texte]),
      '--c-cartes': co.cartes, '--c-cartes-texte': assurer(co.texte, co.cartes, 7),
      '--c-doux': assurer(u.melange(co.texte, co.fond, 0.3), co.fond, 4.6),
      '--c-ligne': u.rgba(co.texte, sombre ? 0.2 : 0.14),
      '--c-fond-2': u.melange(co.fond, co.texte, sombre ? 0.07 : 0.05),
      '--c-sur-principale': u.texteSur(co.principale, ['#ffffff', co.fond, co.texte]),
      '--c-accent-texte': assurer(co.principale, co.fond, 4.5),
      '--c-principale-sur-texte': assurer(co.principale, co.texte, 3),
      '--c-accent-photo': u.contraste(co.principale, '#140d08') >= 4.5 ? co.principale : u.melange(co.principale, '#ffffff', 0.55),
      '--degrade': 'linear-gradient(120deg,' + (st.degrade.de || co.principale) + ',' + (st.degrade.vers || co.secondaire) + ')',
      '--f-titres': pt.pile, '--f-accent': pt.accent, '--f-titres-poids': pt.poids || 600, '--f-titres-etirement': pt.etirement || 'normal',
      '--f-titres-casse': pt.casse || 'none', '--f-titres-espacement': pt.espacement || '-0.015em', '--f-textes': px.pile,
      '--t-titres': (num(st.tailleTitres, 100) / 100).toFixed(2), '--r-boutons': num(st.arrondiBoutons, 999) + 'px', '--r-cartes': num(st.arrondiCartes, 18) + 'px',
      '--filtre': filtres[st.filtrePhotos] || 'none'
    };
    Object.keys(v).forEach(function (k) { d.style.setProperty(k, v[k]); });
    d.classList.toggle('mode-sombre', sombre);
    d.classList.toggle('degrade', !!(st.degrade && st.degrade.actif));
    d.classList.toggle('grain', st.grain !== false);
    ['arche', 'arrondi', 'droit'].forEach(function (f) { d.classList.toggle('forme-' + f, (st.formePhotos || 'arche') === f); });
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', co.fond);
  };

  /* ---------- Rendu ---------- */
  var ORDRE_CALCUL = ['produits', 'specialites', 'histoire', 'galerie', 'categories', 'recit', 'bandeau', 'services', 'avis', 'infos', 'contact', 'accueil'];
  function zoneMenu() {
    var z = document.getElementById('menu-zone');
    if (!z) { z = document.createElement('div'); z.id = 'menu-zone'; document.body.insertBefore(z, document.getElementById('barre')); }
    return z;
  }
  function remplir(el, cle, html, changes) {
    if (cache[cle] === html && el.dataset.rendu) return;
    el.innerHTML = html;
    el.dataset.rendu = '1';
    cache[cle] = html;
    changes.push(el);
  }

  S.rendre = function (com, o) {
    o = o || {};
    c = com;
    if (o.rejouer) cache = {};
    S.appliquerStyle(com);
    BD.anim.configurer(com);
    etat = { presentes: {}, histoireAffichee: false, cibleProduits: '' };
    var visibles = {};
    com.sections.forEach(function (s) { visibles[s.id] = s.visible !== false; });
    var rendus = {};
    ORDRE_CALCUL.forEach(function (id) {
      if (id === 'accueil') etat.cibleProduits = etat.presentes.produits ? 'produits' : etat.presentes.specialites ? 'specialites' : '';
      if (!visibles[id] || !R[id]) return;
      var h = R[id](com);
      if (h) { rendus[id] = h; etat.presentes[id] = true; }
    });
    if (!etat.cibleProduits) etat.cibleProduits = etat.presentes.produits ? 'produits' : etat.presentes.specialites ? 'specialites' : '';
    var ordre = com.sections.filter(function (s) { return rendus[s.id]; }).map(function (s) { return s.id; });

    var main = document.getElementById('contenu'), changes = [], existants = {};
    Array.prototype.slice.call(main.children).forEach(function (el) { existants[el.dataset.zone] = el; });
    var precedent = null;
    ordre.forEach(function (id) {
      var el = existants[id];
      if (!el || cache['s:' + id] !== rendus[id]) {
        var tmp = document.createElement('div');
        tmp.innerHTML = rendus[id];
        var neuf = tmp.firstElementChild;
        neuf.dataset.zone = id;
        if (el) el.replaceWith(neuf);
        el = neuf;
        cache['s:' + id] = rendus[id];
        changes.push(el);
      }
      var attendu = precedent ? precedent.nextElementSibling : main.firstElementChild;
      if (attendu !== el) main.insertBefore(el, attendu);
      precedent = el;
      delete existants[id];
    });
    Object.keys(existants).forEach(function (id) { existants[id].remove(); delete cache['s:' + id]; });

    remplir(document.getElementById('haut'), 'haut', htmlHaut(com), changes);
    remplir(zoneMenu(), 'menu', htmlMenu(com), changes);
    remplir(document.getElementById('pied'), 'pied', htmlPied(com), changes);
    remplir(document.getElementById('barre'), 'barre', htmlBarre(com), changes);

    if (!premier && !o.rejouer) {
      changes.forEach(function (el) {
        el.querySelectorAll('[data-r]').forEach(function (x) { x.classList.add('vu'); });
        if (el.id === 'accueil') el.classList.add('sans-entree');
      });
    }
    changes.forEach(initZone);
    BD.anim.observer();
    document.title = u.rempli(com.identite.titreOnglet) ? com.identite.titreOnglet
      : com.identite.nom + ' — ' + BD.type(com.identite.type).nom.toLowerCase() + (u.rempli(com.identite.ville) ? ' à ' + com.identite.ville : '');
    majIcone(com);
    majRefs();
    S.majStatuts();
    mesurer();
    S.ajuster();
    majDefilement();
    premier = false;
    if (o.rejouer) window.scrollTo(0, 0);
  };
  S.commerce = function () { return c; };
  S.presentes = function () { return etat.presentes; };

  function majIcone(com) {
    var lien = document.querySelector('link[rel="icon"]');
    if (!lien) return;
    var href;
    if (com.identite.logo && com.identite.logo.src) href = u.source(com.identite.logo.src);
    else {
      var co = com.style.couleurs;
      href = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><circle cx="32" cy="32" r="31" fill="' + co.principale + '"/><text x="32" y="43" text-anchor="middle" font-family="Georgia,serif" font-size="34" font-style="italic" fill="' + u.texteSur(co.principale, ['#ffffff', co.fond]) + '">' + e(initiale(com.identite.nom)) + '</text></svg>');
    }
    if (lien.getAttribute('href') !== href) lien.setAttribute('href', href);
  }

  /* ---------- Mises à jour en direct ---------- */
  S.majImage = function (cle, ref) {
    var st = styleImg(num(ref.x, 50), num(ref.y, 50), num(ref.z, 1));
    document.querySelectorAll('img[data-img="' + cle + '"]').forEach(function (im) { im.setAttribute('style', st); });
  };
  S.majStatuts = function () {
    if (!c) return;
    var et = u.etatOuverture(c.infos);
    var eti = document.querySelector('[data-etiquette]');
    if (eti) {
      eti.classList.toggle('ouvert', et.etat === 'ouvert');
      eti.classList.toggle('ferme', et.etat !== 'ouvert');
      eti.querySelector('[data-statut-titre]').textContent = et.titre || 'Horaires';
      var det = eti.querySelector('[data-statut-detail]');
      det.textContent = et.detail || '';
      det.hidden = !et.detail;
    }
    document.querySelectorAll('[data-statut-pastille]').forEach(function (p) {
      p.hidden = et.etat === 'inconnu';
      p.classList.toggle('ferme', et.etat !== 'ouvert');
      p.textContent = et.titre + (et.detail ? ' · ' + et.detail : '');
    });
  };

  // Les titres ne doivent jamais dépasser de l'écran : on réduit si besoin.
  S.ajuster = function () {
    document.querySelectorAll('.accueil-titre, .titre-section, .contact-titre, .recit-mot, .vitrine-infos h3, .menu-mobile nav a').forEach(function (el) {
      el.style.fontSize = '';
      var k = 0;
      while (el.scrollWidth > el.clientWidth + 1 && k < 14) {
        el.style.fontSize = (parseFloat(getComputedStyle(el).fontSize) * 0.92).toFixed(1) + 'px';
        k++;
      }
    });
    document.querySelectorAll('.vitrine-geant, .contact-geant').forEach(function (el) { S.geant(el); });
  };
  S.geant = function (el) {
    var span = el.firstElementChild;
    if (!span || !el.clientWidth) return;
    el.style.fontSize = '100px';
    var w = span.getBoundingClientRect().width || 1;
    var max = el.classList.contains('vitrine-geant') ? Math.min(window.innerWidth * 0.3, 300) : Math.min(window.innerWidth * 0.34, 340);
    el.style.fontSize = Math.max(30, Math.min(max, 100 * el.clientWidth * 0.94 / w)).toFixed(1) + 'px';
  };
  function mesurer() {
    var d = document.documentElement;
    var ann = document.querySelector('.annonce');
    d.style.setProperty('--annonce-h', (ann ? ann.offsetHeight : 0) + 'px');
    var barre = document.getElementById('barre');
    var h = barre && barre.children.length && window.innerWidth < 900 ? barre.offsetHeight : 0;
    d.style.setProperty('--barre-h', h + 'px');
  }

  /* ---------- Défilement ---------- */
  var attente = false, dernierY = 0;
  function majRefs() {
    refs.haut = document.getElementById('haut');
    refs.entete = document.querySelector('.entete');
    refs.accueil = document.getElementById('accueil');
    refs.photo = !!document.querySelector('.accueil.avec-photo');
    refs.recit = document.getElementById('recit');
    refs.etapes = refs.recit ? Array.prototype.slice.call(refs.recit.querySelectorAll('.recit-etape')) : [];
    refs.barres = refs.recit ? Array.prototype.slice.call(refs.recit.querySelectorAll('.recit-progression i')) : [];
    refs.geant = document.querySelector('.contact-geant');
    refs.etiquette = document.querySelector('[data-etiquette]');
  }
  function surDefilement() {
    if (attente) return;
    attente = true;
    requestAnimationFrame(function () { attente = false; majDefilement(); });
  }
  function majDefilement() {
    var y = window.scrollY || 0, h = window.innerHeight, anime = document.documentElement.classList.contains('anime');
    if (refs.entete) {
      var solide = y > 12 || !refs.accueil;
      refs.entete.classList.toggle('solide', solide);
      refs.entete.classList.toggle('sur-photo', !solide && refs.photo);
    }
    if (refs.haut) refs.haut.classList.toggle('reduit', y > Math.min(260, h * 0.35));
    if (refs.recit && anime && refs.etapes.length) {
      var r = refs.recit.getBoundingClientRect();
      if (r.bottom > 0 && r.top < h) {
        var total = Math.max(1, r.height - h), p = Math.min(1, Math.max(0, -r.top / total)), n = refs.etapes.length;
        var pos = p * n, idx = Math.min(n - 1, Math.floor(pos)), local = Math.min(1, pos - idx);
        refs.etapes.forEach(function (et, i) {
          et.classList.toggle('actif', i === idx);
          if (i === idx) { var im = et.querySelector('.recit-media img'); if (im) im.style.setProperty('--kb', (1.1 - 0.1 * local).toFixed(4)); }
        });
        refs.barres.forEach(function (b, i) { b.classList.toggle('actif', i <= idx); });
      }
    }
    if (refs.geant && anime) {
      var g = refs.geant.getBoundingClientRect();
      if (g.top < h && g.bottom > 0) {
        var pg = Math.min(1, Math.max(0, (h - g.top) / (g.height + h * 0.25)));
        refs.geant.style.setProperty('--monte', ((1 - pg) * 60).toFixed(1) + 'px');
      }
    }
    if (refs.etiquette && anime && y < h) BD.anim.secouer(refs.etiquette, y - dernierY);
    if (anime && y > dernierY) BD.anim.finDePage();
    dernierY = y;
  }

  /* ---------- Interactions par zone ---------- */
  function initZone(el) {
    var z = el.dataset.zone || el.id;
    if (z === 'accueil') initAccueil(el);
    else if (z === 'specialites') initVitrine(el);
    else if (z === 'produits') initProduits(el);
    else if (z === 'categories') initCategories(el);
    else if (z === 'galerie') initGalerie(el);
    else if (z === 'bandeau') initBandeau(el);
    else if (z === 'histoire') initHistoire(el);
    else if (el.id === 'haut') initHaut(el);
    else if (el.id === 'menu-zone') initMenu(el);
    else if (el.id === 'pied') initPied(el);
    else if (el.id === 'barre') initBarre();
  }

  var ioBarre = null;
  function initBarre() {
    var barre = document.getElementById('barre');
    if (ioBarre) ioBarre.disconnect();
    var cible = document.querySelector('.accueil-actions') || document.querySelector('.accueil-titre');
    if (!cible || !('IntersectionObserver' in window)) { barre.classList.add('visible'); document.documentElement.classList.add('barre-visible'); mesurer(); return; }
    ioBarre = new IntersectionObserver(function (l) {
      var vis = !l[0].isIntersecting && l[0].boundingClientRect.top < 0;
      barre.classList.toggle('visible', vis);
      document.documentElement.classList.toggle('barre-visible', vis);
    });
    ioBarre.observe(cible);
    mesurer();
  }
  function initAccueil(sec) {
    initBarre();
    BD.anim.etiquette(sec.querySelector('[data-etiquette]'));
    BD.anim.farine(sec.querySelector('.accueil-farine'), sec);
    var v = sec.querySelector('.accueil-media video'), bp = sec.querySelector('.accueil-pause');
    if (v) {
      v.muted = true;
      if (BD.anim.estAnime()) { var pr = v.play(); if (pr && pr.catch) pr.catch(function () {}); } else v.removeAttribute('autoplay');
      if (bp) {
        majBoutonVideo(bp, v, true);
        bp.addEventListener('click', function () {
          if (v.paused) { v.play(); } else { v.pause(); }
          majBoutonVideo(bp, v, true);
        });
        v.addEventListener('play', function () { majBoutonVideo(bp, v, true); });
        v.addEventListener('pause', function () { majBoutonVideo(bp, v, true); });
      }
    }
  }
  function majBoutonVideo(b, v, rond) {
    var lecture = v.paused;
    b.setAttribute('aria-label', lecture ? 'Lire la vidéo' : 'Mettre la vidéo en pause');
    b.innerHTML = ico(lecture ? 'lecture' : 'pause') + (rond ? '' : '<span>' + (lecture ? 'Lecture' : 'Pause') + '</span>');
  }
  function initHistoire(sec) {
    BD.anim.compteurs(sec);
    var v = sec.querySelector('.video-cadre video'), b = sec.querySelector('.video-bouton');
    if (!v) return;
    v.muted = true;
    var voulu = BD.anim.estAnime();
    b.addEventListener('click', function () {
      voulu = v.paused;
      if (v.paused) v.play(); else v.pause();
    });
    v.addEventListener('play', function () { majBoutonVideo(b, v); });
    v.addEventListener('pause', function () { majBoutonVideo(b, v); });
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (l) {
        if (l[0].isIntersecting && voulu) { var p = v.play(); if (p && p.catch) p.catch(function () {}); }
        else if (!l[0].isIntersecting && !v.paused) v.pause();
      }, { threshold: 0.35 }).observe(v);
    }
  }
  function initBandeau(sec) {
    var b = sec.querySelector('.bandeau-pause');
    if (!b) return;
    b.addEventListener('click', function () {
      var p = sec.classList.toggle('en-pause');
      b.setAttribute('aria-pressed', p);
      b.setAttribute('aria-label', p ? 'Relancer le bandeau' : 'Mettre le bandeau en pause');
      b.innerHTML = ico(p ? 'lecture' : 'pause');
    });
  }
  function initVitrine(sec) {
    var piste = sec.querySelector('.vitrine-piste'), items = Array.prototype.slice.call(piste.children);
    var geant = sec.querySelector('.vitrine-geant'), compteur = sec.querySelector('[data-n]');
    var points = Array.prototype.slice.call(sec.querySelectorAll('.vitrine-points button'));
    var courant = 0, attenteV = false;
    function activer(i) {
      courant = i;
      var it = items[i];
      sec.style.setProperty('--v-fond', it.dataset.fond);
      sec.style.setProperty('--v-texte', it.dataset.texte);
      items.forEach(function (x, k) { x.classList.toggle('actif', k === i); });
      points.forEach(function (p, k) { if (k === i) p.setAttribute('aria-current', 'true'); else p.removeAttribute('aria-current'); });
      if (compteur) compteur.textContent = deux(i + 1);
      BD.anim.changerTexte(geant.firstElementChild, it.dataset.nom, function () { S.geant(geant); });
    }
    function maj() {
      var centre = piste.scrollLeft + piste.clientWidth / 2, best = 0, dmin = Infinity;
      var leger = !BD.anim.estAnime() || document.documentElement.classList.contains('allege');
      items.forEach(function (it, i) {
        var d = Math.abs(it.offsetLeft + it.offsetWidth / 2 - centre);
        if (d < dmin) { dmin = d; best = i; }
        if (!leger) {
          var k = Math.min(1, d / it.offsetWidth);
          it.style.setProperty('--echelle', (1 - k * 0.1).toFixed(3));
          it.style.setProperty('--opa', (1 - k * 0.55).toFixed(3));
        }
      });
      if (best !== courant) activer(best);
    }
    function aller(i) {
      var it = items[Math.max(0, Math.min(items.length - 1, i))];
      piste.scrollTo({ left: it.offsetLeft - (piste.clientWidth - it.offsetWidth) / 2, behavior: BD.anim.estAnime() ? 'smooth' : 'auto' });
    }
    piste.addEventListener('scroll', function () {
      if (attenteV) return;
      attenteV = true;
      requestAnimationFrame(function () { attenteV = false; maj(); });
    }, { passive: true });
    sec.querySelectorAll('[data-dir]').forEach(function (b) {
      b.addEventListener('click', function () { aller((courant + parseInt(b.dataset.dir, 10) + items.length) % items.length); });
    });
    points.forEach(function (p, i) { p.addEventListener('click', function () { aller(i); }); });
    requestAnimationFrame(function () { S.geant(geant); maj(); });
  }
  function initProduits(sec) {
    var onglets = Array.prototype.slice.call(sec.querySelectorAll('.onglet'));
    if (!onglets.length) return;
    var liste = sec.querySelector('.onglets');
    function choisir(i, focus) {
      var ancien = null;
      onglets.forEach(function (o, k) {
        var p = document.getElementById(o.getAttribute('aria-controls'));
        if (o.getAttribute('aria-selected') === 'true' && k !== i) ancien = p;
        o.setAttribute('aria-selected', k === i);
        o.tabIndex = k === i ? 0 : -1;
      });
      var o = onglets[i], neuf = document.getElementById(o.getAttribute('aria-controls'));
      if (ancien !== neuf) BD.anim.basculer(ancien, neuf);
      if (focus) o.focus();
      liste.scrollTo({ left: o.offsetLeft - (liste.clientWidth - o.offsetWidth) / 2, behavior: BD.anim.estAnime() ? 'smooth' : 'auto' });
      // Si on était descendu dans la liste, on remonte au début de la nouvelle catégorie.
      var hautH = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--haut-h')) || 64;
      if (liste.getBoundingClientRect().top <= hautH + 2 && neuf.getBoundingClientRect().top < hautH + liste.offsetHeight) {
        window.scrollTo({ top: window.scrollY + neuf.getBoundingClientRect().top - hautH - liste.offsetHeight - 8, behavior: 'auto' });
      }
    }
    onglets.forEach(function (o, i) {
      o.addEventListener('click', function () { choisir(i); });
      o.addEventListener('keydown', function (ev) {
        var k = { ArrowRight: 1, ArrowLeft: -1, Home: -99, End: 99 }[ev.key];
        if (k === undefined) return;
        ev.preventDefault();
        var n = k === -99 ? 0 : k === 99 ? onglets.length - 1 : (i + k + onglets.length) % onglets.length;
        choisir(n, true);
      });
    });
    S.choisirCategorie = function (id) {
      var i = onglets.map(function (o) { return o.dataset.cat; }).indexOf(id);
      if (i >= 0) choisir(i);
    };
  }
  function initCategories(sec) {
    sec.querySelectorAll('a.categorie').forEach(function (a) {
      a.addEventListener('click', function (ev) {
        var cible = document.getElementById('produits');
        if (!cible) return;
        ev.preventDefault();
        if (S.choisirCategorie) S.choisirCategorie(a.dataset.cat);
        cible.scrollIntoView({ behavior: BD.anim.estAnime() ? 'smooth' : 'auto', block: 'start' });
      });
    });
  }
  function initGalerie(sec) {
    var items = Array.prototype.slice.call(sec.querySelectorAll('.galerie-item'));
    items.forEach(function (b, i) { b.addEventListener('click', function () { visionneuse(items, i); }); });
  }
  function visionneuse(items, depart) {
    var d = document.getElementById('visionneuse');
    if (!d || typeof d.showModal !== 'function') return;
    var i = depart, n = items.length;
    d.innerHTML = '<div class="visionneuse-int"><img alt=""><button class="rond v-fermer" type="button" aria-label="Fermer">' + ico('fermer') + '</button>' +
      (n > 1 ? '<button class="rond v-prec" type="button" aria-label="Photo précédente">' + ico('prec') + '</button><button class="rond v-suiv" type="button" aria-label="Photo suivante">' + ico('suiv') + '</button><p class="v-compteur" aria-live="polite"></p>' : '') + '</div>';
    var im = d.querySelector('img'), cpt = d.querySelector('.v-compteur');
    function montrer(k) {
      i = (k + n) % n;
      var source = items[i].querySelector('img');
      im.src = source.currentSrc || source.src;
      im.alt = source.alt || '';
      if (cpt) cpt.textContent = (i + 1) + ' / ' + n;
    }
    function fermer() { d.close(); }
    d.querySelector('.v-fermer').addEventListener('click', fermer);
    if (n > 1) {
      d.querySelector('.v-prec').addEventListener('click', function () { montrer(i - 1); });
      d.querySelector('.v-suiv').addEventListener('click', function () { montrer(i + 1); });
    }
    d.onkeydown = function (ev) { if (ev.key === 'ArrowLeft') montrer(i - 1); if (ev.key === 'ArrowRight') montrer(i + 1); };
    d.onclick = function (ev) { if (ev.target === d || ev.target.classList.contains('visionneuse-int')) fermer(); };
    var x0 = null;
    var zone = d.querySelector('.visionneuse-int');
    zone.addEventListener('pointerdown', function (ev) { x0 = ev.clientX; });
    zone.addEventListener('pointerup', function (ev) {
      if (x0 === null) return;
      var dx = ev.clientX - x0; x0 = null;
      if (Math.abs(dx) > 50 && n > 1) montrer(i + (dx < 0 ? 1 : -1));
    });
    d.onclose = function () { document.documentElement.style.overflow = ''; items[i].focus(); };
    montrer(i);
    document.documentElement.style.overflow = 'hidden';
    d.showModal();
  }
  function initHaut(el) {
    mesurer();
    var ann = el.querySelector('.annonce');
    if (ann) {
      var textes = Array.prototype.slice.call(ann.querySelectorAll('.annonce-texte')), k = 0, minuterie = null;
      ann.querySelector('.annonce-fermer').addEventListener('click', function () {
        try { sessionStorage.setItem('bd-annonce-fermee', cleAnnonces(annoncesActives(c))); } catch (er) { /* rien */ }
        clearInterval(minuterie);
        ann.remove();
        mesurer();
      });
      if (textes.length > 1 && BD.anim.estAnime()) {
        var pause = false;
        ann.addEventListener('pointerenter', function () { pause = true; });
        ann.addEventListener('pointerleave', function () { pause = false; });
        minuterie = setInterval(function () {
          if (pause || !document.body.contains(ann)) return;
          textes[k].hidden = true; k = (k + 1) % textes.length; textes[k].hidden = false;
        }, 5000);
      }
    }
    var bm = el.querySelector('.rond-menu');
    if (bm) bm.addEventListener('click', function () { ouvrirMenu(true); });
  }
  function ouvrirMenu(ouvrir) {
    var m = document.getElementById('menu-mobile'), bm = document.querySelector('.rond-menu');
    if (!m) return;
    m.hidden = !ouvrir;
    if (bm) bm.setAttribute('aria-expanded', ouvrir);
    document.documentElement.style.overflow = ouvrir ? 'hidden' : '';
    if (ouvrir) { var a = m.querySelector('nav a'); if (a) a.focus(); } else if (bm) bm.focus();
  }
  function initMenu(zone) {
    var m = zone.querySelector('.menu-mobile');
    if (!m) return;
    m.querySelector('.rond-fermer').addEventListener('click', function () { ouvrirMenu(false); });
    m.querySelectorAll('nav a').forEach(function (a) {
      a.addEventListener('click', function () { m.hidden = true; document.documentElement.style.overflow = ''; });
    });
    m.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape') ouvrirMenu(false);
      if (ev.key === 'Tab') {
        var f = m.querySelectorAll('a, button'), premierF = f[0], dernier = f[f.length - 1];
        if (ev.shiftKey && document.activeElement === premierF) { ev.preventDefault(); dernier.focus(); }
        else if (!ev.shiftKey && document.activeElement === dernier) { ev.preventDefault(); premierF.focus(); }
      }
    });
  }
  function initPied(el) {
    var b = el.querySelector('[data-bascule-calme]');
    if (b) b.addEventListener('click', function () {
      BD.anim.basculerCalme();
      if (c) S.rendre(c, { rejouer: false });
    });
  }

  /* ---------- Démarrage (une seule fois) ---------- */
  S.init = function () {
    window.addEventListener('scroll', surDefilement, { passive: true });
    var redim = u.retarder(function () { mesurer(); S.ajuster(); majDefilement(); }, 160);
    window.addEventListener('resize', redim);
    window.addEventListener('orientationchange', redim);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { S.ajuster(); });
    setInterval(S.majStatuts, 30000);
    document.addEventListener('pointerdown', function (ev) {
      var b = ev.target.closest && ev.target.closest('.btn');
      if (!b) return;
      b.classList.remove('presse');
      void b.offsetWidth;
      b.classList.add('presse');
      setTimeout(function () { b.classList.remove('presse'); }, 700);
    }, { passive: true });
  };
})();
