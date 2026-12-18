/* Enregistrement des commerces sur l'appareil (IndexedDB, sinon localStorage), export et import. */
(function () {
  'use strict';
  var u = BD.u;
  var S = BD.stockage = {};
  var base = null;          // IndexedDB
  var memoire = {};         // secours si rien ne marche
  var CLE_LS = 'bd-commerces';
  S.mode = 'memoire';

  S.init = function () {
    return new Promise(function (ok) {
      var fini = false;
      function finir(m) { if (!fini) { fini = true; S.mode = m; document.documentElement.setAttribute('data-stockage', m); ok(m); } }
      try {
        if (!window.indexedDB) throw new Error('pas d’IndexedDB');
        var req = indexedDB.open('site-demo-boulangerie', 1);
        req.onupgradeneeded = function () {
          var db = req.result;
          if (!db.objectStoreNames.contains('commerces')) db.createObjectStore('commerces', { keyPath: 'id' });
        };
        req.onsuccess = function () { base = req.result; finir('indexeddb'); };
        req.onerror = function () { finir(lsDispo() ? 'localstorage' : 'memoire'); };
        req.onblocked = function () { finir(lsDispo() ? 'localstorage' : 'memoire'); };
        /* Certains navigateurs (navigation privée) ne répondent jamais : on n'attend pas plus de 6 secondes. */
        setTimeout(function () { finir(lsDispo() ? 'localstorage' : 'memoire'); }, 6000);
      } catch (e) { finir(lsDispo() ? 'localstorage' : 'memoire'); }
    });
  };
  function lsDispo() { try { localStorage.setItem('bd-test', '1'); localStorage.removeItem('bd-test'); return true; } catch (e) { return false; } }
  function lsTout() { try { return JSON.parse(localStorage.getItem(CLE_LS) || '{}'); } catch (e) { return {}; } }
  function tx(mode) { return base.transaction('commerces', mode).objectStore('commerces'); }
  function req2p(r) { return new Promise(function (ok, ko) { r.onsuccess = function () { ok(r.result); }; r.onerror = function () { ko(r.error); }; }); }

  S.tous = function () {
    if (S.mode === 'indexeddb') return req2p(tx('readonly').getAll());
    var t = S.mode === 'localstorage' ? lsTout() : memoire;
    return Promise.resolve(Object.keys(t).map(function (k) { return t[k]; }));
  };
  S.lister = function () {
    return S.tous().then(function (liste) {
      return liste.map(function (c) {
        return { id: c.id, nom: (c.identite && c.identite.nom) || 'Sans nom', type: c.identite && c.identite.type, modifie: c.modifie, demo: !!c.demo };
      }).sort(function (a, b) {
        if (a.id === 'demo-complet') return -1; if (b.id === 'demo-complet') return 1;
        if (a.id === 'demo-simple') return -1; if (b.id === 'demo-simple') return 1;
        return (b.modifie || '').localeCompare(a.modifie || '');
      });
    });
  };
  S.lire = function (id) {
    if (!id) return Promise.resolve(null);
    if (S.mode === 'indexeddb') return req2p(tx('readonly').get(id)).then(function (c) { return c || null; });
    var t = S.mode === 'localstorage' ? lsTout() : memoire;
    return Promise.resolve(t[id] ? u.clone(t[id]) : null);
  };
  S.ecrire = function (c) {
    c.modifie = new Date().toISOString();
    var copie = JSON.parse(JSON.stringify(c));
    if (S.mode === 'indexeddb') return req2p(tx('readwrite').put(copie));
    if (S.mode === 'localstorage') {
      var t = lsTout(); t[c.id] = copie;
      try { localStorage.setItem(CLE_LS, JSON.stringify(t)); return Promise.resolve(); }
      catch (e) { return Promise.reject(new Error('plein')); }
    }
    memoire[c.id] = copie;
    return Promise.resolve();
  };
  S.supprimer = function (id) {
    if (S.mode === 'indexeddb') return req2p(tx('readwrite').delete(id));
    if (S.mode === 'localstorage') { var t = lsTout(); delete t[id]; localStorage.setItem(CLE_LS, JSON.stringify(t)); }
    else delete memoire[id];
    return Promise.resolve();
  };

  /* Petits réglages (lus dès l'ouverture) */
  S.reglage = function (cle, valeur) {
    try {
      if (valeur === undefined) return localStorage.getItem('bd-' + cle);
      if (valeur === null) localStorage.removeItem('bd-' + cle); else localStorage.setItem('bd-' + cle, String(valeur));
    } catch (e) { return null; }
  };

  /* ---------- Export ---------- */
  // Toutes les photos venant d'Internet sont mises dans le fichier ; celles fournies avec le site (images/…) restent des chemins.
  function versTexte(src) {
    if (!src || /^data:/.test(src) || /^images\//.test(src)) return Promise.resolve(src);
    if (/^blob:/.test(src) || /^https?:/.test(src)) {
      return fetch(src).then(function (r) { if (!r.ok) throw new Error(); return r.blob(); })
        .then(function (b) { return u.lireFichier(b); }).catch(function () { return src; });
    }
    return Promise.resolve(src);
  }
  function parcourirImages(obj, travail) {
    var promesses = [];
    (function visiter(o) {
      if (!o || typeof o !== 'object') return;
      if (Array.isArray(o)) { o.forEach(visiter); return; }
      if (typeof o.src === 'string' && ('x' in o || 'fondAccueil' in o)) promesses.push(travail(o));
      Object.keys(o).forEach(function (k) { if (o[k] && typeof o[k] === 'object') visiter(o[k]); });
    })(obj);
    return Promise.all(promesses);
  }
  S.preparerExport = function (commerce) {
    var copie = u.clone(commerce);
    return parcourirImages(copie, function (img) {
      return versTexte(img.src).then(function (s) { img.src = s; });
    }).then(function () {
      return { format: BD.FORMAT, version: BD.VERSION, exporte: new Date().toISOString(), commerce: copie };
    });
  };
  S.nomFichier = function (commerce) { return 'commerce-' + u.slug(commerce.identite && commerce.identite.nom) + '.json'; };
  S.exporter = function (commerce) {
    return S.preparerExport(commerce).then(function (paquet) {
      var texte = JSON.stringify(paquet);
      var fichier = new Blob([texte], { type: 'application/json' });
      var nom = S.nomFichier(commerce);
      var a = document.createElement('a');
      a.href = URL.createObjectURL(fichier);
      a.download = nom;
      document.body.appendChild(a);
      a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
      return { nom: nom, taille: fichier.size, blob: fichier };
    });
  };
  S.partager = function (commerce) {
    return S.preparerExport(commerce).then(function (paquet) {
      var f = new File([JSON.stringify(paquet)], S.nomFichier(commerce), { type: 'application/json' });
      if (!navigator.canShare || !navigator.canShare({ files: [f] })) throw new Error('partage impossible');
      return navigator.share({ files: [f], title: commerce.identite.nom });
    });
  };
  S.partageDispo = function () {
    try { return !!(navigator.canShare && navigator.canShare({ files: [new File(['{}'], 'a.json', { type: 'application/json' })] })); }
    catch (e) { return false; }
  };

  /* ---------- Import ---------- */
  S.lireImport = function (fichier) {
    return u.lireFichier(fichier, 'texte').then(function (texte) {
      var donnees;
      try { donnees = JSON.parse(texte); } catch (e) { throw new Error('Ce fichier n’est pas un commerce enregistré (fichier illisible).'); }
      var c = donnees && donnees.commerce ? donnees.commerce : donnees;
      if (!c || typeof c !== 'object' || !c.identite) throw new Error('Ce fichier ne contient pas de commerce.');
      return BD.normaliser(c);
    });
  };
})();
