/* Affichage du site (version 3).
   Palette fermée : fond, surface, texte et accent choisis dans le panneau ; tout le reste en est calculé.
   Des scènes plein écran : produit détouré, film au défilement, carte, anneau de photos.
   Chaque section est un morceau de HTML : seules celles qui changent sont remplacées. Une section vide n'est pas affichée. */
(function () {
  'use strict';
  var u = BD.u, A = BD.anim;
  var S = BD.site = {};
  var html = document.documentElement;
  var c = null, cache = {}, premier = true, etat = { presentes: {} }, arrets = {}, redims = {};
  var intro = { el: null, actif: false, pret: false, debut: 0, entree: null };
  var refs = {};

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
    return '<img' + (o.classe ? ' class="' + o.classe + '"' : '') + ' src="' + e(u.source(ref.src)) + '" alt="' + e(o.alt != null ? o.alt : (ref.alt || '')) + '"' +
      (o.cle ? ' data-img="' + e(o.cle) + '"' : '') +
      (o.prioritaire ? ' fetchpriority="high" decoding="async"' : ' loading="lazy" decoding="async"') +
      ' draggable="false" style="' + styleImg(x, y, z) + '">';
  }
  // Coupe un texte long en deux lignes équilibrées (pour les très grands titres).
  function equilibrer(texte, max) {
    var t = String(texte || '').trim();
    if (/\n/.test(t) || t.length <= (max || 11)) return t;
    var mots = t.split(/\s+/);
    if (mots.length < 2) return t;
    var best = 1, ecart = Infinity;
    for (var k = 1; k < mots.length; k++) {
      var a = mots.slice(0, k).join(' ').length, b = mots.slice(k).join(' ').length, d = Math.max(a, b);
      if (d < ecart) { ecart = d; best = k; }
    }
    return mots.slice(0, best).join(' ') + '\n' + mots.slice(best).join(' ');
  }
  // Titre découpé en mots (pour les animations) ; *mots* = mot souligné en contour.
  function titreHTML(s) {
    var h = '', m = 0;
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
      h += accent ? '<em class="accent">' + morceau + '</em>' : morceau;
    });
    return h;
  }
  S.titreHTML = titreHTML;
  function titre(texte, classe, niveau) {
    if (!u.rempli(texte)) return '';
    niveau = niveau || 'h2';
    return '<' + niveau + ' class="' + (classe || 'titre-section') + '" data-r="titre">' + titreHTML(texte) + '</' + niveau + '>';
  }
  function geant(texte, classe, o) {
    o = o || {};
    var b = o.balise || 'p';
    return '<' + b + ' class="geant ' + (classe || '') + '"' + (o.cache ? ' aria-hidden="true"' : '') + (o.r ? ' data-r="titre"' : '') +
      ' data-hmax="' + (o.hmax || 0.3) + '"><span>' + titreHTML(equilibrer(texte, o.max)) + '</span></' + b + '>';
  }
  function intro2(texte) { return u.rempli(texte) ? '<p class="intro" data-r="bloc" style="--i:2">' + u.fmt(texte) + '</p>' : ''; }
  function tete(t, i) { var h = titre(t) + intro2(i); return h ? '<div class="tete-section">' + h + '</div>' : ''; }
  function etoiles(n) {
    var r = Math.round(n), s = '';
    for (var i = 1; i <= 5; i++) s += '<svg class="' + (i <= r ? 'pleine' : 'vide') + '" aria-hidden="true" focusable="false"><use href="#i-etoile"></use></svg>';
    return '<span class="etoiles" role="img" aria-label="' + e(String(n).replace('.', ',')) + ' sur 5">' + s + '</span>';
  }
  function lienExterne(href, contenu, classe, etiquette, attrs) {
    return '<a class="' + (classe || '') + '" href="' + e(href) + '" target="_blank" rel="noopener"' + (etiquette ? ' aria-label="' + e(etiquette) + '"' : '') + (attrs || '') + '>' + contenu + '</a>';
  }
  function surArret(zone, fn) { (arrets[zone] = arrets[zone] || []).push(fn); }
  function arreter(zone) {
    (arrets[zone] || []).forEach(function (f) { try { f(); } catch (er) { /* rien */ } });
    arrets[zone] = [];
    delete redims[zone];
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
    if (autres.length) res.push({ id: 'autres', nom: res.length ? 'Autres' : 'Tout', description: '', produits: autres });
    return res;
  }
  S.groupes = groupes;
  function itineraire(com) {
    var m = com.reseaux && com.reseaux.maps;
    return u.lienMaps({ lienMaps: com.infos.lienMaps || (m && m.visible !== false ? m.url : ''), adresse: com.infos.adresse });
  }
  S.itineraire = itineraire;
  function lienReseau(r) { return r && r.visible !== false ? u.url(r.url) : ''; }
  // Un lien vers la page d'accueil d'un réseau (« https://www.instagram.com/ ») ne mène à aucun compte : il n'est pas affiché.
  function versUnCompte(url) {
    try { var x = new URL(url); return x.pathname.replace(/\/+$/, '').length > 1 || x.search.length > 1; } catch (er) { return false; }
  }
  function reseauxVisibles(com) {
    return [['instagram', 'Instagram'], ['facebook', 'Facebook'], ['tiktok', 'TikTok']].map(function (x) {
      var url = lienReseau(com.reseaux[x[0]]);
      return url && versUnCompte(url) ? { id: x[0], nom: x[1], url: url } : null;
    }).filter(Boolean);
  }
  // Une adresse e-mail d'exemple (domaine .example, .test, .invalid) n'est jamais affichée.
  function emailVisible(i) {
    var m = String((i && i.email) || '').trim();
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(m) && !/\.(example|test|invalid|localhost)$/i.test(m) ? m : '';
  }
  function sectionVisible(com, id) { return com.sections.some(function (s) { return s.id === id && s.visible !== false; }); }
  // Le mot géant derrière le produit : celui choisi, sinon le mot le plus parlant du nom.
  function motGeant(p) {
    if (u.rempli(p.geant)) return u.brut(p.geant);
    var mots = u.brut(p.nom).split(/\s+/).map(function (m) { return m.replace(/[«»"“”,.;:!?()]/g, ''); }).filter(Boolean);
    if (!mots.length) return '';
    if (mots[0].length >= 5) return mots[0];
    return mots.reduce(function (a, b) { return b.length > a.length ? b : a; }, mots[0]);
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
  var PRIORITE_BADGES = ['rupture', 'promo', 'nouveau', 'specialite', 'populaire', 'maison'];
  function badges(p, max) {
    var noms = {};
    BD.BADGES.forEach(function (b) { noms[b.id] = b.nom; });
    var l = PRIORITE_BADGES.filter(function (id) { return p.badges && p.badges[id]; }).slice(0, max || 2);
    return l.length ? '<ul class="tags" aria-label="Étiquettes">' + l.map(function (id) { return '<li class="tag tag-' + id + '">' + e(noms[id]) + '</li>'; }).join('') + '</ul>' : '';
  }
  function prixHTML(p, classe) {
    var prix = u.prix(p.prix), ancien = u.prix(p.ancienPrix);
    if (!prix) return '';
    return '<span class="' + classe + '">' + (ancien && ancien !== prix ? '<s><span class="sr">Prix habituel : </span>' + e(ancien) + '</s> <span class="sr">Prix actuel : </span>' : '') + e(prix) + '</span>';
  }
  function sloganDe(com) {
    var id = com.identite;
    return u.brut(id.slogan) || (BD.type(id.type).nom + (u.rempli(id.ville) ? ' · ' + u.brut(id.ville) : ''));
  }
  function titrePage(com) {
    var id = com.identite;
    return u.rempli(com.textes.heroTitre) ? u.brut(com.textes.heroTitre) : id.nom + ' — ' + sloganDe(com);
  }

  /* ---------- Sections ---------- */
  var R = {};

  function actionsAccueil(com) {
    var t = com.textes, tel = u.lienTel(com.infos.telephone), maps = itineraire(com), l = [];
    if (tel) l.push('<a class="btn btn-accent" data-aimant href="' + tel + '">' + ico('tel') + '<span>' + e(t.boutonAppeler || 'Appeler') + '</span></a>');
    if (etat.cibleProduits) l.push('<a class="btn ' + (tel ? 'btn-ligne' : 'btn-plein') + '" data-aimant href="#' + etat.cibleProduits + '"><span>' + e(t.boutonProduits || 'Voir la carte') + '</span>' + ico('fleche') + '</a>');
    if (!tel && maps) l.push(lienExterne(maps, ico('pin') + '<span>' + e(t.boutonItineraire || 'Itinéraire') + '</span><span class="sr"> (Google Maps)</span>', 'btn btn-ligne', '', ' data-aimant'));
    return l.length ? '<div class="v-actions">' + l.join('') + '</div>' : '';
  }
  function macaronHTML(com) {
    var o = com.options || {}, t = com.textes, id = com.identite;
    if (o.macaron === false) return '';
    var texte = u.brut(t.macaron) || u.brut(id.specialite) || (BD.type(id.type).nom + (u.rempli(id.ville) ? ' ✦ ' + u.brut(id.ville) : ''));
    if (!texte) return '';
    if (!/[✦·•*]\s*$/.test(texte)) texte += ' ✦';
    var tm = texte + ' ';
    var fs = Math.max(7, Math.min(11.5, 290 / (tm.length * 0.66)));
    return '<div class="macaron" aria-hidden="true"><div class="macaron-tourne"><svg viewBox="0 0 120 120">' +
      '<defs><path id="macaron-cercle" d="M60,60 m-46,0 a46,46 0 1,1 92,0 a46,46 0 1,1 -92,0"/></defs>' +
      '<circle class="macaron-fond" cx="60" cy="60" r="59"/><text style="font-size:' + fs.toFixed(1) + 'px"><textPath href="#macaron-cercle" textLength="286" lengthAdjust="spacing">' + e(tm) + '</textPath></text></svg></div>' +
      '<span class="macaron-coeur">' + e(initiale(id.nom)) + '</span></div>';
  }
  function lettresMot(mot) {
    return Array.from(String(mot)).map(function (ch, k) {
      return '<span class="l" style="--k:' + k + '">' + (ch === ' ' ? '&nbsp;' : e(ch)) + '</span>';
    }).join('');
  }
  function motHTML(mot) {
    var l = lettresMot(mot);
    return '<span class="v-rang contour"><span>' + l + '</span></span><span class="v-rang plein"><span>' + l + '</span></span><span class="v-rang contour"><span>' + l + '</span></span>';
  }

  R.accueil = function (com) {
    var prods = produitsVisibles(com).filter(function (p) { return p.vitrine && p.photo && p.photo.src; });
    return prods.length ? accueilVitrine(com, prods) : accueilPhoto(com);
  };

  function accueilVitrine(com, prods) {
    var id = com.identite;
    var items = prods.map(function (p) { return { p: p, mot: motGeant(p), det: BD.estDetouree(p.photo, p) }; });
    var a = items[0], n = items.length;
    var produits = items.map(function (x, i) {
      return '<figure class="v-produit' + (i ? '' : ' actif') + (x.det ? ' detoure' : ' en-cadre') + '" data-i="' + i + '" data-mot="' + e(x.mot) + '" data-nom="' + e(x.p.nom) + '" data-prix="' + e(u.prix(x.p.prix)) + '"' + (i ? ' aria-hidden="true"' : '') + '>' +
        '<div class="v-flotte">' + img(x.p.photo, { alt: x.p.photo.alt || x.p.nom, cle: 'produits:' + x.p.id, prioritaire: i === 0, classe: 'v-img' }) + '</div></figure>';
    }).join('');
    var infos = items.map(function (x, i) {
      var p = x.p;
      return '<div class="v-info' + (i ? ' cachee' : '') + '" data-i="' + i + '"' + (i ? ' aria-hidden="true"' : '') + '>' +
        '<div class="v-titre"><h2 class="v-nom">' + e(p.nom) + '</h2>' + prixHTML(p, 'v-prix') + '</div>' +
        (u.rempli(p.description) ? '<p class="v-desc">' + u.fmt(p.description) + '</p>' : '') + '</div>';
    }).join('');
    // Les produits changent seulement quand on le demande (flèches, vignettes, glisser, toucher) : rien ne défile tout seul.
    var nav = n > 1 ? '<div class="v-nav">' +
      '<p class="v-compteur" aria-hidden="true"><span data-n>01</span><span class="v-sur"> / ' + deux(n) + '</span></p>' +
      '<div class="v-progression" aria-hidden="true">' + items.map(function (x, i) { return '<i' + (i ? '' : ' class="actif"') + '><b></b></i>'; }).join('') + '</div>' +
      '<div class="v-boutons">' +
      '<button class="rond v-prec" type="button" aria-label="Produit précédent">' + ico('prec') + '</button>' +
      '<button class="rond v-suiv" type="button" aria-label="Produit suivant">' + ico('suiv') + '</button></div></div>' : '';
    var vignettes = n > 1 ? '<div class="v-vignettes">' + items.map(function (x, i) {
      return '<button class="v-vignette' + (x.det ? '' : ' photo') + '" type="button" data-i="' + i + '" aria-label="Voir : ' + e(x.p.nom) + '"' + (i ? '' : ' aria-current="true"') + '>' + img(x.p.photo, { alt: '' }) + '</button>';
    }).join('') + '</div>' : '';
    return '<section id="accueil" class="accueil vitrine" aria-label="Nos produits">' +
      '<h1 class="sr">' + e(titrePage(com)) + '</h1>' +
      '<div class="v-geant" aria-hidden="true"><div class="v-disque"></div><div class="v-geant-int"><div class="v-mot">' + motHTML(a.mot) + '</div></div></div>' +
      '<div class="v-scene"><div class="v-parallax"><div class="v-tilt">' + produits + '</div></div>' + macaronHTML(com) + '</div>' +
      '<p class="v-slogan">' + e(sloganDe(com)) + '</p>' +
      '<div class="v-bas"><div class="v-gauche">' + (u.rempli(id.accroche) ? '<p class="v-accroche">' + u.fmt(id.accroche) + '</p>' : '') + actionsAccueil(com) + '</div>' +
      '<div class="v-droite">' + nav + '<div class="v-infos">' + infos + '</div>' + vignettes + '</div></div>' +
      '</section>';
  }

  function accueilPhoto(com) {
    var id = com.identite, ph = com.photos;
    var p = ph.accueil && ph.accueil.src ? ph.accueil : null;
    var v = ph.video && ph.video.src && ph.video.fondAccueil ? ph.video : null;
    // La vidéo de fond est lue une fois (pas de boucle sans fin), avec un bouton pause.
    var media = v ? '<video class="ap-video" src="' + e(u.source(v.src)) + '"' + (p ? ' poster="' + e(u.source(p.src)) + '"' : '') + ' muted playsinline autoplay preload="auto" aria-hidden="true"></video>'
      : p ? img(p, { prioritaire: true, cle: 'photos.accueil', classe: 'ap-img' }) : '';
    var nom = u.rempli(com.textes.heroTitre) ? com.textes.heroTitre : id.nom;
    return '<section id="accueil" class="accueil accueil-photo' + (media ? ' avec-media' : '') + '" aria-label="Accueil">' +
      (media ? '<div class="ap-media">' + media + '</div><div class="ap-voile" aria-hidden="true"></div>' : '') +
      '<div class="ap-contenu"><p class="v-slogan">' + e(sloganDe(com)) + '</p>' +
      geant(u.brut(nom), 'ap-titre', { balise: 'h1', hmax: 0.3, max: 10 }) +
      (u.rempli(id.accroche) ? '<p class="ap-accroche">' + u.fmt(id.accroche) + '</p>' : '') + actionsAccueil(com) +
      (v ? '<button class="rond ap-pause" type="button" aria-label="Mettre la vidéo en pause">' + ico('pause') + '</button>' : '') +
      '</div>' + macaronHTML(com) + '</section>';
  }

  // Le bandeau : une ligne fixe et calme (plus de texte qui défile en boucle).
  R.bandeau = function (com) {
    var items = String(com.textes.bandeau || '').split(/\s*[✦•|\n]\s*/).map(function (s) { return s.trim(); }).filter(Boolean);
    if (!items.length) return '';
    return '<section id="bandeau" class="section bandeau" aria-label="En bref"><div class="enveloppe"><ul class="bandeau-liste" data-r="bloc">' +
      items.map(function (x) { return '<li>' + e(x) + '</li>'; }).join('') + '</ul></div></section>';
  };

  R.recit = function (com) {
    var et = (com.recit || []).filter(function (r) { return (r.film && BD.film(r.film)) || (r.photo && r.photo.src) || u.rempli(r.mot) || u.rempli(r.phrase); });
    if (!et.length) return '';
    var n = et.length, anime = A.estAnime();
    var etapes = et.map(function (r, i) {
      var f = r.film && BD.film(r.film), media = '';
      if (f) {
        var k = anime ? '00' : '30';
        media = '<picture class="recit-affiche"><source media="(orientation: portrait)" srcset="images/film/' + f.id + '/m' + k + '.webp">' +
          '<img src="images/film/' + f.id + '/d' + k + '.webp" alt="' + e(f.nom) + '"' + (i ? ' loading="lazy"' : '') + ' decoding="async" draggable="false"></picture>' +
          (anime ? '<canvas class="recit-film" aria-hidden="true"></canvas>' : '');
      } else if (r.photo && r.photo.src) {
        media = '<div class="recit-photo">' + img(r.photo, { cle: 'recit:' + r.id }) + '</div>';
      }
      return '<div class="recit-etape' + (i ? '' : ' actif') + (media ? '' : ' sans-media') + '" data-i="' + i + '"' + (f ? ' data-film="' + f.id + '" data-images="' + f.images + '"' : '') + '>' + media +
        '<div class="recit-voile" aria-hidden="true"></div><div class="recit-texte">' +
        (n > 1 ? '<p class="recit-num" aria-hidden="true">' + deux(i + 1) + ' — ' + deux(n) + '</p>' : '') +
        (u.rempli(r.mot) ? '<h2 class="recit-mot">' + A.lettres(u.brut(r.mot)) + '</h2>' : '') +
        (u.rempli(r.phrase) ? '<p class="recit-phrase">' + u.fmt(r.phrase) + '</p>' : '') + '</div></div>';
    }).join('');
    return '<section id="recit" class="recit ' + (anime ? 'epingle' : 'statique') + '" style="--n:' + n + '" aria-label="Le savoir-faire"><div class="recit-scene">' + etapes +
      (anime && n > 1 ? '<div class="recit-barre" aria-hidden="true"><i></i></div>' : '') + '</div></section>';
  };

  R.produits = function (com) {
    var gs = groupes(com);
    if (!gs.length) return '';
    var t = com.textes, plusieurs = gs.length > 1;
    function ligne(p, j) {
      var ph = p.photo && p.photo.src ? p.photo : null, det = ph && BD.estDetouree(ph, p);
      var visuel = ph ? '<div class="lp-visuel' + (det ? ' detoure' : '') + '">' + img(ph, { alt: '', cle: 'produits:' + p.id }) + '</div>' : '';
      var ingr = u.rempli(p.ingredients), all = u.rempli(p.allergenes);
      var details = ingr || all ? '<details class="lp-details"><summary>' + (ingr ? 'Ingrédients et allergènes' : 'Allergènes') + '</summary>' +
        (ingr ? '<p><strong>Ingrédients :</strong> ' + e(p.ingredients) + '</p>' : '') + (all ? '<p><strong>Allergènes :</strong> ' + e(p.allergenes) + '</p>' : '') + '</details>' : '';
      var prix = prixHTML(p, 'lp-prix');
      return '<article class="lp' + (ph ? ' avec-visuel' : '') + (p.badges && p.badges.rupture ? ' epuise' : '') + '" data-r="ligne" style="--i:' + Math.min(j, 8) + '"' +
        (ph ? ' data-apercu="' + e(u.source(ph.src)) + '" data-det="' + (det ? 1 : 0) + '"' : '') + '>' + visuel +
        '<div class="lp-corps"><div class="lp-tete"><h3 class="lp-nom">' + e(p.nom) + '</h3>' + badges(p, 2) + '</div>' +
        (u.rempli(p.description) ? '<p class="lp-desc">' + u.fmt(p.description) + '</p>' : '') +
        (u.rempli(p.format) ? '<p class="lp-format">' + e(p.format) + '</p>' : '') + details + '</div>' +
        (prix ? '<div class="lp-droite">' + prix + '</div>' : '') + '</article>';
    }
    var onglets = plusieurs ? '<div class="onglets-zone"><div class="onglets" role="tablist" aria-label="Catégories">' + gs.map(function (g, i) {
      return '<button class="onglet" type="button" role="tab" id="onglet-' + e(g.id) + '" aria-controls="liste-' + e(g.id) + '" aria-selected="' + (i === 0) + '"' + (i ? ' tabindex="-1"' : '') + ' data-cat="' + e(g.id) + '">' +
        '<span>' + e(g.nom) + '</span><sup>' + g.produits.length + '</sup></button>';
    }).join('') + '<span class="onglets-curseur" aria-hidden="true"></span></div></div>' : '';
    var listes = gs.map(function (g, i) {
      return '<div class="carte-liste" id="liste-' + e(g.id) + '"' + (plusieurs ? ' role="tabpanel" aria-labelledby="onglet-' + e(g.id) + '" tabindex="0"' + (i ? ' hidden' : '') : '') + '>' +
        (plusieurs && u.rempli(g.description) ? '<p class="carte-desc">' + e(g.description) + '</p>' : '') +
        g.produits.map(ligne).join('') + '</div>';
    }).join('');
    return '<section id="produits" class="section carte"><div class="enveloppe">' +
      tete(t.produitsTitre, t.produitsIntro) + onglets + '<div class="carte-listes">' + listes + '</div></div></section>';
  };

  function motsLus(texte) {
    return String(texte || '').split(/\n\s*\n/).map(function (p) { return u.brut(p); }).filter(Boolean).map(function (p) {
      return '<p>' + p.split(' ').map(function (m) { return '<span class="mot-lu">' + e(m) + '</span>'; }).join(' ') + '</p>';
    }).join('');
  }

  // Le produit vedette : en défilant, la croûte s'ouvre en deux et découvre la mie.
  R.vedette = function (com) {
    var t = com.textes, ph = com.photos, croute = ph.vedetteCroute && ph.vedetteCroute.src ? ph.vedetteCroute : null, mie = ph.vedetteMie && ph.vedetteMie.src ? ph.vedetteMie : null;
    if (!u.rempli(t.vedetteTitre) || (!croute && !mie)) return '';
    var ouvre = !!(croute && mie) && A.estAnime();
    var points = String(t.vedettePoints || '').split(/\s*[✦•|\n]\s*/).map(function (x) { return x.trim(); }).filter(Boolean);
    var detail = u.rempli(t.vedetteTexte) || points.length;
    function moitie(cote) {
      return '<div class="ved-moitie ved-' + cote + '"><div class="ved-cadre">' + img(croute, { cle: 'photos.vedetteCroute', alt: cote === 'haut' ? null : '' }) + '</div></div>';
    }
    return '<section id="vedette" class="recit vedette ' + (ouvre ? 'epingle' : 'statique') + '" style="--n:1.7"><div class="recit-scene"><div class="recit-etape' + (ouvre ? '' : ' actif ouverte') + '">' +
      '<div class="recit-photo ved-mie">' + img(mie || croute, { cle: mie ? 'photos.vedetteMie' : 'photos.vedetteCroute' }) + '</div>' +
      (ouvre ? moitie('haut') + moitie('bas') : '') +
      '<div class="recit-voile" aria-hidden="true"></div><div class="recit-texte"><h2 class="recit-mot">' + A.lettres(u.brut(t.vedetteTitre)) + '</h2><div class="ved-lignes">' +
      (u.rempli(t.vedettePhrase) ? '<p class="recit-phrase ved-avant">' + u.fmt(t.vedettePhrase) + '</p>' : '') +
      (detail ? '<div class="ved-apres">' + (u.rempli(t.vedetteTexte) ? '<p class="recit-phrase">' + u.fmt(t.vedetteTexte) + '</p>' : '') +
        (points.length ? '<ul class="ved-points">' + points.map(function (x) { return '<li>' + e(x) + '</li>'; }).join('') + '</ul>' : '') + '</div>' : '') +
      '</div></div></div></div></section>';
  };

  R.histoire = function (com) {
    var t = com.textes, ph = com.photos;
    var photo = ['equipe', 'interieur', 'devanture'].map(function (k) { return ph[k] && ph[k].src ? { p: ph[k], cle: 'photos.' + k } : null; }).filter(Boolean)[0];
    var chiffres = (com.chiffres || []).filter(function (x) { return u.rempli(x.valeur); });
    var video = ph.video && ph.video.src && !ph.video.fondAccueil;
    var texte = u.rempli(t.histoireTexte);
    if (!texte && !chiffres.length && !video) return '';
    etat.histoireAffichee = true;
    if (photo && !video) etat.photoHistoire = photo.p.src;
    var media = video ? '<div class="histoire-media avec-video"><div class="histoire-cadre"><video src="' + e(u.source(ph.video.src)) + '"' + (photo ? ' poster="' + e(u.source(photo.p.src)) + '"' : '') + ' muted playsinline preload="metadata"></video>' +
        '<button class="btn btn-plein histoire-lecture" type="button">' + ico('lecture') + '<span>Lecture</span></button></div>' + (u.rempli(t.videoTitre) ? '<p class="histoire-legende">' + u.fmt(t.videoTitre) + '</p>' : '') + '</div>'
      : photo ? '<div class="histoire-media"><div class="histoire-cadre">' + img(photo.p, { cle: photo.cle }) + '</div></div>' : '';
    var lesChiffres = chiffres.length ? '<dl class="chiffres">' + chiffres.map(function (x, i) {
      var v = String(x.valeur).trim(), m = /^(\D*?)(\d+)(?:[,.](\d))?(.*)$/.exec(v), cpt = '';
      if (m) cpt = ' data-compte="' + (m[3] ? m[2] + m[3] : m[2]) + '" data-dec="' + (m[3] ? 1 : 0) + '" data-format="' + e(m[1] + '#' + m[4]) + '"';
      return '<div class="chiffre" data-r="bloc" style="--i:' + i + '"><dt' + cpt + '>' + e(v) + '</dt>' + (u.rempli(x.texte) ? '<dd>' + e(x.texte) + '</dd>' : '') + '</div>';
    }).join('') + '</dl>' : '';
    var signature = u.rempli(t.histoireSignature) ? '<p class="histoire-signature" data-r="bloc">— ' + e(String(t.histoireSignature).replace(/^[—–-]\s*/, '')) + '</p>' : '';
    return '<section id="histoire" class="section histoire"><div class="enveloppe"><div class="histoire-grille' + (media ? '' : ' sans-media') + '">' + media +
      '<div class="histoire-texte">' + titre(t.histoireTitre) + (texte ? '<div class="histoire-corps">' + motsLus(t.histoireTexte) + '</div>' : '') + signature + '</div></div>' +
      lesChiffres + '</div></section>';
  };

  R.galerie = function (com) {
    var ph = com.photos;
    var photos = (ph.galerie || []).map(function (p, i) { return p && p.src ? { p: p, cle: 'galerie:' + i } : null; }).filter(Boolean);
    ['devanture', 'interieur', 'equipe'].forEach(function (k) {
      var p = ph[k];
      if (!p || !p.src || p.src === etat.photoHistoire) return;
      if (!photos.some(function (x) { return x.p.src === p.src; })) photos.push({ p: p, cle: 'photos.' + k });
    });
    if (!photos.length) return '';
    var n = photos.length, anneau = n >= 5 && A.estAnime() && A.option('galerie');
    var items = photos.map(function (x, i) {
      return '<button class="g-item" type="button" style="--k:' + i + '" data-curseur="Voir" aria-label="Agrandir la photo' + (x.p.alt ? ' : ' + e(x.p.alt) : '') + '">' + img(x.p, { cle: x.cle }) + '</button>';
    }).join('');
    return '<section id="galerie" class="section galerie ' + (anneau ? 'mode-anneau' : 'mode-grille n' + Math.min(n, 4)) + '"><div class="enveloppe">' + tete(com.textes.galerieTitre, '') + '</div>' +
      (anneau ? '<div class="anneau-scene" data-curseur="Glisser"><div class="anneau" style="--n:' + n + '">' + items + '</div></div><p class="anneau-aide">Faites glisser pour tourner · touchez une photo pour l’agrandir</p>'
        : '<div class="enveloppe"><div class="g-grille">' + items + '</div></div>') + '</section>';
  };

  R.services = function (com) {
    var l = com.services.filter(function (s) { return s.visible !== false && u.rempli(s.nom); });
    if (!l.length) return '';
    var t = com.textes, cmd = lienReseau(com.reseaux.commander), tel = u.lienTel(com.infos.telephone);
    var action = cmd ? lienExterne(cmd, ico('panier') + '<span>' + e(t.boutonCommander || 'Commander') + '</span>', 'btn btn-plein', '', ' data-aimant')
      : tel ? '<a class="btn btn-accent" data-aimant href="' + tel + '">' + ico('tel') + '<span>Appeler pour commander</span></a>' : '';
    return '<section id="services" class="section services"><div class="enveloppe">' + tete(t.servicesTitre, t.servicesIntro) +
      '<ol class="services-liste">' + l.map(function (s, i) {
        return '<li class="service" data-r="ligne" style="--i:' + i + '"><span class="service-num" aria-hidden="true">' + deux(i + 1) + '</span>' +
          '<div class="service-corps"><h3>' + e(s.nom) + '</h3>' + (u.rempli(s.texte) ? '<p>' + u.fmt(s.texte) + '</p>' : '') + '</div></li>';
      }).join('') + '</ol>' + (action ? '<div class="actions" data-r="bloc">' + action + '</div>' : '') + '</div></section>';
  };

  R.avis = function (com) {
    var a = com.avis;
    if (!a || a.visible === false) return '';
    var l = (a.liste || []).filter(function (x) { return x.visible !== false && u.rempli(x.texte); });
    var note = parseFloat(String(a.note || '').replace(',', '.'));
    var aNote = note > 0 && note <= 5, lien = u.url(a.lien);
    if (!aNote && !l.length) return '';
    var lire = lien ? lienExterne(lien, '<span>Lire les avis</span>' + ico('fleche'), 'lien-fleche') : '';
    var noteTxt = String(a.note).trim().replace('.', ','), m = /^(\d)(?:,(\d))?$/.exec(noteTxt);
    var compte = m ? ' data-compte="' + (m[2] ? m[1] + m[2] : m[1]) + '" data-dec="' + (m[2] ? 1 : 0) + '"' : '';
    var bloc = aNote ? '<div class="avis-tete" data-r="bloc"><p class="avis-note"><span' + compte + '>' + e(noteTxt) + '</span><span class="sr"> sur 5</span></p>' +
      '<div class="avis-detail">' + etoiles(note) + '<p>' + (u.rempli(a.nombre) ? e(a.nombre) + ' avis Google' : 'Note Google') + '</p>' + lire + '</div></div>' : '';
    var citations = l.length ? '<div class="avis-defile"><div class="avis-piste">' + l.map(function (x, i) {
      var et = parseInt(x.etoiles, 10);
      return '<figure class="avis-citation" data-r="bloc" style="--i:' + (i % 3) + '"><blockquote><p>' + e(x.texte) + '</p></blockquote>' +
        '<figcaption>' + (et > 0 ? etoiles(et) : '') + '<span>' + e(x.nom || 'Client') + '</span></figcaption></figure>';
    }).join('') + '</div></div>' : '';
    return '<section id="avis" class="section avis"><div class="enveloppe">' + tete(com.textes.avisTitre, '') + bloc + citations + (!aNote && lire ? '<p>' + lire + '</p>' : '') + '</div></section>';
  };

  R.infos = function (com) {
    var i = com.infos, t = com.textes;
    var h = u.horairesRenseignes(i.horaires), tel = u.lienTel(i.telephone), maps = itineraire(com), mail = emailVisible(i);
    var prat = [['livraison', 'Livraison'], ['retrait', 'Retrait des commandes'], ['paiement', 'Paiement'], ['acces', 'Accès']].filter(function (x) { return u.rempli(i[x[0]]); });
    var ferm = fermeturesAVenir(i);
    // Adresse, téléphone et e-mail sont dans la section Contact (la fin de la page) ; ici seulement si elle est masquée.
    var coordIci = !sectionVisible(com, 'contact');
    var aCoord = coordIci && (u.rempli(i.adresse) || maps || tel || mail);
    if (!h && !ferm.length && !prat.length && !aCoord) return '';
    var statut = h ? '<p class="infos-statut" data-statut hidden>' + ico('horloge') + '<span class="infos-statut-titre" data-statut-titre></span><span class="infos-statut-detail" data-statut-detail></span></p>' : '';
    var horaires = '';
    if (h || ferm.length) {
      var auj = u.indexJour(new Date());
      var lignes = u.JOURS.map(function (j, n) {
        var txt = u.texteHoraires(i.horaires[j.id]);
        return txt ? '<tr' + (n === auj ? ' class="aujourdhui"' : '') + '><th scope="row">' + j.nom + (n === auj ? '<span class="jour-pastille" aria-hidden="true"></span><span class="sr"> (aujourd’hui)</span>' : '') + '</th><td>' + e(txt) + '</td></tr>' : '';
      }).join('');
      horaires = '<div class="infos-bloc infos-horaires" data-r="bloc"><h3>Horaires</h3>' +
        ferm.map(function (f) { return '<p class="infos-fermeture">' + ico('calendrier') + '<span>' + e(texteFermeture(f)) + '</span></p>'; }).join('') +
        (lignes ? '<table class="horaires"><caption class="sr">Horaires d’ouverture</caption><tbody>' + lignes + '</tbody></table>' : '') + '</div>';
    }
    var lieu = coordIci && (u.rempli(i.adresse) || maps) ? '<div class="infos-bloc infos-lieu" data-r="bloc" style="--i:1"><h3>' + (u.rempli(i.adresse) ? 'Adresse' : 'Nous trouver') + '</h3>' +
      (u.rempli(i.adresse) ? '<address>' + e(i.adresse) + '</address>' : '') +
      (maps ? lienExterne(maps, ico('pin') + '<span>' + e(t.boutonItineraire || 'Itinéraire') + '</span><span class="sr"> (Google Maps, nouvel onglet)</span>', 'btn btn-ligne', '', ' data-aimant') : '') + '</div>' : '';
    var contact = coordIci && (tel || mail) ? '<div class="infos-bloc infos-contact" data-r="bloc" style="--i:2"><h3>' + (tel ? 'Téléphone' : 'E-mail') + '</h3>' +
      (tel ? '<a class="infos-tel" href="' + tel + '">' + ico('tel') + '<span>' + e(i.telephone) + '</span></a>' : '') +
      (mail ? '<a class="infos-mail" href="mailto:' + e(mail) + '">' + ico('mail') + '<span>' + e(mail) + '</span></a>' : '') + '</div>' : '';
    var pratique = prat.length ? '<dl class="infos-pratique" data-r="bloc" style="--i:3">' + prat.map(function (x) { return '<div><dt>' + x[1] + '</dt><dd>' + u.fmt(i[x[0]]) + '</dd></div>'; }).join('') + '</dl>' : '';
    var cote = lieu || contact ? '<div class="infos-col">' + lieu + contact + '</div>' : '';
    return '<section id="infos" class="section infos"><div class="enveloppe">' + titre(t.infosTitre) + statut +
      (horaires || cote ? '<div class="infos-grille">' + horaires + cote + '</div>' : '') + pratique + '</div></section>';
  };

  // La fin de la page : l'adresse, le bouton Appeler (couleur d'accent), l'itinéraire (neutre) et les réseaux.
  R.contact = function (com) {
    var i = com.infos, r = com.reseaux, t = com.textes;
    var tel = u.lienTel(i.telephone), maps = itineraire(com), res = reseauxVisibles(com), mail = emailVisible(i);
    var cmd = lienReseau(r.commander), resv = lienReseau(r.reserver), adresse = u.rempli(i.adresse);
    if (!tel && !maps && !res.length && !cmd && !resv && !adresse && !mail) return '';
    var coord = (adresse ? '<p class="contact-ligne">' + ico('pin') + '<span>' + e(i.adresse) + '</span></p>' : '') +
      (mail ? '<p class="contact-ligne">' + ico('mail') + '<a href="mailto:' + e(mail) + '">' + e(mail) + '</a></p>' : '');
    var b = [];
    if (tel) b.push('<a class="btn btn-accent" data-aimant href="' + tel + '">' + ico('tel') + '<span>' + e(t.boutonAppeler || 'Appeler') + ' · ' + e(i.telephone) + '</span></a>');
    var neutre = function () { return 'btn ' + (b.length ? 'btn-ligne' : 'btn-plein'); };
    if (cmd) b.push(lienExterne(cmd, ico('panier') + '<span>' + e(t.boutonCommander || 'Commander') + '</span>', neutre(), '', ' data-aimant'));
    if (resv) b.push(lienExterne(resv, ico('calendrier') + '<span>' + e(t.boutonReserver || 'Réserver') + '</span>', neutre(), '', ' data-aimant'));
    if (maps) b.push(lienExterne(maps, ico('pin') + '<span>' + e(t.boutonItineraire || 'Itinéraire') + '</span><span class="sr"> (Google Maps)</span>', 'btn btn-ligne', '', ' data-aimant'));
    return '<section id="contact" class="section contact"><div class="enveloppe">' + titre(t.contactTitre) +
      (u.rempli(t.contactTexte) ? '<p class="contact-texte" data-r="bloc">' + u.fmt(t.contactTexte) + '</p>' : '') +
      (coord ? '<address class="contact-coord" data-r="bloc" style="--i:1">' + coord + '</address>' : '') +
      (b.length ? '<div class="actions" data-r="bloc" style="--i:2">' + b.join('') + '</div>' : '') +
      (res.length ? '<ul class="reseaux" data-r="bloc" style="--i:3">' + res.map(function (x) { return '<li>' + lienExterne(x.url, ico(x.id) + '<span>' + x.nom + '</span>', 'reseau') + '</li>'; }).join('') + '</ul>' : '') +
      '</div></section>';
  };

  /* ---------- En-tête, menu, pied, barre d'actions ---------- */
  var NAV = [['produits', 'La carte'], ['recit', 'Le geste'], ['vedette', 'La spécialité'], ['histoire', 'Histoire'], ['galerie', 'Galerie'], ['services', 'Sur commande'], ['avis', 'Avis'], ['infos', 'Infos pratiques'], ['contact', 'Contact']];
  function navLiens(com) {
    var ordre = com.sections.map(function (s) { return s.id; });
    return NAV.filter(function (x) { return etat.presentes[x[0]]; })
      .sort(function (a, b) { return ordre.indexOf(a[0]) - ordre.indexOf(b[0]); });
  }
  function htmlHaut(com) {
    var id = com.identite, i = com.infos, tel = u.lienTel(i.telephone), o = com.options || {};
    var ann = annoncesActives(com), annonce = '';
    if (ann.length && !annonceFermee(ann)) {
      annonce = '<div class="annonce"><div class="annonce-int">' + ann.map(function (a) { return '<p class="annonce-texte">' + u.fmt(a.texte) + '</p>'; }).join('') + '</div>' +
        '<button class="annonce-fermer" type="button" aria-label="Fermer l’annonce">' + ico('fermer') + '</button></div>';
    }
    var liens = navLiens(com), pleins = liens.filter(function (x) { return ['produits', 'histoire', 'infos'].indexOf(x[0]) >= 0; });
    var logo = id.logo && id.logo.src ? '<img class="marque-logo" src="' + e(u.source(id.logo.src)) + '" alt="">' : '';
    var pastille = o.etiquette !== false && u.horairesRenseignes(i.horaires)
      ? '<a class="pastille" href="#' + (etat.presentes.infos ? 'infos' : 'contenu') + '" data-statut hidden>' + ico('horloge') + '<span data-statut-titre></span><span class="pastille-detail" data-statut-detail></span></a>' : '';
    return annonce + '<header class="entete"><div class="entete-int">' +
      '<a class="marque" href="#contenu" aria-label="' + e(id.nom) + ', haut de page">' + logo + '<span class="marque-nom">' + e(id.nom) + '</span></a>' +
      (pleins.length ? '<nav class="entete-nav" aria-label="Sections">' + pleins.map(function (x) { return '<a href="#' + x[0] + '">' + x[1] + '</a>'; }).join('') + '</nav>' : '') +
      '<div class="entete-actions">' + pastille +
      (tel ? '<a class="btn btn-appel" data-aimant href="' + tel + '">' + ico('tel') + '<span>' + e(i.telephone) + '</span></a>' : '') +
      (liens.length > 1 ? '<button class="menu-bouton" type="button" aria-expanded="false" aria-controls="menu"><span class="menu-traits" aria-hidden="true"><i></i><i></i></span><span class="menu-mot">Menu</span></button>' : '') +
      '</div></div></header>';
  }
  function htmlMenu(com) {
    var liens = navLiens(com);
    if (liens.length < 2) return '';
    var i = com.infos, tel = u.lienTel(i.telephone);
    var auj = u.texteHoraires(i.horaires[u.JOURS[u.indexJour(new Date())].id]);
    return '<div class="menu" id="menu" role="dialog" aria-modal="true" aria-label="Menu" hidden><div class="menu-fond" aria-hidden="true"></div><div class="menu-int">' +
      '<button class="menu-fermer" type="button"><span>Fermer</span>' + ico('fermer') + '</button>' +
      '<nav aria-label="Menu"><ol>' + liens.map(function (x, k) {
        return '<li><a href="#' + x[0] + '" style="--k:' + k + '"><span class="menu-num" aria-hidden="true">' + deux(k + 1) + '</span><span class="menu-lien">' + x[1] + '</span></a></li>';
      }).join('') + '</ol></nav>' +
      '<div class="menu-infos">' + (auj ? '<p>' + ico('horloge') + '<span>Aujourd’hui : ' + e(auj) + '</span></p>' : '') +
      (u.rempli(i.adresse) ? '<p>' + ico('pin') + '<span>' + e(i.adresse) + '</span></p>' : '') +
      (tel ? '<a class="btn btn-accent" href="' + tel + '">' + ico('tel') + '<span>' + e(com.textes.boutonAppeler || 'Appeler') + ' · ' + e(i.telephone) + '</span></a>' : '') + '</div></div></div>';
  }
  // Pied de page compact : il ne répète ni l'adresse, ni les horaires, ni les réseaux (déjà dans Contact).
  function htmlPied(com) {
    var id = com.identite, t = com.textes, o = com.options || {}, calme = A.calmeVisiteur();
    var mentions = u.rempli(t.mentionsLegales) ? '<details class="pied-mentions' + (o.mentionDemo ? ' pied-demo' : '') + '"><summary>Mentions légales</summary><p>' + u.fmt(t.mentionsLegales) + '</p></details>' : '';
    return '<div class="enveloppe pied-int">' +
      (u.rempli(t.piedTexte) ? '<p class="pied-texte">' + u.fmt(t.piedTexte) + '</p>' : '') +
      '<div class="pied-liens">' + mentions + '<button class="pied-bascule" type="button" data-bascule-calme aria-pressed="' + calme + '">' + (calme ? 'Réactiver les animations' : 'Réduire les animations') + '</button></div>' +
      '<div class="pied-bas"><p class="pied-signature">© ' + new Date().getFullYear() + ' ' + e(id.nom) + '</p>' +
      (o.mentionDemo ? '<p class="pied-demo">Site de démonstration : commerce fictif.</p>' : '') + '</div></div>';
  }
  function htmlBarre(com) {
    var t = com.textes, tel = u.lienTel(com.infos.telephone), maps = itineraire(com), l = [];
    if (tel) l.push('<a class="barre-appel" href="' + tel + '">' + ico('tel') + '<span>' + e(t.boutonAppeler || 'Appeler') + '</span></a>');
    if (etat.cibleProduits) l.push('<a href="#' + etat.cibleProduits + '">' + ico('plat') + '<span>La carte</span></a>');
    if (maps) l.push(lienExterne(maps, ico('pin') + '<span>' + e(t.boutonItineraire || 'Itinéraire') + '</span>', ''));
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
  // Rapproche une couleur d'une autre jusqu'à être lisible sur tous les fonds donnés.
  function assurerVers(couleur, fonds, cible, mini) {
    var x = couleur;
    for (var k = 1; k <= 20 && fonds.some(function (f) { return u.contraste(x, f) < mini; }); k++) x = u.melange(couleur, cible, k * 0.05);
    return x;
  }
  // La palette du site : les quatre couleurs choisies, et ce qui en est calculé. Aucune autre couleur.
  function palette(com) {
    var co = com.style.couleurs, th = BD.theme(com.style.theme);
    var fond = u.couleurValide(co.fond) ? co.fond : th.couleurs.fond;
    var texte = u.couleurValide(co.texte) ? co.texte : th.couleurs.texte;
    var accent = u.couleurValide(co.accent) ? co.accent : th.couleurs.accent;
    var surface = u.couleurValide(co.surface) ? co.surface : u.melange(fond, texte, u.estSombre(fond) ? 0.08 : 0.06);
    texte = assurer(texte, fond, 4.5);
    var sombre = u.luminance(fond) <= u.luminance(texte) ? fond : texte, clair = sombre === fond ? texte : fond;
    // Texte sur l'accent : blanc, ou la couleur foncée de la palette, selon ce qui se lit le mieux.
    var surAccent = u.contraste(accent, '#ffffff') >= u.contraste(accent, sombre) ? '#ffffff' : sombre;
    var bordure = u.melange(surface, texte, 0.14);
    // Texte discret : la couleur du texte un peu transparente, toujours lisible sur le fond et la surface.
    var alpha = 0.74;
    while (alpha < 1 && [fond, surface].some(function (f) { return u.contraste(u.melange(f, texte, alpha), f) < 4.6; })) alpha += 0.04;
    // L'accent écrit en petit (icônes, étoiles, étiquettes) : rapproché du texte s'il est trop pâle sur le fond.
    var accentTexte = assurerVers(accent, [fond, surface], texte, 4.5);
    return { fond: fond, surface: surface, texte: texte, accent: accent, surAccent: surAccent, bordure: bordure,
      texteDoux: u.rgba(texte, Math.min(1, alpha).toFixed(2)), accentTexte: accentTexte, sombre: sombre, clair: clair };
  }
  S.palette = palette;
  S.appliquerStyle = function (com) {
    var st = com.style, d = html, pal = palette(com);
    var pt = BD.police(st.policeTitres), px = BD.police(st.policeTextes);
    chargerPolice(pt); chargerPolice(px);
    var filtres = { chaud: 'sepia(.16) saturate(1.12) contrast(1.02)', doux: 'saturate(.86) brightness(1.04) contrast(.95)', contraste: 'contrast(1.14) saturate(1.08)', 'noir-blanc': 'grayscale(1) contrast(1.06)' };
    var v = {
      '--fond': pal.fond, '--surface': pal.surface, '--texte': pal.texte, '--accent': pal.accent, '--sur-accent': pal.surAccent, '--bordure': pal.bordure,
      '--texte-doux': pal.texteDoux, '--accent-texte': pal.accentTexte, '--sombre': pal.sombre, '--clair': pal.clair,
      '--ombre': u.rgba(pal.sombre, 0.18), '--ombre-forte': u.rgba(pal.sombre, 0.32),
      '--f-titres': pt.pile, '--f-accent': pt.accent, '--f-titres-poids': pt.poids || 600, '--f-titres-etirement': pt.etirement || 'normal',
      '--f-titres-casse': pt.casse || 'none', '--f-titres-espacement': pt.espacement || '-0.015em', '--f-textes': px.pile,
      '--t-titres': (num(st.tailleTitres, 100) / 100).toFixed(2), '--r-boutons': Math.min(40, num(st.arrondiBoutons, 6)) + 'px', '--r-cartes': num(st.arrondiCartes, 14) + 'px',
      '--filtre': filtres[st.filtrePhotos] || 'none'
    };
    d.classList.toggle('avec-filtre', !!filtres[st.filtrePhotos]);
    Object.keys(v).forEach(function (k) { d.style.setProperty(k, v[k]); });
    d.classList.toggle('mode-sombre', u.estSombre(pal.fond));
    ['arche', 'arrondi', 'droit'].forEach(function (f) { d.classList.toggle('forme-' + f, (st.formePhotos || 'arrondi') === f); });
  };
  // Couleur des sections : fond et surface en alternance (comptée depuis le bas de la page), photo pour le film.
  var TONS = { fond: ['fond', 'texte'], surface: ['surface', 'texte'], photo: ['sombre', 'clair'] };
  function fondMontant(el) {
    var f = el.firstElementChild;
    if (f && f.classList.contains('s-fond')) return;
    f = document.createElement('div');
    f.className = 's-fond';
    f.setAttribute('aria-hidden', 'true');
    el.insertBefore(f, el.firstChild);
  }
  function teinterTout(com) {
    var pal = palette(com), liste = [], tons = [], dernier = 'fond';
    Array.prototype.forEach.call(document.getElementById('contenu').children, function (el) { if (el.dataset.zone !== 'accueil') liste.push(el); });
    for (var k = liste.length - 1; k >= 0; k--) {
      var z = liste[k].dataset.zone;
      if (z === 'recit' || z === 'vedette') tons[k] = 'photo';
      else if (z === 'bandeau') tons[k] = 'fond';
      else { dernier = dernier === 'fond' ? 'surface' : 'fond'; tons[k] = dernier; }
    }
    function poser(el, ton, avant) {
      ['fond', 'surface', 'photo'].forEach(function (x) { el.classList.toggle('ton-' + x, x === ton); });
      el.dataset.fond = pal[TONS[ton][0]];
      el.dataset.encre = pal[TONS[ton][1]];
      if (avant) el.style.setProperty('--s-avant', avant);
    }
    var acc = document.getElementById('accueil');
    var tonAcc = !acc || acc.classList.contains('vitrine') ? 'fond' : acc.classList.contains('avec-media') ? 'photo' : 'surface';
    if (acc) poser(acc, tonAcc, '');
    html.style.setProperty('--h-fond', 'var(--' + TONS[tonAcc][0] + ')');
    html.style.setProperty('--h-encre', 'var(--' + TONS[tonAcc][1] + ')');
    var avant = 'var(--h-fond)';
    liste.forEach(function (el, n) {
      poser(el, tons[n], avant);
      avant = 'var(--' + TONS[tons[n]][0] + ')';
      if (['bandeau', 'recit', 'vedette'].indexOf(el.dataset.zone) < 0) fondMontant(el);
    });
    var pied = document.getElementById('pied');
    if (pied) { poser(pied, 'fond', avant); fondMontant(pied); }
    bords = Array.prototype.slice.call(document.querySelectorAll('#contenu > .section > .s-fond, #pied > .s-fond, #recit.epingle > .recit-scene, #vedette.epingle > .recit-scene'));
    bords.forEach(function (b) { b._e = -1; });
    html.style.setProperty('--page-fond', pal.fond);
    html.style.setProperty('--page-encre', pal.texte);
  }
  function majCouleurNavigateur(couleur) {
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta && couleur) meta.setAttribute('content', couleur);
  }

  /* ---------- Rendu ---------- */
  var ORDRE_CALCUL = ['produits', 'vedette', 'histoire', 'galerie', 'recit', 'bandeau', 'services', 'avis', 'infos', 'contact', 'accueil'];
  function zoneMenu() {
    var z = document.getElementById('menu-zone');
    if (!z) { z = document.createElement('div'); z.id = 'menu-zone'; document.body.insertBefore(z, document.getElementById('barre')); }
    return z;
  }
  function remplir(el, cle, h, changes) {
    if (cache[cle] === h && el.dataset.rendu) return;
    arreter(cle);
    el.innerHTML = h;
    el.dataset.rendu = '1';
    cache[cle] = h;
    changes.push(el);
  }

  S.rendre = function (com, o) {
    o = o || {};
    c = com;
    if (o.rejouer) cache = {};
    S.appliquerStyle(com);
    A.configurer(com);
    etat = { presentes: {}, histoireAffichee: false, photoHistoire: '', cibleProduits: '' };
    var visibles = {};
    com.sections.forEach(function (s) { visibles[s.id] = s.visible !== false; });
    var rendus = {};
    ORDRE_CALCUL.forEach(function (id) {
      if (id === 'accueil') etat.cibleProduits = etat.presentes.produits ? 'produits' : '';
      if (!visibles[id] || !R[id]) return;
      var h = R[id](com);
      if (h) { rendus[id] = h; etat.presentes[id] = true; }
    });
    var ordre = com.sections.filter(function (s) { return rendus[s.id]; }).map(function (s) { return s.id; });

    var main = document.getElementById('contenu'), changes = [], existants = {};
    Array.prototype.slice.call(main.children).forEach(function (el) { existants[el.dataset.zone] = el; });
    var precedent = null;
    ordre.forEach(function (id) {
      var el = existants[id];
      if (!el || cache['s:' + id] !== rendus[id]) {
        arreter(id);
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
    Object.keys(existants).forEach(function (id) { arreter(id); existants[id].remove(); delete cache['s:' + id]; });

    remplir(document.getElementById('haut'), 'haut', htmlHaut(com), changes);
    remplir(zoneMenu(), 'menu', htmlMenu(com), changes);
    remplir(document.getElementById('pied'), 'pied', htmlPied(com), changes);
    remplir(document.getElementById('barre'), 'barre', htmlBarre(com), changes);
    html.classList.toggle('avec-barre', !!document.getElementById('barre').children.length);

    teinterTout(com);
    var entree = premier || o.rejouer;
    if (!entree) {
      changes.forEach(function (el) { el.querySelectorAll('[data-r]').forEach(function (x) { x.classList.add('vu'); }); });
    }
    changes.forEach(initZone);
    A.observer();
    document.title = u.rempli(com.identite.titreOnglet) ? com.identite.titreOnglet
      : com.identite.nom + ' — ' + BD.type(com.identite.type).nom.toLowerCase() + (u.rempli(com.identite.ville) ? ' à ' + com.identite.ville : '');
    majIcone(com);
    majRefs();
    S.majStatuts();
    mesurer();
    S.ajuster();
    A.couleursPage(Array.prototype.slice.call(main.children).concat([document.getElementById('pied')]), function (s) {
      html.style.setProperty('--page-fond', s.dataset.fond || '');
      html.style.setProperty('--page-encre', s.dataset.encre || '');
      if (s.id !== 'accueil') majCouleurNavigateur(s.dataset.fond);
    });
    A.aimanter(document);
    if (o.rejouer) window.scrollTo(0, 0);
    A.relancerDefilement();
    if (entree && refs.accueil && refs.accueil._entree) {
      if (intro.actif) intro.entree = refs.accueil._entree;
      else refs.accueil._entree();
    }
    if (premier && intro.actif) introPrete();
    premier = false;
  };
  S.commerce = function () { return c; };
  S.presentes = function () { return etat.presentes; };

  function majIcone(com) {
    var lien = document.querySelector('link[rel="icon"]');
    if (!lien) return;
    var href;
    if (com.identite.logo && com.identite.logo.src) href = u.source(com.identite.logo.src);
    else {
      var pal = palette(com);
      href = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="' + pal.accent + '"/><text x="32" y="45" text-anchor="middle" font-family="Arial Narrow,Arial,sans-serif" font-weight="700" font-size="36" fill="' + pal.surAccent + '">' + e(initiale(com.identite.nom)) + '</text></svg>');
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
    document.querySelectorAll('[data-statut]').forEach(function (el) {
      el.hidden = et.etat === 'inconnu';
      el.classList.toggle('ouvert', et.etat === 'ouvert');
      el.classList.toggle('ferme', et.etat !== 'ouvert');
      el.classList.toggle('bientot', !!et.bientot);
      var ti = el.querySelector('[data-statut-titre]'), de = el.querySelector('[data-statut-detail]'), ic = el.querySelector('.ic use');
      if (ic) ic.setAttribute('href', et.exceptionnel ? '#i-calendrier' : '#i-horloge');
      if (ti) ti.textContent = et.titre || '';
      if (de) { de.textContent = et.detail || ''; de.hidden = !et.detail; }
    });
    ajusterMarque();
  };

  // Nom du commerce dans l'en-tête : jamais coupé. Une ligne s'il tient, sinon deux lignes
  // équilibrées (trois au plus pour un très long nom), en réduisant un peu la taille si besoin.
  function ajusterMarque() {
    var nom = document.querySelector('.entete .marque-nom');
    if (!nom || !nom.clientWidth) return;
    nom.style.fontSize = '';
    nom.classList.remove('sur-lignes');
    if (nom.scrollWidth <= nom.clientWidth + 1) return;
    nom.classList.add('sur-lignes');
    var taille = parseFloat(getComputedStyle(nom).fontSize) || 16;
    for (var k = 0; k < 40; k++) {
      var cs = getComputedStyle(nom);
      var lh = parseFloat(cs.lineHeight) || taille * 1.04;
      var pad = (parseFloat(cs.paddingTop) || 0) + (parseFloat(cs.paddingBottom) || 0);
      var lignes = Math.round((nom.scrollHeight - pad) / lh);
      if (nom.scrollWidth <= nom.clientWidth + 1 && lignes <= (taille > 13.5 ? 2 : 3)) return;
      if (taille <= 11) return;
      taille = Math.max(11, taille - 0.5);
      nom.style.fontSize = taille + 'px';
    }
  }

  // Les très grands textes remplissent la largeur ; les titres ne dépassent jamais.
  S.geant = function (el) {
    var span = el.firstElementChild;
    if (!span || !el.clientWidth) return;
    var cs = getComputedStyle(el), lw = el.clientWidth - (parseFloat(cs.paddingLeft) || 0) - (parseFloat(cs.paddingRight) || 0);
    el.style.fontSize = '100px';
    var w = span.getBoundingClientRect().width || 1;
    var max = Math.max(48, window.innerHeight * (parseFloat(el.dataset.hmax) || 0.3));
    el.style.fontSize = Math.max(30, Math.min(max, 100 * lw * 0.98 / w)).toFixed(1) + 'px';
  };
  S.ajuster = function () {
    ajusterMarque();
    document.querySelectorAll('.geant').forEach(S.geant);
    document.querySelectorAll('.v-mot').forEach(function (m) { if (m._ajuster) m._ajuster(); });
    document.querySelectorAll('.titre-section, .v-nom, .menu-lien').forEach(function (el) {
      el.style.fontSize = '';
      var k = 0;
      while (el.scrollWidth > el.clientWidth + 1 && k < 14) {
        el.style.fontSize = (parseFloat(getComputedStyle(el).fontSize) * 0.92).toFixed(1) + 'px';
        k++;
      }
    });
    Object.keys(redims).forEach(function (z) { try { redims[z](); } catch (er) { /* rien */ } });
  };
  function mesurer() {
    var ann = document.querySelector('.annonce'), ent = document.querySelector('.entete'), barre = document.getElementById('barre');
    refs.annH = ann ? ann.offsetHeight : 0;
    html.style.setProperty('--annonce-h', refs.annH + 'px');
    html.style.setProperty('--decal', Math.max(0, refs.annH - (window.scrollY || 0)) + 'px');
    html.style.setProperty('--entete-h', (ent ? ent.offsetHeight : 64) + 'px');
    // La place gardée en bas pour la barre Appeler / La carte / Itinéraire (zone de sécurité du téléphone comprise).
    // Panneau ouvert sur téléphone : la barre est masquée un instant, on garde la dernière mesure.
    var bh = 0;
    if (barre && barre.children.length) {
      if (getComputedStyle(barre).display !== 'none') bh = refs.barreH = Math.max(0, Math.round(window.innerHeight - barre.getBoundingClientRect().top));
      else if (html.classList.contains('panneau-ouvert')) bh = refs.barreH || 0;
    }
    html.style.setProperty('--barre-h', bh + 'px');
  }
  S.mesurer = function () { mesurer(); S.ajuster(); };

  /* ---------- Sections qui montent comme des cartes arrondies ---------- */
  var bords = [];
  function surBords(y, h) {
    if (!bords.length || !A.estAnime()) return;
    var vw = html.clientWidth || window.innerWidth, hauts = bords.map(function (b) { return b.parentNode.getBoundingClientRect().top; });
    for (var i = 0; i < bords.length; i++) {
      var b = bords[i], top = hauts[i];
      var p = A.borne((h - top) / (h * 0.72), 0, 1), e = 1 - A.ease.sortieCubique(p);
      if (Math.abs(e - b._e) < 0.003) continue;
      b._e = e;
      if (b.classList.contains('recit-scene')) {
        b.style.transform = e > 0.001 ? 'scale(' + (1 - e * 0.1).toFixed(4) + ')' : '';
        b.style.borderRadius = e > 0.001 ? Math.round(e * 48) + 'px' : '';
      } else {
        var s = 1 - e * (1 - (vw * 0.9) / (vw + 128));
        b.style.transform = e > 0.001 ? 'scaleX(' + s.toFixed(4) + ')' : '';
      }
    }
  }

  /* ---------- En-tête au défilement ---------- */
  var dernierY = 0;
  function majRefs() {
    refs.entete = document.querySelector('.entete');
    refs.accueil = document.getElementById('accueil');
    refs.menu = document.getElementById('menu');
  }
  function surDefilement(y, h) {
    var ent = refs.entete;
    if (!ent) return;
    html.style.setProperty('--decal', Math.max(0, (refs.annH || 0) - y) + 'px');
    var hh = refs.accueil ? refs.accueil.offsetHeight : 0;
    // Transparent seulement tout en haut : dès qu'on défile, l'en-tête prend le fond (le grand mot ne passe plus dessous).
    var surAccueil = !!refs.accueil && y < Math.min(24, hh - 72);
    ent.classList.toggle('sur-accueil', surAccueil);
    ent.classList.toggle('solide', !surAccueil);
    if (A.estAnime() && y > dernierY + 6 && y > Math.max(160, hh * 0.7) && !html.classList.contains('menu-ouvert')) ent.classList.add('cache');
    else if (y < dernierY - 6 || y < 120) ent.classList.remove('cache');
    html.classList.toggle('entete-cachee', ent.classList.contains('cache'));
    if (refs.accueil && y < hh * 0.9) majCouleurNavigateur(refs.accueil.dataset.fond);
    dernierY = y;
  }

  /* ---------- Interactions par zone ---------- */
  function initZone(el) {
    var z = el.dataset.zone || el.id;
    if (z === 'accueil') { if (el.classList.contains('vitrine')) initVitrine(el); else initAccueilPhoto(el); }
    else if (z === 'recit') initRecit(el);
    else if (z === 'vedette') initVedette(el);
    else if (z === 'produits') initCarte(el);
    else if (z === 'histoire') initHistoire(el);
    else if (z === 'galerie') initGalerie(el);
    else if (z === 'avis') initAvis(el);
    else if (el.id === 'haut') initHaut(el);
    else if (el.id === 'menu-zone') initMenu(el);
    else if (el.id === 'pied') initPied(el);
  }

  function annoncer(t) { var a = document.getElementById('annonce-vocale'); if (a) a.textContent = t; }

  /* ----- L'accueil vitrine : le produit change quand on le demande (flèches, vignettes, glisser, toucher) ----- */
  function initVitrine(sec) {
    var slides = Array.prototype.slice.call(sec.querySelectorAll('.v-produit'));
    var n = slides.length, anime = A.estAnime(), pack = A.option('hero') ? A.pack() : 'minimal', fin = A.pointeurFin() && A.option('hero'), leger = A.allege;
    var geantZone = sec.querySelector('.v-geant'), geantInt = sec.querySelector('.v-geant-int');
    var infos = Array.prototype.slice.call(sec.querySelectorAll('.v-info'));
    var compteur = sec.querySelector('[data-n]'), barres = Array.prototype.slice.call(sec.querySelectorAll('.v-progression i'));
    var vignettes = Array.prototype.slice.call(sec.querySelectorAll('.v-vignette'));
    var scene = sec.querySelector('.v-scene'), parallax = sec.querySelector('.v-parallax'), tilt = sec.querySelector('.v-tilt');
    var bas = sec.querySelector('.v-bas'), slogan = sec.querySelector('.v-slogan');
    var courant = 0, visible = true, dernierChangement = 0;

    // Le mot géant : chaque version a sa taille (le mot remplit la largeur).
    function ajusterMot(m) {
      var span = m.querySelector('.plein > span');
      if (!span) return;
      m.style.fontSize = '100px';
      var w = span.getBoundingClientRect().width || 1, l = geantInt.clientWidth || sec.clientWidth;
      var hmax = (geantInt.clientHeight || sec.clientHeight) * (window.innerWidth < 760 ? 0.27 : 0.33);
      m.style.fontSize = Math.max(34, Math.min(hmax, 100 * l * 0.97 / w)).toFixed(1) + 'px';
    }
    var motActuel = sec.querySelector('.v-mot');
    motActuel._ajuster = function () { ajusterMot(motActuel); };
    ajusterMot(motActuel);
    redims.accueil = function () { var m = geantInt.querySelector('.v-mot:not(.sortant)'); if (m) ajusterMot(m); };

    function lettresDe(m) { return Array.prototype.slice.call(m.querySelectorAll('.l')); }
    function animerLettresEntree(m, retard) {
      if (!anime) return;
      var ls = lettresDe(m);
      ls.forEach(function (l) {
        var k = +l.style.getPropertyValue('--k') || 0, kf, opt;
        if (pack === 'luxe') { kf = [{ transform: 'translate3d(0,40%,0)', opacity: 0, filter: 'blur(8px)' }, { transform: 'none', opacity: 1, filter: 'blur(0)' }]; opt = { duration: 1100, delay: retard + k * 55, easing: 'cubic-bezier(.16,1,.3,1)' }; }
        else if (pack === 'artisanal') { kf = [{ transform: 'translate3d(0,70%,0) rotate(6deg)', opacity: 0 }, { transform: 'none', opacity: 1 }]; opt = { duration: 900, delay: retard + k * 40, easing: A.ressort(0.62) }; }
        else if (pack === 'minimal') { kf = [{ opacity: 0 }, { opacity: 1 }]; opt = { duration: 420, delay: retard }; }
        else { kf = [{ transform: 'translate3d(0,112%,0) rotate(10deg)' }, { transform: 'none' }]; opt = { duration: 950, delay: retard + k * 32, easing: A.ressort(0.48) }; }
        opt.fill = 'backwards';
        l.animate(kf, opt);
      });
    }
    function changerMot(mot, sens) {
      var ancien = geantInt.querySelector('.v-mot:not(.sortant)');
      var m = document.createElement('div');
      m.className = 'v-mot';
      m.innerHTML = motHTML(mot);
      geantInt.appendChild(m);
      ajusterMot(m);
      m._ajuster = function () { ajusterMot(m); };
      if (!ancien) return;
      if (!anime) { ancien.remove(); return; }
      ancien.classList.add('sortant');
      var ls = lettresDe(ancien), fini = 0;
      ls.forEach(function (l) {
        var k = +l.style.getPropertyValue('--k') || 0, kf, opt;
        if (pack === 'luxe') { kf = [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translate3d(0,-30%,0)' }]; opt = { duration: 500, delay: k * 20, easing: 'ease-in' }; }
        else if (pack === 'minimal' || pack === 'artisanal') { kf = [{ opacity: 1 }, { opacity: 0 }]; opt = { duration: 300 }; }
        else { kf = [{ transform: 'none' }, { transform: 'translate3d(0,-112%,0) rotate(' + (-8 * sens) + 'deg)' }]; opt = { duration: 420, delay: k * 18, easing: 'cubic-bezier(.6,0,.8,.3)' }; }
        opt.fill = 'forwards';
        var an = l.animate(kf, opt);
        an.onfinish = function () { if (++fini >= ls.length) ancien.remove(); };
      });
      if (!ls.length) ancien.remove();
      animerLettresEntree(m, pack === 'luxe' ? 260 : 160);
    }

    function sortir(el, sens) {
      el.getAnimations().forEach(function (a) { a.cancel(); });
      el.classList.remove('actif');
      el.setAttribute('aria-hidden', 'true');
      if (!anime) return;
      el.classList.add('sortant');
      var kf, opt;
      if (pack === 'luxe') { kf = [{ transform: 'none', opacity: 1, filter: 'blur(0)' }, { transform: 'scale(.9) translate3d(0,-4%,0)', opacity: 0, filter: leger ? 'none' : 'blur(16px)' }]; opt = { duration: 600, easing: 'cubic-bezier(.5,0,.75,0)' }; }
      else if (pack === 'artisanal') { kf = [{ transform: 'none', opacity: 1 }, { transform: 'translate3d(' + (-sens * 12) + '%,-10%,0) rotate(' + (-sens * 10) + 'deg)', opacity: 0 }]; opt = { duration: 460, easing: 'cubic-bezier(.5,0,.75,0)' }; }
      else if (pack === 'minimal') { kf = [{ opacity: 1 }, { opacity: 0 }]; opt = { duration: 300 }; }
      else { kf = [{ transform: 'none', opacity: 1 }, { transform: 'translate3d(' + (-sens * 70) + '%,14%,0) rotate(' + (-sens * 80) + 'deg) scale(.4)', opacity: 0 }]; opt = { duration: 560, easing: 'cubic-bezier(.55,0,.75,.15)' }; }
      opt.fill = 'forwards';
      var an = el.animate(kf, opt);
      an.onfinish = function () { el.classList.remove('sortant'); an.cancel(); };
    }
    function entrer(el, sens, retard) {
      el.getAnimations().forEach(function (a) { a.cancel(); });
      el.classList.remove('sortant');
      el.classList.add('actif');
      el.removeAttribute('aria-hidden');
      if (!anime) return;
      var kf, opt;
      if (pack === 'luxe') { kf = [{ transform: 'scale(1.22)', opacity: 0, filter: leger ? 'none' : 'blur(24px)' }, { transform: 'none', opacity: 1, filter: 'blur(0)' }]; opt = { duration: 1150, delay: 260, easing: 'cubic-bezier(.16,1,.3,1)' }; }
      else if (pack === 'artisanal') { kf = [{ transform: 'translate3d(0,-38%,0) rotate(' + (sens * 9) + 'deg)', opacity: 0, offset: 0 }, { opacity: 1, offset: 0.3 }, { transform: 'none', opacity: 1 }]; opt = { duration: 1000, delay: 160, easing: A.ressort(0.55) }; }
      else if (pack === 'minimal') { kf = [{ opacity: 0, transform: 'scale(.96)' }, { opacity: 1, transform: 'none' }]; opt = { duration: 450, delay: 90, easing: 'ease-out' }; }
      else { kf = [{ transform: 'translate3d(' + (sens * 75) + '%,22%,0) rotate(' + (sens * 140) + 'deg) scale(.3)', opacity: 0, offset: 0 }, { opacity: 1, offset: 0.22 }, { transform: 'none', opacity: 1 }]; opt = { duration: 1250, delay: 110, easing: A.ressort(0.45) }; }
      if (retard != null) opt.delay = retard;
      opt.fill = 'backwards';
      el.animate(kf, opt);
    }
    function changerInfos(de, vers) {
      var a = infos[de], b = infos[vers];
      if (!a || !b) return;
      a.setAttribute('aria-hidden', 'true');
      b.removeAttribute('aria-hidden');
      if (!anime) { a.classList.add('cachee'); b.classList.remove('cachee'); return; }
      a.getAnimations().forEach(function (x) { x.cancel(); });
      b.getAnimations().forEach(function (x) { x.cancel(); });
      var an = a.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translate3d(0,-18px,0)' }], { duration: 260, easing: 'ease-in', fill: 'forwards' });
      an.onfinish = function () { a.classList.add('cachee'); an.cancel(); };
      b.classList.remove('cachee');
      b.animate([{ opacity: 0, transform: 'translate3d(0,26px,0)' }, { opacity: 1, transform: 'none' }], { duration: 700, delay: 240, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'backwards' });
    }
    function majRepere(i) {
      if (compteur) compteur.textContent = deux(i + 1);
      barres.forEach(function (b, k) { b.classList.toggle('actif', k === i); });
      vignettes.forEach(function (v, k) { if (k === i) v.setAttribute('aria-current', 'true'); else v.removeAttribute('aria-current'); });
    }
    function aller(i, o) {
      o = o || {};
      if (n < 2) return;
      i = (i + n) % n;
      if (i === courant) return;
      var t = performance.now();
      if (t - dernierChangement < 260) return;
      dernierChangement = t;
      var de = courant, sens = o.sens || (i === (de + 1) % n ? 1 : -1);
      courant = i;
      var d = slides[i].dataset;
      sortir(slides[de], sens);
      entrer(slides[i], sens);
      changerMot(d.mot, sens);
      changerInfos(de, i);
      majRepere(i);
      annoncer(d.nom + (d.prix ? ', ' + d.prix : ''));
    }
    var bp = sec.querySelector('.v-prec'), bs = sec.querySelector('.v-suiv');
    if (bp) bp.addEventListener('click', function () { aller(courant - 1, { sens: -1 }); });
    if (bs) bs.addEventListener('click', function () { aller(courant + 1, { sens: 1 }); });
    vignettes.forEach(function (v, k) { v.addEventListener('click', function () { aller(k); }); });
    sec.addEventListener('keydown', function (ev) {
      if (ev.target.closest('a, button') && !ev.target.closest('.v-nav, .v-vignettes')) return;
      if (ev.key === 'ArrowRight') { ev.preventDefault(); aller(courant + 1, { sens: 1 }); }
      if (ev.key === 'ArrowLeft') { ev.preventDefault(); aller(courant - 1, { sens: -1 }); }
    });

    // Glisser au doigt (ou à la souris), toucher le produit pour passer au suivant.
    var x0 = null, y0 = 0, dx = 0, glisse = false, t0 = 0, tireX = 0;
    if (n > 1) {
      scene.addEventListener('pointerdown', function (ev) {
        if (ev.button > 0) return;
        x0 = ev.clientX; y0 = ev.clientY; dx = 0; glisse = false; t0 = Date.now();
      });
      scene.addEventListener('pointermove', function (ev) {
        if (x0 === null) return;
        dx = ev.clientX - x0;
        var dy = ev.clientY - y0;
        if (!glisse && Math.abs(dx) > 12 && Math.abs(dx) > Math.abs(dy) * 1.2) {
          glisse = true;
          try { scene.setPointerCapture(ev.pointerId); } catch (er) { /* rien */ }
        }
        if (glisse) tireX = dx;
      });
      var finGeste = function (ev) {
        if (x0 === null) return;
        var vite = Date.now() - t0 < 320;
        if (glisse) {
          if (Math.abs(dx) > 60 || (vite && Math.abs(dx) > 28)) aller(courant + (dx < 0 ? 1 : -1), { sens: dx < 0 ? 1 : -1 });
        } else if (ev.type === 'pointerup' && Math.abs(dx) < 8) {
          aller(courant + 1, { sens: 1 });
        }
        x0 = null; glisse = false; tireX = 0;
      };
      scene.addEventListener('pointerup', finGeste);
      scene.addEventListener('pointercancel', finGeste);
    }

    // Inclinaison vers la souris (ordinateur) et léger décalage du doigt pendant le glissé : rien ne bouge seul.
    if (anime) {
      var cx = 0, cy = 0, tx = 0, ty = 0, cd = 0;
      if (fin && !leger) {
        sec.addEventListener('pointermove', function (ev) {
          if (ev.pointerType !== 'mouse') return;
          var r = sec.getBoundingClientRect();
          tx = (ev.clientX - r.left) / r.width - 0.5;
          ty = (ev.clientY - r.top) / r.height - 0.5;
        });
        sec.addEventListener('pointerleave', function () { tx = 0; ty = 0; });
      }
      var stopBoucle = A.boucle(function () {
        if (!visible) return;
        var ncx = A.lerp(cx, tx, 0.07), ncy = A.lerp(cy, ty, 0.07), ncd = A.lerp(cd, tireX, 0.22);
        if (Math.abs(ncx - cx) + Math.abs(ncy - cy) + Math.abs(ncd - cd) < 0.0004) return;
        cx = ncx; cy = ncy; cd = ncd;
        tilt.style.transform = 'translate3d(' + (cd * 0.55).toFixed(1) + 'px,0,0) rotateY(' + (cx * 18 + cd * 0.04).toFixed(2) + 'deg) rotateX(' + (-cy * 12).toFixed(2) + 'deg) rotate(' + (cd * 0.02).toFixed(2) + 'deg)';
        geantInt.style.transform = 'translate3d(' + (-cx * 34 - cd * 0.12).toFixed(1) + 'px,' + (-cy * 18).toFixed(1) + 'px,0)';
      });
      surArret('accueil', stopBoucle);
      // Au défilement : le produit monte et grossit, le mot géant descend, le bas s'efface.
      var stopDef = A.surDefilement(function (y, h) {
        if (y > h * 1.3) return;
        var p = Math.min(1, y / Math.max(1, sec.offsetHeight));
        parallax.style.transform = 'translate3d(0,' + (-y * 0.18).toFixed(1) + 'px,0) scale(' + (1 + p * 0.16).toFixed(4) + ')';
        geantZone.style.transform = 'translate3d(0,' + (y * 0.32).toFixed(1) + 'px,0)';
        if (bas) { bas.style.opacity = Math.max(0, 1 - p * 1.7).toFixed(3); bas.style.transform = 'translate3d(0,' + (y * 0.12).toFixed(1) + 'px,0)'; }
        if (slogan) slogan.style.opacity = Math.max(0, 1 - p * 2.4).toFixed(3);
      });
      surArret('accueil', stopDef);
      if ('IntersectionObserver' in window) {
        var io = new IntersectionObserver(function (l) { visible = l[0].isIntersecting; }, { threshold: 0 });
        io.observe(sec);
        surArret('accueil', function () { io.disconnect(); });
      }
    }

    // Entrée en scène (premier affichage, ou « rejouer ») : une seule fois.
    sec._entree = function () {
      if (!anime || !sec.isConnected) return;
      var b = slides[courant];
      var im = b.querySelector('img');
      var go = function () {
        if (pack === 'minimal') entrer(b, 1, 150);
        else b.animate([{ transform: 'translate3d(0,46%,0) rotate(-170deg) scale(.15)', opacity: 0, offset: 0 }, { opacity: 1, offset: 0.18 }, { transform: 'none', opacity: 1 }],
          { duration: pack === 'luxe' ? 1500 : 1450, delay: 120, easing: pack === 'luxe' ? 'cubic-bezier(.16,1,.3,1)' : A.ressort(0.42), fill: 'backwards' });
        animerLettresEntree(geantInt.querySelector('.v-mot'), 60);
        [slogan, bas, sec.querySelector('.macaron')].forEach(function (x, k) {
          if (x) x.animate([{ opacity: 0, transform: 'translate3d(0,30px,0)' }, { opacity: 1, transform: 'none' }], { duration: 900, delay: 500 + k * 140, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'backwards' });
        });
      };
      if (im && im.decode && !im.complete) im.decode().then(go, go); else go();
    };
  }

  /* ----- L'accueil avec une photo (quand aucun produit n'est mis en avant) ----- */
  function initAccueilPhoto(sec) {
    var v = sec.querySelector('video'), bp = sec.querySelector('.ap-pause');
    if (v) {
      v.muted = true;
      if (A.estAnime()) { var pr = v.play(); if (pr && pr.catch) pr.catch(function () {}); } else v.removeAttribute('autoplay');
      if (bp) {
        var majB = function () { bp.setAttribute('aria-label', v.paused ? 'Lire la vidéo' : 'Mettre la vidéo en pause'); bp.innerHTML = ico(v.paused ? 'lecture' : 'pause'); };
        majB();
        bp.addEventListener('click', function () { if (v.paused) v.play(); else v.pause(); });
        v.addEventListener('play', majB);
        v.addEventListener('pause', majB);
      }
    }
    if (A.estAnime()) {
      var media = sec.querySelector('.ap-media'), contenu = sec.querySelector('.ap-contenu');
      var stop = A.surDefilement(function (y, h) {
        if (y > h * 1.3) return;
        if (media) media.style.transform = 'translate3d(0,' + (y * 0.35).toFixed(1) + 'px,0) scale(' + (1.06 + y / h * 0.1).toFixed(4) + ')';
        if (contenu) contenu.style.transform = 'translate3d(0,' + (y * 0.15).toFixed(1) + 'px,0)';
      });
      surArret('accueil', stop);
    }
    sec._entree = function () {
      if (!A.estAnime()) return;
      var t = sec.querySelector('.ap-titre');
      if (t) t.querySelectorAll('.mot > span').forEach(function (s, k) {
        s.animate([{ transform: 'translate3d(0,110%,0)' }, { transform: 'none' }], { duration: 1100, delay: 200 + k * 90, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'backwards' });
      });
      ['.v-slogan', '.ap-accroche', '.v-actions'].forEach(function (s, k) {
        var x = sec.querySelector(s);
        if (x) x.animate([{ opacity: 0, transform: 'translate3d(0,24px,0)' }, { opacity: 1, transform: 'none' }], { duration: 900, delay: 500 + k * 130, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'backwards' });
      });
      var m = sec.querySelector('.ap-media');
      if (m) m.animate([{ transform: 'scale(1.25)', opacity: 0.2 }, { transform: 'scale(1.06)', opacity: 1 }], { duration: 1800, easing: 'cubic-bezier(.16,1,.3,1)' });
    };
  }

  /* ----- Le geste : film qui avance au défilement, rideaux entre les étapes ----- */
  function initRecit(sec) {
    if (!sec.classList.contains('epingle')) return;
    var etapes = Array.prototype.slice.call(sec.querySelectorAll('.recit-etape'));
    var n = etapes.length, barre = sec.querySelector('.recit-barre i');
    var portrait = window.innerWidth < window.innerHeight;
    var dpr = Math.min(window.devicePixelRatio || 1, portrait ? 2 : 1.5);
    var films = etapes.map(function (et) {
      var id = et.dataset.film, cv = et.querySelector('canvas');
      if (!id || !cv) return null;
      return { id: id, nb: +et.dataset.images || 48, cv: cv, ctx: cv.getContext('2d'), imgs: [], dessinee: -1, voulu: 0 };
    });
    var photos = etapes.map(function (et) { return et.querySelector('.recit-photo img'); });
    function taille() {
      films.forEach(function (f) {
        if (!f) return;
        var r = f.cv.getBoundingClientRect();
        f.cv.width = Math.max(1, Math.round(r.width * dpr));
        f.cv.height = Math.max(1, Math.round(r.height * dpr));
        f.dessinee = -1;
        dessiner(f, f.voulu);
      });
    }
    function url(f, k) { return 'images/film/' + f.id + '/' + (portrait ? 'm' : 'd') + deux(k) + '.webp'; }
    var file = [], enCours = 0, lance = false;
    function lancer() {
      if (lance) return;
      lance = true;
      films.forEach(function (f) {
        if (!f) return;
        for (var k = 0; k < f.nb; k += 3) file.push([f, k]);
        for (k = 1; k < f.nb; k += 3) file.push([f, k]);
        for (k = 2; k < f.nb; k += 3) file.push([f, k]);
      });
      pomper();
    }
    function pomper() {
      while (enCours < 6 && file.length) {
        (function (x) {
          var f = x[0], k = x[1], im = new Image();
          enCours++;
          im.decoding = 'async';
          im.onload = function () {
            enCours--;
            f.imgs[k] = im;
            if (f.dessinee < 0 || Math.abs(k - f.voulu) < Math.abs(f.dessinee - f.voulu)) dessiner(f, f.voulu);
            if (sec.isConnected) pomper();
          };
          im.onerror = function () { enCours--; if (sec.isConnected) pomper(); };
          im.src = url(f, k);
        })(file.shift());
      }
    }
    function proche(f, k) {
      if (f.imgs[k]) return k;
      for (var d = 1; d < f.nb; d++) { if (f.imgs[k - d]) return k - d; if (f.imgs[k + d]) return k + d; }
      return -1;
    }
    function dessiner(f, k) {
      f.voulu = k;
      var q = proche(f, k);
      if (q < 0 || q === f.dessinee) return;
      var im = f.imgs[q], cw = f.cv.width, ch = f.cv.height, iw = im.naturalWidth || 1, ih = im.naturalHeight || 1;
      var s = Math.max(cw / iw, ch / ih), w = iw * s, h = ih * s;
      f.ctx.drawImage(im, (cw - w) / 2, (ch - h) * 0.5, w, h);
      f.dessinee = q;
      f.cv.classList.add('pret');
    }
    taille();
    redims.recit = taille;
    var actifPrec = -1;
    var stop = A.surDefilement(function (y, h) {
      var r = sec.getBoundingClientRect();
      if (!lance && r.top < h * 2.2) lancer();
      if (r.bottom < 0 || r.top > h) return;
      var total = Math.max(1, r.height - h), p = A.borne(-r.top / total, 0, 1), pos = p * n, actif = 0;
      for (var i = 0; i < n; i++) {
        var et = etapes[i], rev = i === 0 ? 1 : A.borne((pos - i + 0.32) / 0.32, 0, 1);
        if (rev > 0.55) actif = i;
        if (i > 0) {
          var ev = A.ease.entreeSortie(rev);
          et.style.clipPath = rev >= 1 ? 'none' : 'inset(' + ((1 - ev) * 100).toFixed(2) + '% 0 0 0)';
          et.style.visibility = rev <= 0 ? 'hidden' : 'visible';
        }
        if (rev <= 0) continue;
        var lp = i === 0 ? A.borne(pos / 1.05, 0, 1) : A.borne((pos - i + 0.32) / 1.3, 0, 1);
        if (films[i]) dessiner(films[i], Math.round(lp * (films[i].nb - 1)));
        if (photos[i]) photos[i].style.transform = 'scale(' + (1.2 - 0.2 * lp).toFixed(4) + ')';
      }
      if (actif !== actifPrec) {
        etapes.forEach(function (et, k) { et.classList.toggle('actif', k === actif); });
        actifPrec = actif;
      }
      if (barre) barre.style.transform = 'scaleX(' + p.toFixed(4) + ')';
    });
    surArret('recit', stop);
    surArret('recit', function () { file = []; });
  }

  /* ----- Le produit vedette : les deux moitiés de la croûte s'écartent au défilement ----- */
  function initVedette(sec) {
    if (!sec.classList.contains('epingle')) return;
    var etape = sec.querySelector('.recit-etape'), haut = sec.querySelector('.ved-haut'), bas = sec.querySelector('.ved-bas'), mie = sec.querySelector('.ved-mie img');
    var stop = A.surDefilement(function (y, h) {
      var r = sec.getBoundingClientRect();
      if (r.bottom < -h * 0.2 || r.top > h * 1.2) return;
      var p = A.borne(-r.top / Math.max(1, r.height - h), 0, 1), o = A.ease.entreeSortie(A.borne((p - 0.16) / 0.56, 0, 1)), d = o * h * 0.41;
      haut.style.transform = 'translate3d(0,' + (-d).toFixed(1) + 'px,0)';
      bas.style.transform = 'translate3d(0,' + d.toFixed(1) + 'px,0)';
      mie.style.transform = 'scale(' + (1.16 - 0.14 * o).toFixed(4) + ')';
      etape.classList.toggle('actif', r.top < h * 0.45);
      etape.classList.toggle('ouverte', o > 0.42);
    });
    surArret('vedette', stop);
  }

  /* ----- La carte : onglets avec curseur qui glisse, aperçu flottant sur ordinateur ----- */
  function initCarte(sec) {
    var onglets = Array.prototype.slice.call(sec.querySelectorAll('.onglet'));
    var liste = sec.querySelector('.onglets'), curseur = sec.querySelector('.onglets-curseur'), actif = 0;
    function placer() {
      if (!curseur || !onglets[actif]) return;
      var o = onglets[actif];
      curseur.style.width = o.offsetWidth + 'px';
      curseur.style.transform = 'translate3d(' + o.offsetLeft + 'px,' + o.offsetTop + 'px,0)';
    }
    function choisir(i, focus) {
      var ancien = onglets[actif] ? document.getElementById(onglets[actif].getAttribute('aria-controls')) : null;
      actif = i;
      onglets.forEach(function (o, k) { o.setAttribute('aria-selected', k === i); o.tabIndex = k === i ? 0 : -1; });
      var o = onglets[i], neuf = document.getElementById(o.getAttribute('aria-controls'));
      if (ancien && ancien !== neuf) ancien.hidden = true;
      neuf.hidden = false;
      if (A.estAnime()) {
        neuf.querySelectorAll('.lp').forEach(function (l, k) {
          l.classList.add('vu');
          l.animate([{ opacity: 0, transform: 'translate3d(0,28px,0)' }, { opacity: 1, transform: 'none' }], { duration: 620, delay: Math.min(k, 8) * 55, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'backwards' });
        });
      } else neuf.querySelectorAll('.lp').forEach(function (l) { l.classList.add('vu'); });
      placer();
      if (focus) o.focus();
      var hh = (refs.entete && !refs.entete.classList.contains('cache') ? refs.entete.offsetHeight : 0);
      var zone = sec.querySelector('.onglets-zone');
      if (zone && zone.getBoundingClientRect().top <= hh + 2 && neuf.getBoundingClientRect().top < hh + zone.offsetHeight) {
        window.scrollTo({ top: window.scrollY + neuf.getBoundingClientRect().top - zone.offsetHeight - hh - 12, behavior: 'auto' });
      }
    }
    onglets.forEach(function (o, i) {
      o.addEventListener('click', function () { choisir(i); });
      o.addEventListener('keydown', function (ev) {
        var k = { ArrowRight: 1, ArrowLeft: -1, Home: -99, End: 99 }[ev.key];
        if (k === undefined) return;
        ev.preventDefault();
        choisir(k === -99 ? 0 : k === 99 ? onglets.length - 1 : (i + k + onglets.length) % onglets.length, true);
      });
    });
    if (curseur) {
      requestAnimationFrame(placer);
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(placer);
      redims.produits = placer;
    }
    // Aperçu du produit qui suit la souris (ordinateur).
    if (!A.pointeurFin() || !A.estAnime() || !sec.querySelector('.lp[data-apercu]')) return;
    var ap = document.createElement('div');
    ap.className = 'carte-apercu';
    ap.setAttribute('aria-hidden', 'true');
    ap.innerHTML = '<div class="carte-apercu-int"><img alt=""></div>';
    document.body.appendChild(ap);
    var im = ap.querySelector('img'), tx = 0, ty = 0, x = 0, y = 0, sur = null;
    sec.addEventListener('pointerover', function (ev) {
      var l = ev.target.closest && ev.target.closest('.lp[data-apercu]');
      if (!l || ev.pointerType !== 'mouse' || l === sur) return;
      sur = l;
      if (im.getAttribute('src') !== l.dataset.apercu) im.src = l.dataset.apercu;
      ap.classList.toggle('detoure', l.dataset.det === '1');
      if (!ap.classList.contains('visible')) { x = tx = ev.clientX; y = ty = ev.clientY; }
      ap.classList.add('visible');
    });
    sec.addEventListener('pointerout', function (ev) {
      if (!sur || (ev.relatedTarget && sur.contains(ev.relatedTarget))) return;
      var l2 = ev.relatedTarget && ev.relatedTarget.closest && ev.relatedTarget.closest('.lp[data-apercu]');
      if (l2) return;
      sur = null;
      ap.classList.remove('visible');
    });
    sec.addEventListener('pointermove', function (ev) { tx = ev.clientX; ty = ev.clientY; }, { passive: true });
    var stop = A.boucle(function () {
      if (!ap.classList.contains('visible')) return;
      var nx = A.lerp(x, tx, 0.2), ny = A.lerp(y, ty, 0.2);
      ap.style.transform = 'translate3d(' + (nx + 34).toFixed(1) + 'px,' + (ny - 130).toFixed(1) + 'px,0) rotate(' + A.borne((tx - x) * 0.06, -12, 12).toFixed(2) + 'deg)';
      x = nx; y = ny;
    });
    surArret('produits', stop);
    surArret('produits', function () { ap.remove(); });
  }

  /* ----- Notre histoire : texte qui s'allume, photo qui s'ouvre, chiffres qui défilent ----- */
  function initHistoire(sec) {
    A.compteurs(sec);
    var corps = sec.querySelector('.histoire-corps');
    if (corps) A.lecture(corps);
    var cadre = sec.querySelector('.histoire-cadre');
    if (cadre && A.estAnime() && !sec.querySelector('video')) {
      var im = cadre.querySelector('img');
      var stop = A.surDefilement(function (y, h) {
        var r = cadre.getBoundingClientRect();
        if (r.bottom < 0 || r.top > h) return;
        var p = A.borne((h - r.top) / (h * 0.85), 0, 1), q = A.ease.sortieCubique(p);
        cadre.style.clipPath = 'inset(' + ((1 - q) * 22).toFixed(2) + '% ' + ((1 - q) * 14).toFixed(2) + '% ' + ((1 - q) * 22).toFixed(2) + '% ' + ((1 - q) * 14).toFixed(2) + '% round var(--r-cartes))';
        if (im) im.style.transform = 'scale(' + (1.3 - 0.3 * q).toFixed(4) + ') translate3d(0,' + ((0.5 - A.borne((h - r.top) / (h + r.height), 0, 1)) * 40).toFixed(1) + 'px,0)';
      });
      surArret('histoire', stop);
    }
    var v = sec.querySelector('video'), b = sec.querySelector('.histoire-lecture');
    if (!v || !b) return;
    v.muted = true;
    var voulu = A.estAnime();
    var majB = function () { b.innerHTML = ico(v.paused ? 'lecture' : 'pause') + '<span>' + (v.paused ? 'Lecture' : 'Pause') + '</span>'; };
    b.addEventListener('click', function () { voulu = v.paused; if (v.paused) v.play(); else v.pause(); });
    v.addEventListener('play', majB);
    v.addEventListener('pause', majB);
    if ('IntersectionObserver' in window) {
      var o = new IntersectionObserver(function (l) {
        if (l[0].isIntersecting && voulu) { var pr = v.play(); if (pr && pr.catch) pr.catch(function () {}); }
        else if (!l[0].isIntersecting && !v.paused) v.pause();
      }, { threshold: 0.35 });
      o.observe(v);
      surArret('histoire', function () { o.disconnect(); });
    }
  }

  /* ----- Galerie : anneau 3D qu'on fait tourner (glisser + défilement) ----- */
  function initGalerie(sec) {
    var items = Array.prototype.slice.call(sec.querySelectorAll('.g-item'));
    var glisse = false;
    items.forEach(function (b, i) {
      b.addEventListener('click', function (ev) { if (glisse) { ev.preventDefault(); return; } visionneuse(items, i); });
    });
    var anneau = sec.querySelector('.anneau'), scene = sec.querySelector('.anneau-scene');
    if (!anneau) return;
    var n = items.length, R = 300, rot = 0, tire = 0, vit = 0, x0 = null, depart = 0, visible = false;
    function rayon() {
      var w = items[0].offsetWidth || 220;
      R = Math.round(w / (2 * Math.tan(Math.PI / n)) * 1.1);
      anneau.style.setProperty('--r', R + 'px');
    }
    rayon();
    redims.galerie = rayon;
    scene.addEventListener('pointerdown', function (ev) {
      if (ev.button > 0) return;
      x0 = ev.clientX; depart = ev.clientX; glisse = false; vit = 0;
    });
    scene.addEventListener('pointermove', function (ev) {
      if (x0 === null) return;
      var dx = ev.clientX - x0;
      if (!glisse && Math.abs(ev.clientX - depart) > 8) {
        glisse = true;
        try { scene.setPointerCapture(ev.pointerId); } catch (er) { /* rien */ }
      }
      if (!glisse) return;
      var d = dx * (360 / Math.max(600, R * 6.3)) * 1.6;
      tire += d; vit = d; x0 = ev.clientX;
    });
    var fin = function () { x0 = null; setTimeout(function () { glisse = false; }, 0); };
    scene.addEventListener('pointerup', fin);
    scene.addEventListener('pointercancel', fin);
    if ('IntersectionObserver' in window) {
      var o = new IntersectionObserver(function (l) { visible = l[0].isIntersecting; }, { rootMargin: '100px' });
      o.observe(sec);
      surArret('galerie', function () { o.disconnect(); });
    } else visible = true;
    var stop = A.boucle(function () {
      if (!visible) return;
      if (x0 === null) { tire += vit; vit *= 0.94; if (Math.abs(vit) < 0.01) vit = 0; }
      var r = sec.getBoundingClientRect(), h = window.innerHeight;
      var p = A.borne((h - r.top) / (h + r.height), 0, 1);
      var cible = -p * 200 + tire;
      rot = A.lerp(rot, cible, 0.12);
      anneau.style.transform = 'translate3d(0,0,' + (-R) + 'px) rotateY(' + rot.toFixed(2) + 'deg)';
      for (var k = 0; k < n; k++) {
        var ang = (k * 360 / n + rot) * Math.PI / 180, cz = Math.cos(ang);
        items[k].style.opacity = (0.28 + 0.72 * Math.max(0, cz)).toFixed(3);
        items[k].style.pointerEvents = cz > 0.55 ? 'auto' : 'none';
        items[k].tabIndex = cz > 0.55 ? 0 : -1;
      }
    });
    surArret('galerie', stop);
  }
  function visionneuse(items, depart) {
    var d = document.getElementById('visionneuse');
    if (!d || typeof d.showModal !== 'function') return;
    var i = depart, n = items.length;
    d.innerHTML = '<div class="visionneuse-int"><img alt=""><button class="rond vi-fermer" type="button" aria-label="Fermer">' + ico('fermer') + '</button>' +
      (n > 1 ? '<button class="rond vi-prec" type="button" aria-label="Photo précédente">' + ico('prec') + '</button><button class="rond vi-suiv" type="button" aria-label="Photo suivante">' + ico('suiv') + '</button><p class="vi-compteur" aria-live="polite"></p>' : '') + '</div>';
    var im = d.querySelector('img'), cpt = d.querySelector('.vi-compteur');
    function montrer(k) {
      i = (k + n) % n;
      var source = items[i].querySelector('img');
      im.src = source.currentSrc || source.src;
      im.alt = source.alt || '';
      if (cpt) cpt.textContent = (i + 1) + ' / ' + n;
      if (A.estAnime()) im.animate([{ opacity: 0, transform: 'scale(.94)' }, { opacity: 1, transform: 'none' }], { duration: 380, easing: 'cubic-bezier(.16,1,.3,1)' });
    }
    function fermer() { d.close(); }
    d.querySelector('.vi-fermer').addEventListener('click', fermer);
    if (n > 1) {
      d.querySelector('.vi-prec').addEventListener('click', function () { montrer(i - 1); });
      d.querySelector('.vi-suiv').addEventListener('click', function () { montrer(i + 1); });
    }
    d.onkeydown = function (ev) { if (ev.key === 'ArrowLeft') montrer(i - 1); if (ev.key === 'ArrowRight') montrer(i + 1); };
    d.onclick = function (ev) { if (ev.target === d || ev.target.classList.contains('visionneuse-int')) fermer(); };
    var x0 = null, zone = d.querySelector('.visionneuse-int');
    zone.addEventListener('pointerdown', function (ev) { x0 = ev.clientX; });
    zone.addEventListener('pointerup', function (ev) {
      if (x0 === null) return;
      var dx = ev.clientX - x0;
      x0 = null;
      if (Math.abs(dx) > 50 && n > 1) montrer(i + (dx < 0 ? 1 : -1));
    });
    d.onclose = function () { html.style.overflow = ''; if (items[i] && items[i].tabIndex >= 0) items[i].focus(); };
    montrer(i);
    html.style.overflow = 'hidden';
    d.showModal();
  }

  /* ----- Avis : la note s'affiche en comptant une fois ----- */
  function initAvis(sec) {
    A.compteurs(sec);
  }

  /* ----- En-tête, annonce, menu plein écran ----- */
  function initHaut(el) {
    mesurer();
    var ann = el.querySelector('.annonce');
    if (ann) {
      ann.querySelector('.annonce-fermer').addEventListener('click', function () {
        try { sessionStorage.setItem('bd-annonce-fermee', cleAnnonces(annoncesActives(c))); } catch (er) { /* rien */ }
        ann.remove();
        mesurer();
        S.ajuster();
      });
    }
    var bm = el.querySelector('.menu-bouton');
    if (bm) bm.addEventListener('click', function () { ouvrirMenu(true, bm); });
    surDefilement(window.scrollY || 0, window.innerHeight);
  }
  function ouvrirMenu(ouvrir, depuis) {
    var m = document.getElementById('menu'), bm = document.querySelector('.menu-bouton');
    if (!m) return;
    if (bm) bm.setAttribute('aria-expanded', ouvrir);
    html.classList.toggle('menu-ouvert', ouvrir);
    if (ouvrir) {
      m.hidden = false;
      html.style.overflow = 'hidden';
      if (A.estAnime()) {
        var r = (depuis || bm || m).getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
        var rr = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y)) + 20;
        m.querySelector('.menu-fond').animate([{ clipPath: 'circle(0px at ' + x + 'px ' + y + 'px)' }, { clipPath: 'circle(' + rr + 'px at ' + x + 'px ' + y + 'px)' }], { duration: 700, easing: 'cubic-bezier(.7,0,.2,1)' });
        m.querySelectorAll('nav a').forEach(function (a, k) {
          a.animate([{ transform: 'translate3d(0,110%,0)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 800, delay: 220 + k * 60, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'backwards' });
        });
        var inf = m.querySelector('.menu-infos');
        if (inf) inf.animate([{ opacity: 0, transform: 'translate3d(0,20px,0)' }, { opacity: 1, transform: 'none' }], { duration: 700, delay: 500, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'backwards' });
      }
      var a = m.querySelector('nav a');
      if (a) setTimeout(function () { a.focus(); }, 50);
    } else {
      var fini = function () { m.hidden = true; html.style.overflow = ''; if (bm) bm.focus(); };
      if (A.estAnime()) { var an = m.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 240, easing: 'ease-in' }); an.onfinish = fini; }
      else fini();
    }
  }
  function initMenu(zone) {
    var m = zone.querySelector('.menu');
    if (!m) return;
    m.querySelector('.menu-fermer').addEventListener('click', function () { ouvrirMenu(false); });
    m.querySelectorAll('nav a').forEach(function (a) {
      a.addEventListener('click', function () {
        m.hidden = true;
        html.style.overflow = '';
        html.classList.remove('menu-ouvert');
        var bm = document.querySelector('.menu-bouton');
        if (bm) bm.setAttribute('aria-expanded', 'false');
      });
    });
    m.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape') ouvrirMenu(false);
      if (ev.key === 'Tab') {
        var f = m.querySelectorAll('a, button'), p1 = f[0], dern = f[f.length - 1];
        if (ev.shiftKey && document.activeElement === p1) { ev.preventDefault(); dern.focus(); }
        else if (!ev.shiftKey && document.activeElement === dern) { ev.preventDefault(); p1.focus(); }
      }
    });
  }
  function initPied(el) {
    var b = el.querySelector('[data-bascule-calme]');
    if (b) b.addEventListener('click', function () { A.basculerCalme(); });
  }

  /* ---------- Écran d'arrivée (une fois par visite) ---------- */
  function demarrerIntro() {
    intro.el = document.getElementById('intro');
    if (!intro.el) return;
    if (html.classList.contains('sans-intro') || !A.estAnime()) { intro.el.remove(); intro.el = null; return; }
    intro.actif = true;
    intro.debut = performance.now();
    var compte = intro.el.querySelector('.intro-compte'), barre = intro.el.querySelector('.intro-barre i'), val = 0;
    intro.stop = A.boucle(function (t) {
      var cible = intro.pret ? 100 : Math.min(86, (t - intro.debut) / 16);
      val = A.lerp(val, cible, intro.pret ? 0.2 : 0.09);
      compte.textContent = Math.round(val);
      if (barre) barre.style.transform = 'scaleX(' + (val / 100).toFixed(3) + ')';
      if (intro.pret && val > 99.3) { intro.stop(); compte.textContent = '100'; finirIntro(); }
    });
    setTimeout(function () { intro.pret = true; }, 4200);
  }
  function introPrete() {
    var nom = intro.el && intro.el.querySelector('.intro-nom');
    if (nom && c) nom.textContent = c.identite.nom;
    var im = refs.accueil && refs.accueil.querySelector('.v-produit.actif img, .ap-img');
    var pret = function () { setTimeout(function () { intro.pret = true; }, Math.max(0, 1300 - (performance.now() - intro.debut))); };
    if (im && im.decode) im.decode().then(pret, pret); else pret();
  }
  function finirIntro() {
    try { sessionStorage.setItem('bd-intro', '1'); } catch (er) { /* rien */ }
    var el = intro.el;
    el.classList.add('fini');
    setTimeout(function () { if (intro.entree) intro.entree(); intro.entree = null; }, 250);
    setTimeout(function () { el.remove(); intro.actif = false; intro.el = null; }, 1300);
  }

  /* ---------- Démarrage (une seule fois) ---------- */
  S.init = function () {
    demarrerIntro();
    A.surDefilement(surDefilement);
    A.surDefilement(surBords);
    var redim = u.retarder(function () { mesurer(); S.ajuster(); A.relancerDefilement(); }, 160);
    window.addEventListener('resize', redim);
    window.addEventListener('orientationchange', redim);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { S.ajuster(); });
    setInterval(S.majStatuts, 30000);
    document.addEventListener('pointerdown', function (ev) {
      var b = ev.target.closest && ev.target.closest('.btn, .barre a');
      if (!b) return;
      b.classList.remove('presse');
      void b.offsetWidth;
      b.classList.add('presse');
      setTimeout(function () { b.classList.remove('presse'); }, 600);
    }, { passive: true });
  };
})();
