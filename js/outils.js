/* Outils communs : textes, couleurs, prix, horaires, images. */
window.BD = window.BD || {};
(function () {
  'use strict';
  var u = BD.u = {};

  /* ---------- Textes ---------- */
  u.echapper = function (s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };
  // *mots* -> italique d'accent ; retour à la ligne -> <br>
  u.fmt = function (s) {
    var t = u.echapper(s).trim();
    t = t.replace(/\*([^*]+)\*/g, '<em class="accent">$1</em>').replace(/\*/g, '');
    t = t.replace(/ ([!?:;»€%])/g, '\u00a0$1').replace(/« /g, '«\u00a0');
    return t.replace(/\r?\n/g, '<br>');
  };
  u.brut = function (s) { return String(s == null ? '' : s).replace(/\*/g, '').replace(/\s+/g, ' ').trim(); };
  u.paragraphes = function (s) {
    return String(s || '').split(/\n\s*\n/).map(function (p) { return p.trim(); }).filter(Boolean)
      .map(function (p) { return '<p>' + u.fmt(p) + '</p>'; }).join('');
  };
  u.rempli = function (s) { return String(s == null ? '' : s).trim() !== ''; };
  u.slug = function (s) {
    return String(s || 'commerce').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
      .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 48) || 'commerce';
  };
  u.id = function (prefixe) {
    return (prefixe || 'x') + '_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  };
  u.clone = function (o) { return JSON.parse(JSON.stringify(o)); };
  u.get = function (obj, chemin) {
    return chemin.split('.').reduce(function (o, k) { return o == null ? undefined : o[k]; }, obj);
  };
  u.set = function (obj, chemin, val) {
    var parts = chemin.split('.'), o = obj;
    for (var i = 0; i < parts.length - 1; i++) {
      if (o[parts[i]] == null || typeof o[parts[i]] !== 'object') o[parts[i]] = {};
      o = o[parts[i]];
    }
    o[parts[parts.length - 1]] = val;
  };
  // Complète « obj » avec les clés manquantes de « modele » (sans écraser).
  u.completer = function (obj, modele) {
    if (Array.isArray(modele)) return Array.isArray(obj) ? obj : u.clone(modele);
    if (modele && typeof modele === 'object') {
      if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return u.clone(modele);
      Object.keys(modele).forEach(function (k) { obj[k] = u.completer(obj[k], modele[k]); });
      return obj;
    }
    return obj === undefined ? modele : obj;
  };
  u.attendre = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
  u.retarder = function (fn, ms) {
    var t; return function () { var a = arguments, s = this; clearTimeout(t); t = setTimeout(function () { fn.apply(s, a); }, ms); };
  };

  /* ---------- Couleurs ---------- */
  u.rgb = function (hex) {
    var h = String(hex || '#000').replace('#', '').trim();
    if (h.length === 3) h = h.split('').map(function (c) { return c + c; }).join('');
    var n = parseInt(h.slice(0, 6), 16);
    if (isNaN(n)) return [0, 0, 0];
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  };
  u.hex = function (r) {
    return '#' + r.map(function (v) { v = Math.max(0, Math.min(255, Math.round(v))); return (v < 16 ? '0' : '') + v.toString(16); }).join('');
  };
  u.melange = function (a, b, t) {
    var x = u.rgb(a), y = u.rgb(b);
    return u.hex([x[0] + (y[0] - x[0]) * t, x[1] + (y[1] - x[1]) * t, x[2] + (y[2] - x[2]) * t]);
  };
  u.luminance = function (hex) {
    return u.rgb(hex).map(function (v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); })
      .reduce(function (s, v, i) { return s + v * [0.2126, 0.7152, 0.0722][i]; }, 0);
  };
  u.contraste = function (a, b) {
    var x = u.luminance(a), y = u.luminance(b);
    return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
  };
  u.estSombre = function (hex) { return u.luminance(hex) < 0.22; };
  // Couleur de texte lisible sur un fond : la meilleure parmi les candidates.
  u.texteSur = function (fond, candidats) {
    var c = (candidats || []).concat(['#ffffff', '#161210']);
    return c.reduce(function (best, x) { return u.contraste(fond, x) > u.contraste(fond, best) ? x : best; }, c[0]);
  };
  u.rgba = function (hex, a) { var r = u.rgb(hex); return 'rgba(' + r[0] + ',' + r[1] + ',' + r[2] + ',' + a + ')'; };
  u.couleurValide = function (s) { return /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(String(s || '').trim()); };

  /* ---------- Prix ---------- */
  u.prix = function (v) {
    var s = String(v == null ? '' : v).trim();
    if (!s) return '';
    var m = s.replace(/\s/g, '').replace('€', '').replace(',', '.');
    if (/^\d+(\.\d+)?$/.test(m)) {
      var n = parseFloat(m);
      var txt = (Math.round(n * 100) % 100 === 0 && n >= 10) ? String(Math.round(n)) : n.toFixed(2).replace('.', ',');
      return txt + ' €';
    }
    return s;
  };

  /* ---------- Dates et horaires ---------- */
  u.JOURS = [
    { id: 'lun', nom: 'Lundi' }, { id: 'mar', nom: 'Mardi' }, { id: 'mer', nom: 'Mercredi' }, { id: 'jeu', nom: 'Jeudi' },
    { id: 'ven', nom: 'Vendredi' }, { id: 'sam', nom: 'Samedi' }, { id: 'dim', nom: 'Dimanche' }
  ];
  var MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
  u.minutes = function (hhmm) {
    var m = /^(\d{1,2})[:hH](\d{2})?$/.exec(String(hhmm || '').trim());
    if (!m) return null;
    return parseInt(m[1], 10) * 60 + parseInt(m[2] || '0', 10);
  };
  u.heure = function (hhmm) {
    var t = u.minutes(hhmm);
    if (t == null) return '';
    var h = Math.floor(t / 60) % 24, mn = t % 60;
    return h + ' h' + (mn ? ' ' + (mn < 10 ? '0' : '') + mn : '');
  };
  u.dateISO = function (d) {
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  };
  u.date = function (iso, avecAnnee) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || ''));
    if (!m) return '';
    var j = parseInt(m[3], 10);
    return (j === 1 ? '1er' : j) + ' ' + MOIS[parseInt(m[2], 10) - 1] + (avecAnnee ? ' ' + m[1] : '');
  };
  u.indexJour = function (d) { return (d.getDay() + 6) % 7; }; // lundi = 0
  u.plages = function (jour) {
    if (!jour || jour.etat !== 'ouvert') return [];
    return (jour.plages || []).map(function (p) { return [u.minutes(p[0]), u.minutes(p[1])]; })
      .filter(function (p) { return p[0] != null && p[1] != null && p[1] > p[0]; });
  };
  u.horairesRenseignes = function (h) {
    return !!h && u.JOURS.some(function (j) { var x = h[j.id]; return x && (x.etat === 'ferme' || u.plages(x).length); });
  };
  u.fermetureEnCours = function (infos, d) {
    var iso = u.dateISO(d);
    return (infos.fermetures || []).filter(function (f) { return f.du && iso >= f.du && iso <= (f.au || f.du); })[0] || null;
  };
  u.prochaineFermeture = function (infos, d) {
    var iso = u.dateISO(d);
    return (infos.fermetures || []).filter(function (f) { return f.du && f.du > iso; })
      .sort(function (a, b) { return a.du < b.du ? -1 : 1; })[0] || null;
  };
  // État d'ouverture maintenant : { etat: 'ouvert' | 'ferme' | 'inconnu', titre, detail }
  u.etatOuverture = function (infos, maintenant) {
    var d = maintenant || new Date();
    var h = infos && infos.horaires;
    if (!u.horairesRenseignes(h)) return { etat: 'inconnu', titre: '', detail: '' };
    var exc = u.fermetureEnCours(infos, d);
    if (exc) {
      return { etat: 'ferme', exceptionnel: true, titre: 'Fermé',
        detail: (exc.motif ? exc.motif + ' · ' : '') + (exc.au && exc.au !== exc.du ? 'retour le ' + u.date(lendemain(exc.au)) : 'réouverture demain') };
    }
    var maintenantMin = d.getHours() * 60 + d.getMinutes();
    var i = u.indexJour(d);
    var ajd = u.plages(h[u.JOURS[i].id]);
    for (var k = 0; k < ajd.length; k++) {
      if (maintenantMin >= ajd[k][0] && maintenantMin < ajd[k][1]) {
        var reste = ajd[k][1] - maintenantMin;
        return { etat: 'ouvert', titre: reste <= 45 ? 'Ferme bientôt' : 'Ouvert', detail: 'jusqu’à ' + u.heure(fmtMin(ajd[k][1])), bientot: reste <= 45 };
      }
    }
    // Prochaine ouverture (dans les 7 jours)
    for (var n = 0; n < 8; n++) {
      var jd = new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
      if (n > 0 && u.fermetureEnCours(infos, jd)) continue;
      var p = u.plages(h[u.JOURS[u.indexJour(jd)].id]);
      for (var q = 0; q < p.length; q++) {
        if (n === 0 && p[q][0] <= maintenantMin) continue;
        var quand = n === 0 ? 'à ' : n === 1 ? 'demain à ' : u.JOURS[u.indexJour(jd)].nom.toLowerCase() + ' à ';
        return { etat: 'ferme', titre: 'Fermé', detail: 'ouvre ' + quand + u.heure(fmtMin(p[q][0])) };
      }
    }
    return { etat: 'ferme', titre: 'Fermé', detail: '' };
  };
  function fmtMin(m) { return Math.floor(m / 60) + ':' + String(m % 60).padStart(2, '0'); }
  function lendemain(iso) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
    if (!m) return iso;
    return u.dateISO(new Date(+m[1], +m[2] - 1, +m[3] + 1));
  }
  u.texteHoraires = function (jour) {
    if (!jour || !jour.etat) return '';
    if (jour.etat === 'ferme') return 'Fermé';
    return u.plages(jour).map(function (p) { return u.heure(fmtMin(p[0])) + ' – ' + u.heure(fmtMin(p[1])); }).join(' · ');
  };

  /* ---------- Liens ---------- */
  u.lienTel = function (tel) { var t = String(tel || '').replace(/[^\d+]/g, ''); return t ? 'tel:' + t : ''; };
  u.lienMaps = function (infos) {
    if (!infos) return '';
    if (u.rempli(infos.lienMaps)) return u.url(infos.lienMaps);
    if (u.rempli(infos.adresse)) return 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(u.brut(infos.adresse));
    return '';
  };
  u.url = function (s) {
    var t = String(s || '').trim();
    if (!t) return '';
    if (/^(https?:|mailto:|tel:)/i.test(t)) return t;
    if (/^[\w.-]+\.[a-z]{2,}/i.test(t)) return 'https://' + t;
    return '';
  };

  /* ---------- Images ---------- */
  var cacheObjets = new Map();
  // Une image enregistrée en texte (data:) devient une adresse courte (blob:) : plus rapide à réafficher.
  u.source = function (src) {
    if (!src) return '';
    // Photos fournies : le numéro évite que le navigateur garde une ancienne photo du même nom.
    if (/^images\/(demo|produits)\//.test(src) && /^http/.test(location.protocol)) return src + '?v=' + BD.VERSION_PHOTOS;
    if (src.indexOf('data:') !== 0) return src;
    var deja = cacheObjets.get(src);
    if (deja) return deja;
    try {
      var virgule = src.indexOf(',');
      var entete = src.slice(5, virgule), type = entete.split(';')[0] || 'application/octet-stream';
      var b64 = entete.indexOf('base64') >= 0;
      var donnees = src.slice(virgule + 1);
      var blob;
      if (b64) {
        var bin = atob(donnees), tab = new Uint8Array(bin.length);
        for (var i = 0; i < bin.length; i++) tab[i] = bin.charCodeAt(i);
        blob = new Blob([tab], { type: type });
      } else {
        blob = new Blob([decodeURIComponent(donnees)], { type: type });
      }
      var url = URL.createObjectURL(blob);
      cacheObjets.set(src, url);
      return url;
    } catch (e) { return src; }
  };
  u.lireFichier = function (fichier, mode) {
    return new Promise(function (ok, ko) {
      var r = new FileReader();
      r.onload = function () { ok(r.result); };
      r.onerror = function () { ko(r.error); };
      if (mode === 'texte') r.readAsText(fichier); else r.readAsDataURL(fichier);
    });
  };
  // Réduit une photo (téléphone : souvent 4000 px) pour garder un site rapide et un export léger.
  u.preparerImage = function (fichier, maxCote, qualite) {
    maxCote = maxCote || 1600; qualite = qualite || 0.82;
    return u.lireFichier(fichier).then(function (dataUrl) {
      if (/^data:image\/(svg|gif)/.test(dataUrl)) return dataUrl;
      return new Promise(function (ok, ko) {
        var img = new Image();
        img.onload = function () {
          var w = img.naturalWidth, h = img.naturalHeight, k = Math.min(1, maxCote / Math.max(w, h));
          var c = document.createElement('canvas');
          c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(h * k));
          var ctx = c.getContext('2d');
          ctx.imageSmoothingQuality = 'high';
          ctx.drawImage(img, 0, 0, c.width, c.height);
          var garderTransparence = /^data:image\/png/.test(dataUrl);
          var sortie = c.toDataURL(garderTransparence ? 'image/webp' : 'image/webp', qualite);
          if (sortie.indexOf('data:image/webp') !== 0) sortie = garderTransparence ? c.toDataURL('image/png') : c.toDataURL('image/jpeg', qualite);
          ok(sortie);
        };
        img.onerror = function () { ko(new Error('format')); };
        img.src = dataUrl;
      });
    });
  };
  u.tailleTexte = function (octets) {
    if (octets < 1024 * 1024) return Math.max(1, Math.round(octets / 1024)) + ' Ko';
    return (octets / 1024 / 1024).toFixed(1).replace('.', ',') + ' Mo';
  };
})();
