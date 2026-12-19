/* Démarrage : ouvre le dernier commerce, enregistre chaque changement, gère le mode présentation. */
(function () {
  'use strict';
  var u = BD.u, S = BD.stockage;
  var A = BD.app = {};
  var html = document.documentElement;
  var params = new URLSearchParams(location.search);
  var c = null;

  function toast(message, duree) {
    var t = document.getElementById('toast');
    if (!t) return;
    t.textContent = message;
    t.classList.add('visible');
    clearTimeout(toast.minuteur);
    toast.minuteur = setTimeout(function () { t.classList.remove('visible'); }, duree || 2800);
  }
  A.toast = toast;

  BD.site.init();

  /* ---------- Fenêtre d'aperçu (téléphone, tablette…) : reçoit le commerce du panneau ---------- */
  if (params.has('apercu')) {
    window.addEventListener('message', function (ev) {
      if (ev.source !== window.parent) return;
      var dd = ev.data;
      if (dd && dd.type === 'bd-commerce' && dd.commerce) BD.site.rendre(BD.normaliser(dd.commerce), { rejouer: !!dd.rejouer });
    });
    window.parent.postMessage({ type: 'bd-pret' }, '*');
    return;
  }

  A.commerce = function () { return c; };

  /* ---------- Modifications et enregistrement ---------- */
  var minuteurSauve = null, minuteurRendu = null;
  function etat(e) { if (BD.panneau && BD.panneau.etat) BD.panneau.etat(e); }
  function cacheStyle() {
    try { var p = BD.site.palette(c); localStorage.setItem('bd-style-cache', JSON.stringify({ fond: p.fond, texte: p.texte })); } catch (e) { /* rien */ }
  }
  function sauver() {
    minuteurSauve = null;
    if (!c) return Promise.resolve();
    var copie = c;
    return S.ecrire(copie).then(function () { etat('ok'); }).catch(function () {
      etat('erreur');
      toast('Impossible d’enregistrer : la mémoire de ce navigateur est pleine. Retirez une vidéo ou des photos, ou exportez le commerce.', 7000);
    });
  }
  function planifierSauve() { clearTimeout(minuteurSauve); minuteurSauve = setTimeout(sauver, 450); }
  function vider() { if (minuteurSauve) { clearTimeout(minuteurSauve); return sauver(); } return Promise.resolve(); }
  A.vider = vider;
  function rendre(delai) {
    clearTimeout(minuteurRendu);
    minuteurRendu = setTimeout(function () {
      BD.site.rendre(c);
      if (BD.panneau.apresRendu) BD.panneau.apresRendu();
      envoyerApercu(false);
    }, delai);
  }

  // fn modifie le commerce ; o : { texte, style, image, ref, rejouer }
  A.modifier = function (fn, o) {
    o = o || {};
    if (!c) return;
    fn(c);
    etat('attente');
    if (o.rejouer) {
      clearTimeout(minuteurRendu);
      BD.site.rendre(c, { rejouer: true });
      if (BD.panneau.apresRendu) BD.panneau.apresRendu();
      envoyerApercu(true);
    } else if (o.style) {
      BD.site.appliquerStyle(c);
      BD.anim.configurer(c);
      rendre(260);
    } else if (o.image) {
      var ref = o.ref ? o.ref() : null;
      if (ref) BD.site.majImage(o.image, ref);
      rendre(500);
    } else {
      rendre(o.texte ? 220 : 40);
    }
    planifierSauve();
    cacheStyle();
  };

  /* ---------- Commerces enregistrés ---------- */
  A.ouvrir = function (id, silencieux) {
    return vider().then(function () { return S.lire(id); }).then(function (x) {
      if (!x) { toast('Ce commerce est introuvable.'); return; }
      c = BD.normaliser(x);
      S.reglage('actif', c.id);
      BD.site.rendre(c, { rejouer: true });
      cacheStyle();
      if (BD.panneau.rafraichir) BD.panneau.rafraichir();
      envoyerApercu(true);
      if (!silencieux) toast('« ' + c.identite.nom + ' » est affiché.');
    });
  };
  A.nouveau = function (type, nom) {
    var x = BD.modeleVide(type);
    x.identite.nom = u.rempli(nom) ? nom.trim() : 'Nouveau commerce';
    return S.ecrire(x).then(function () { return A.ouvrir(x.id); });
  };
  A.dupliquer = function (id) {
    return vider().then(function () { return S.lire(id); }).then(function (x) {
      var y = BD.normaliser(u.clone(x));
      y.id = u.id('c'); y.demo = false; y.cree = new Date().toISOString();
      y.identite.nom = x.identite.nom + ' (copie)';
      return S.ecrire(y).then(function () { return A.ouvrir(y.id, true); }).then(function () { toast('Copie créée et affichée : « ' + y.identite.nom + ' ».'); });
    });
  };
  A.renommer = function (id, nom) {
    nom = String(nom || '').trim();
    if (!nom) return Promise.resolve();
    if (c && c.id === id) {
      A.modifier(function (x) { x.identite.nom = nom; });
      return vider();
    }
    return S.lire(id).then(function (x) { if (!x) return; x.identite.nom = nom; return S.ecrire(x); });
  };
  A.supprimer = function (id) {
    var etaitAffiche = c && c.id === id;
    if (etaitAffiche) { clearTimeout(minuteurSauve); minuteurSauve = null; }
    return S.supprimer(id).then(function () { return S.lister(); }).then(function (l) {
      if (!etaitAffiche) return;
      if (l.length) return A.ouvrir(l[0].id);
      var x = BD.modeleVide();
      return S.ecrire(x).then(function () { return A.ouvrir(x.id); });
    }).then(function () { toast('Commerce supprimé.'); });
  };
  A.importer = function (x, mode) {
    if (mode === 'copie') { x.id = u.id('c'); x.identite.nom = x.identite.nom + ' (importé)'; }
    x.demo = false;
    return S.ecrire(x).then(function () { return A.ouvrir(x.id, true); }).then(function () { toast('« ' + x.identite.nom + ' » est importé et affiché.'); });
  };
  A.reinitialiserDemo = function () {
    var cible = c && BD.DEMOS.some(function (d) { return d.id === c.id; }) ? c.id : 'demo-complet';
    clearTimeout(minuteurSauve); minuteurSauve = null;
    return Promise.all(BD.DEMOS.map(function (d) { return S.ecrire(d.f()); })).then(function () { return A.ouvrir(cible, true); })
      .then(function () { toast('Les ' + BD.DEMOS.length + ' commerces d’exemple sont remis comme au départ.'); });
  };

  /* ---------- Mode présentation ---------- */
  A.presentation = function (oui) {
    html.classList.toggle('presentation', oui);
    S.reglage('presentation', oui ? '1' : null);
    if (oui) {
      BD.panneau.fermer(true);
      fermerApercu();
      toast('Mode présentation. Pour revenir : tapez 5 fois sur « © … » tout en bas, ou tapez « panneau » au clavier.', 5000);
    } else {
      BD.panneau.ouvrir();
    }
  };
  function sortirPresentation() {
    html.classList.remove('presentation');
    S.reglage('presentation', null);
    BD.panneau.ouvrir();
  }
  var tampon = '';
  document.addEventListener('keydown', function (ev) {
    if (ev.ctrlKey || ev.metaKey || ev.altKey || !ev.key || ev.key.length !== 1) return;
    var t = ev.target;
    if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
    tampon = (tampon + ev.key.toLowerCase()).slice(-7);
    if (tampon === 'panneau') { tampon = ''; sortirPresentation(); }
  });
  var tapes = [];
  document.addEventListener('click', function (ev) {
    if (!ev.target.closest || !ev.target.closest('.pied-signature')) return;
    var t = Date.now();
    tapes = tapes.filter(function (x) { return t - x < 3000; });
    tapes.push(t);
    if (tapes.length >= 5) { tapes = []; sortirPresentation(); }
  });
  document.getElementById('bouton-reglages').addEventListener('click', function () {
    if (BD.panneau.estOuvert()) BD.panneau.fermer(); else BD.panneau.ouvrir();
  });

  /* ---------- Aperçu dans un cadre (téléphone, tablette, ordinateur) ---------- */
  function cadreApercu() {
    var z = document.getElementById('apercu');
    return z && !z.hidden ? z.querySelector('iframe') : null;
  }
  function envoyerApercu(rejouer) {
    var f = cadreApercu();
    if (f && f.contentWindow) { try { f.contentWindow.postMessage({ type: 'bd-commerce', commerce: c, rejouer: !!rejouer }, '*'); } catch (e) { /* rien */ } }
  }
  A.envoyerApercu = envoyerApercu;
  function fermerApercu() { var z = document.getElementById('apercu'); if (z && !z.hidden) { z.hidden = true; z.innerHTML = ''; } }
  A.fermerApercu = fermerApercu;
  window.addEventListener('message', function (ev) {
    var f = cadreApercu();
    if (f && ev.source === f.contentWindow && ev.data && ev.data.type === 'bd-pret') envoyerApercu(true);
  });

  /* ---------- Ne rien perdre en quittant ---------- */
  document.addEventListener('visibilitychange', function () { if (document.hidden) vider(); });
  window.addEventListener('pagehide', function () { vider(); });

  /* ---------- Toujours la dernière version ----------
     Le téléphone peut garder une ancienne page en mémoire (onglet resté ouvert, page gardée 10 minutes).
     Le site compare son numéro avec celui en ligne et se recharge une seule fois s'il est dépassé. */
  (function () {
    if (!/^https?:$/.test(location.protocol) || !window.fetch || window.parent !== window) return;
    var moi = document.querySelector('script[src*="js/app.js?v="]'), dernier = 0;
    var version = moi && (moi.getAttribute('src').match(/v=([\d.]+)/) || [])[1];
    if (!version) return;
    function verifier() {
      if (Date.now() - dernier < 60000 || document.documentElement.classList.contains('panneau-ouvert')) return;
      dernier = Date.now();
      fetch(location.pathname + '?maj=' + dernier, { cache: 'no-store' }).then(function (r) { return r.ok ? r.text() : ''; }).then(function (t) {
        var v = (t.match(/js\/app\.js\?v=([\d.]+)/) || [])[1], essai = null;
        if (!v || v === version) return;
        try { essai = sessionStorage.getItem('bd-maj'); if (essai !== v) sessionStorage.setItem('bd-maj', v); } catch (e) { return; }
        if (essai !== v) location.reload();
      }).catch(function () {});
    }
    window.addEventListener('load', function () { setTimeout(verifier, 600); });
    document.addEventListener('visibilitychange', function () { if (!document.hidden) verifier(); });
    window.addEventListener('pageshow', function (ev) { if (ev.persisted) verifier(); });
  })();

  /* ---------- Démarrage ---------- */
  function demarrer(x) {
    c = BD.normaliser(x);
    S.reglage('actif', c.id);
    BD.site.rendre(c);
    cacheStyle();
    BD.panneau.init(A);
    if (params.has('reglages') || location.hash === '#reglages') sortirPresentation();
    if (S.mode === 'memoire') toast('Attention : ce navigateur n’autorise pas l’enregistrement. Les changements seront perdus à la fermeture.', 7000);
  }
  // Exemples : écrits à la première visite. Passage à la version 2 : les exemples de la version 1 sont remplacés ;
  // s'ils avaient été modifiés, une copie « (v1) » est gardée pour ne rien perdre.
  function preparerExemples(tous) {
    var parId = {}, travaux = [];
    tous.forEach(function (x) { parId[x.id] = x; });
    var premiere = !tous.length || S.reglage('demos') !== '1';
    // Version 3 (palette fermée) : les exemples d'avant sont remplacés ; un exemple retouché est d'abord gardé en copie.
    // Une nouvelle édition des exemples (textes, photos) les remplace aussi, de la même façon.
    var passage = S.reglage('demos-v3') !== '1' || S.reglage('demos-edition') !== String(BD.EDITION_EXEMPLES);
    if (!premiere && !passage) return Promise.resolve();
    BD.DEMOS.forEach(function (d) {
      var ancien = parId[d.id];
      if (!ancien) { travaux.push(S.ecrire(d.f())); return; }
      if ((ancien.version || 1) >= BD.VERSION && (ancien.edition || 0) >= BD.EDITION_EXEMPLES) return;
      var modifie = Date.parse(ancien.modifie) - Date.parse(ancien.cree) > 5000;
      if (modifie) {
        var copie = u.clone(ancien);
        copie.id = u.id('c');
        copie.demo = false;
        copie.identite.nom = (copie.identite.nom || 'Commerce') + ' (ancienne version)';
        travaux.push(S.ecrire(copie));
      }
      travaux.push(S.ecrire(d.f()));
    });
    return Promise.all(travaux).then(function () { S.reglage('demos', '1'); S.reglage('demos-v2', '1'); S.reglage('demos-v3', '1'); S.reglage('demos-edition', BD.EDITION_EXEMPLES); });
  }
  S.init().then(function () { return S.tous(); }).then(preparerExemples).then(function () {
    var voulu = params.get('commerce') || S.reglage('actif') || 'demo-complet';
    return S.lire(voulu).then(function (x) { return x || S.lire('demo-complet'); })
      .then(function (x) { return x || S.lister().then(function (l) { return l.length ? S.lire(l[0].id) : null; }); });
  }).then(function (x) {
    demarrer(x || BD.demoComplet());
  }).catch(function (er) {
    if (window.console) console.error(er);
    demarrer(BD.demoComplet());
  });
})();
