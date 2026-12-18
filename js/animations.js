/* Moteur d'animations : packs, mode calme, apparitions, défilement, ressorts, lettres, poussière de farine,
   boutons aimantés, curseur, compteurs, bandeau qui accélère, texte qui se lit au défilement, couleurs de page. */
(function () {
  'use strict';
  var A = BD.anim = {};
  var html = document.documentElement;
  var params = new URLSearchParams(location.search);
  var mqReduit = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  var mqFin = window.matchMedia ? window.matchMedia('(hover: hover) and (pointer: fine)') : { matches: false };
  var cfg = { pack: 'energique', intensite: 'normale', vitesse: 1, options: {} };

  /* ---------- Appareil modeste : on allège ---------- */
  A.allege = (function () {
    var n = navigator.hardwareConcurrency || 8, m = navigator.deviceMemory || 8;
    var eco = navigator.connection && navigator.connection.saveData;
    return !!(eco || n <= 4 || m <= 2);
  })();
  A.pointeurFin = function () { return !!mqFin.matches; };

  /* ---------- Mode calme (préférence du visiteur) ---------- */
  A.calmeVisiteur = function () {
    if (params.has('calme')) return true;
    try {
      var v = localStorage.getItem('bd-calme');
      if (v === '1') return true;
      if (v === '0') return false;
    } catch (e) { /* rien */ }
    return !!mqReduit.matches;
  };
  A.basculerCalme = function () {
    var oui = !A.calmeVisiteur();
    try { localStorage.setItem('bd-calme', oui ? '1' : '0'); } catch (e) { /* rien */ }
    var com = BD.site && BD.site.commerce && BD.site.commerce();
    if (com) BD.site.rendre(com, { rejouer: true });
  };
  A.estAnime = function () { return !A.calmeVisiteur(); };
  A.option = function (k) { return cfg.options[k] !== false; };
  A.pack = function () { return cfg.pack; };
  A.force = function () { return cfg.intensite === 'douce' ? 0.6 : cfg.intensite === 'forte' ? 1.35 : 1; };
  A.duree = function (ms) { return Math.round(ms / cfg.vitesse); };

  A.configurer = function (com) {
    var an = (com && com.animations) || {};
    cfg.pack = ['energique', 'luxe', 'artisanal', 'minimal'].indexOf(an.pack) >= 0 ? an.pack : 'energique';
    cfg.intensite = { faible: 'douce', douce: 'douce', normale: 'normale', forte: 'forte' }[an.intensite] || 'normale';
    cfg.vitesse = Math.min(2, Math.max(0.5, Number(an.vitesse) || 1));
    cfg.options = an;
    var anime = A.estAnime();
    html.classList.toggle('anime', anime);
    html.classList.toggle('calme', !anime);
    html.classList.toggle('allege', A.allege);
    html.classList.toggle('pointeur-fin', A.pointeurFin());
    ['energique', 'luxe', 'artisanal', 'minimal'].forEach(function (p) { html.classList.toggle('pack-' + p, p === cfg.pack); });
    ['douce', 'normale', 'forte'].forEach(function (p) { html.classList.toggle('int-' + p, p === cfg.intensite); });
    ['titres', 'produits', 'galerie', 'boutons', 'hero'].forEach(function (k) { html.classList.toggle('sans-' + k, an[k] === false); });
    html.style.setProperty('--vitesse', cfg.vitesse);
    html.style.setProperty('--force', A.force());
  };

  /* ---------- Courbes ---------- */
  A.ease = {
    sortieExpo: function (t) { return t >= 1 ? 1 : 1 - Math.pow(2, -10 * t); },
    entreeSortie: function (t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; },
    sortieCubique: function (t) { return 1 - Math.pow(1 - t, 3); },
    lisse: function (t) { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); }
  };
  var supporteLinear = !!(window.CSS && CSS.supports && CSS.supports('animation-timing-function', 'linear(0, 1)'));
  var ressorts = {};
  // Ressort amorti (rebond) traduit en courbe CSS linear() ; sinon une courbe qui dépasse un peu.
  A.ressort = function (amorti) {
    amorti = amorti || 0.5;
    var cle = amorti.toFixed(2);
    if (ressorts[cle]) return ressorts[cle];
    if (!supporteLinear) return (ressorts[cle] = amorti < 0.45 ? 'cubic-bezier(.2,1.5,.35,1)' : 'cubic-bezier(.22,1.25,.36,1)');
    var w = 2 * Math.PI * 1.6, z = amorti, wd = w * Math.sqrt(1 - z * z), pts = [];
    for (var i = 0; i <= 48; i++) {
      var t = i / 48 * 1.15;
      var x = 1 - Math.exp(-z * w * t) * (Math.cos(wd * t) + (z * w / wd) * Math.sin(wd * t));
      pts.push(+x.toFixed(4));
    }
    pts[pts.length - 1] = 1;
    return (ressorts[cle] = 'linear(' + pts.join(',') + ')');
  };
  A.lerp = function (a, b, t) { return a + (b - a) * t; };
  A.borne = function (v, a, b) { return Math.min(b, Math.max(a, v)); };

  /* ---------- Une seule boucle d'images pour tout le site (en pause si l'onglet est caché) ---------- */
  var taches = [], enCours = false, dernier = 0;
  function tour(t) {
    if (!taches.length || document.hidden) { enCours = false; return; }
    var dt = Math.min(64, dernier ? t - dernier : 16);
    dernier = t;
    for (var i = 0; i < taches.length; i++) { try { taches[i](t, dt); } catch (e) { if (window.console) console.error(e); } }
    requestAnimationFrame(tour);
  }
  A.boucle = function (fn) {
    taches.push(fn);
    if (!enCours) { enCours = true; dernier = 0; requestAnimationFrame(tour); }
    return function () { var i = taches.indexOf(fn); if (i >= 0) taches.splice(i, 1); };
  };
  document.addEventListener('visibilitychange', function () {
    if (!document.hidden && taches.length && !enCours) { enCours = true; dernier = 0; requestAnimationFrame(tour); }
  });

  /* ---------- Défilement : une seule écoute, des abonnés ---------- */
  var abonnes = [], prevu = false, vitesseDef = 0, yPrec = window.scrollY || 0, tPrec = 0, minuteurV = null;
  function majDefilement() {
    prevu = false;
    var y = window.scrollY || 0, h = window.innerHeight, t = performance.now();
    var dt = Math.max(8, t - (tPrec || t - 16));
    vitesseDef = A.lerp(vitesseDef, (y - yPrec) / dt, 0.35);
    yPrec = y; tPrec = t;
    clearTimeout(minuteurV);
    minuteurV = setTimeout(function () { vitesseDef = 0; }, 140);
    for (var i = 0; i < abonnes.length; i++) { try { abonnes[i](y, h); } catch (e) { if (window.console) console.error(e); } }
  }
  A.surDefilement = function (fn) {
    abonnes.push(fn);
    fn(window.scrollY || 0, window.innerHeight);
    return function () { var i = abonnes.indexOf(fn); if (i >= 0) abonnes.splice(i, 1); };
  };
  A.vitesseDefilement = function () { return vitesseDef; };
  A.relancerDefilement = majDefilement;
  window.addEventListener('scroll', function () { if (!prevu) { prevu = true; requestAnimationFrame(majDefilement); } }, { passive: true });
  window.addEventListener('resize', function () { if (!prevu) { prevu = true; requestAnimationFrame(majDefilement); } });
  // Progression d'un élément épinglé : 0 quand son haut touche le haut de l'écran, 1 quand son bas touche le bas.
  A.progression = function (el, h) {
    var r = el.getBoundingClientRect();
    var total = Math.max(1, r.height - h);
    return A.borne(-r.top / total, 0, 1);
  };

  /* ---------- Apparitions au défilement ---------- */
  var io = null;
  A.observer = function () {
    var els = document.querySelectorAll('[data-r]:not(.vu)');
    if (!A.estAnime() || !('IntersectionObserver' in window)) {
      els.forEach(function (el) { el.classList.add('vu'); });
      return;
    }
    if (!io) {
      io = new IntersectionObserver(function (entrees) {
        entrees.forEach(function (en) {
          if (en.isIntersecting) { en.target.classList.add('vu'); io.unobserve(en.target); }
        });
      }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
    }
    els.forEach(function (el) { io.observe(el); });
  };
  A.rejouer = function () {
    document.querySelectorAll('[data-r].vu').forEach(function (el) { el.classList.remove('vu'); });
    var com = BD.site && BD.site.commerce && BD.site.commerce();
    if (com) BD.site.rendre(com, { rejouer: true });
    else A.observer();
  };

  /* ---------- Texte découpé en lettres (lu d'un bloc par les lecteurs d'écran) ---------- */
  A.lettres = function (texte, classe) {
    var e = BD.u.echapper, i = 0;
    return '<span class="sr">' + e(texte) + '</span><span class="' + (classe || 'lettres') + '" aria-hidden="true">' +
      String(texte).split(' ').map(function (mot) {
        return '<span class="mot-l">' + Array.from(mot).map(function (ch) { return '<span class="l" style="--i:' + (i++) + '">' + e(ch) + '</span>'; }).join('') + '</span>';
      }).join('<span class="l esp"> </span>') + '</span>';
  };
  // Taille de police pour qu'un texte remplisse une largeur donnée.
  A.ajusterLargeur = function (el, largeur, min, max) {
    if (!el || !largeur) return;
    el.style.fontSize = '100px';
    var w = el.scrollWidth || el.getBoundingClientRect().width || 1;
    el.style.fontSize = Math.max(min || 24, Math.min(max || 600, 100 * largeur / w)).toFixed(1) + 'px';
  };

  /* ---------- Poussière de farine (canvas) ---------- */
  A.poussiere = function (canvas, o) {
    o = o || {};
    var ctx = canvas.getContext('2d'), dpr = Math.min(window.devicePixelRatio || 1, 2), w = 0, h = 0;
    var nb = Math.round((A.allege ? 26 : window.innerWidth < 700 ? 46 : 90) * (o.densite || 1));
    var pts = [], visible = true, couleur = o.couleur || '255,255,255', arret = null;
    function taille() {
      var r = canvas.getBoundingClientRect();
      w = Math.max(1, r.width); h = Math.max(1, r.height);
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    function nouveau(p) {
      p = p || {};
      p.x = Math.random() * w; p.y = Math.random() * h;
      p.r = 0.6 + Math.random() * (Math.random() < 0.12 ? 3.4 : 1.6);
      p.a = 0.18 + Math.random() * 0.5;
      p.vx = (Math.random() - 0.5) * 0.12; p.vy = -0.05 - Math.random() * 0.18;
      p.ph = Math.random() * 6.28;
      return p;
    }
    taille();
    for (var i = 0; i < nb; i++) pts.push(nouveau());
    var ro = window.ResizeObserver ? new ResizeObserver(taille) : null;
    if (ro) ro.observe(canvas);
    var vu = 'IntersectionObserver' in window ? new IntersectionObserver(function (l) { visible = l[0].isIntersecting; }) : null;
    if (vu) vu.observe(canvas);
    function dessiner(t, dt) {
      if (!visible) return;
      var k = dt / 16;
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = 'rgb(' + couleur + ')';
      for (var i = 0; i < pts.length; i++) {
        var p = pts[i];
        p.vx *= 0.985; p.vy = A.lerp(p.vy, -0.08, 0.01);
        p.x += (p.vx + Math.sin(t / 1400 + p.ph) * 0.12) * k;
        p.y += p.vy * k;
        if (p.y < -10 || p.x < -20 || p.x > w + 20 || p.y > h + 20) { nouveau(p); p.y = h + 6; }
        ctx.globalAlpha = p.a;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.2832); ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
    if (A.estAnime()) arret = A.boucle(dessiner);
    return {
      eclater: function (x, y, force) {
        force = (force || 1) * A.force();
        for (var i = 0; i < pts.length; i++) {
          var p = pts[i];
          if (Math.random() < 0.55) { p.x = x + (Math.random() - 0.5) * 60; p.y = y + (Math.random() - 0.5) * 60; }
          var dx = p.x - x, dy = p.y - y, d = Math.max(20, Math.sqrt(dx * dx + dy * dy));
          var v = (4 + Math.random() * 7) * force * 60 / d;
          p.vx += dx / d * v; p.vy += dy / d * v - 1.2 * force;
        }
      },
      couleur: function (rgb) { couleur = rgb; },
      arreter: function () { if (arret) arret(); if (ro) ro.disconnect(); if (vu) vu.disconnect(); }
    };
  };

  /* ---------- Boutons aimantés (ordinateur) ---------- */
  A.aimanter = function (racine) {
    if (!A.estAnime() || !A.pointeurFin() || !A.option('boutons')) return;
    (racine || document).querySelectorAll('[data-aimant]').forEach(function (el) {
      if (el.dataset.aimante) return;
      el.dataset.aimante = '1';
      el.addEventListener('pointermove', function (ev) {
        var r = el.getBoundingClientRect();
        var x = ev.clientX - r.left - r.width / 2, y = ev.clientY - r.top - r.height / 2;
        el.style.setProperty('--ax', (x * 0.28).toFixed(1) + 'px');
        el.style.setProperty('--ay', (y * 0.32).toFixed(1) + 'px');
      });
      el.addEventListener('pointerleave', function () { el.style.setProperty('--ax', '0px'); el.style.setProperty('--ay', '0px'); });
    });
  };

  /* ---------- Curseur (ordinateur) ---------- */
  var curseur = null;
  A.curseur = function () {
    if (curseur || !A.estAnime() || !A.pointeurFin() || A.allege) return;
    curseur = document.createElement('div');
    curseur.className = 'curseur';
    curseur.setAttribute('aria-hidden', 'true');
    curseur.innerHTML = '<span class="curseur-point"></span><span class="curseur-texte"></span>';
    document.body.appendChild(curseur);
    html.classList.add('avec-curseur');
    var tx = -100, ty = -100, x = -100, y = -100, texte = curseur.querySelector('.curseur-texte');
    window.addEventListener('pointermove', function (ev) {
      if (ev.pointerType !== 'mouse') return;
      tx = ev.clientX; ty = ev.clientY;
      var t = ev.target && ev.target.closest ? ev.target : null;
      var cible = t ? t.closest('a, button, [data-curseur], summary, label, input, select, textarea') : null;
      var lab = cible && cible.getAttribute('data-curseur');
      curseur.classList.toggle('sur-lien', !!cible && !lab);
      curseur.classList.toggle('avec-texte', !!lab);
      curseur.classList.toggle('cache', !!(t && t.closest('#panneau, #apercu, .bouton-reglages')));
      if (lab && texte.textContent !== lab) texte.textContent = lab;
    }, { passive: true });
    document.addEventListener('pointerleave', function () { tx = ty = -100; });
    A.boucle(function () {
      x = A.lerp(x, tx, 0.24); y = A.lerp(y, ty, 0.24);
      curseur.style.transform = 'translate3d(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px,0)';
    });
  };

  /* ---------- Compteurs (« 24 h », « 2014 ») ---------- */
  A.compteurs = function (racine) {
    var els = racine.querySelectorAll('[data-compte]');
    if (!els.length || !A.estAnime() || !('IntersectionObserver' in window)) return;
    // data-compte : nombre entier ; data-dec : chiffres après la virgule (48 avec data-dec="1" donne 4,8).
    function depart(el) { var b = parseFloat(el.dataset.compte); return b > 1000 ? b - 60 : 0; }
    function ecrire(el, v) {
      var dec = parseInt(el.dataset.dec, 10) || 0;
      var t = dec ? (v / Math.pow(10, dec)).toFixed(dec).replace('.', ',') : String(v);
      el.textContent = (el.dataset.format || '#').replace('#', t);
    }
    function lancer(el) {
      var but = parseFloat(el.dataset.compte), debut = performance.now(), d = A.duree(1700), de = depart(el);
      var stop = A.boucle(function (t) {
        var p = Math.min(1, (t - debut) / d);
        ecrire(el, Math.round(A.lerp(de, but, A.ease.sortieExpo(p))));
        if (p >= 1) stop();
      });
    }
    els.forEach(function (el) { ecrire(el, depart(el)); });
    var o = new IntersectionObserver(function (l) {
      l.forEach(function (en) { if (en.isIntersecting) { o.unobserve(en.target); lancer(en.target); } });
    }, { threshold: 0.6 });
    els.forEach(function (el) { o.observe(el); });
  };

  /* ---------- Bandeau qui défile et accélère avec le défilement ---------- */
  A.bandeau = function (el) {
    var pistes = el.querySelectorAll('.bandeau-piste');
    if (!pistes.length || !A.estAnime()) return;
    var x = 0, vu = true, inclin = 0, elan = 0, largeurs = [];
    var o = 'IntersectionObserver' in window ? new IntersectionObserver(function (l) { vu = l[0].isIntersecting; }) : null;
    if (o) o.observe(el);
    function mesurer() { largeurs = Array.prototype.map.call(pistes, function (p) { return p.firstElementChild ? p.firstElementChild.getBoundingClientRect().width : 1000; }); }
    mesurer();
    window.addEventListener('resize', mesurer);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(mesurer);
    var stop = A.boucle(function (t, dt) {
      if (!el.isConnected) { stop(); return; }
      if (!vu || el.classList.contains('en-pause')) return;
      var v = A.vitesseDefilement();
      inclin = A.lerp(inclin, A.borne(v * 5, -12, 12), 0.1);
      elan = A.lerp(elan, Math.min(2.2, Math.abs(v) * 1.2), 0.08);
      x += (0.05 + elan) * dt * cfg.vitesse;
      pistes.forEach(function (p, i) {
        var lw = largeurs[i] || 1000, dx = x % lw;
        p.style.transform = 'translate3d(' + (i % 2 ? dx - lw : -dx).toFixed(1) + 'px,0,0) skewX(' + (-inclin).toFixed(2) + 'deg)';
      });
    });
  };

  /* ---------- Texte qui « s'allume » mot à mot en défilant ---------- */
  A.lecture = function (el) {
    var mots = el.querySelectorAll('.mot-lu');
    if (!mots.length) return;
    if (!A.estAnime()) { mots.forEach(function (m) { m.classList.add('lu'); }); return; }
    var n = mots.length, dernier = -1;
    var stop = A.surDefilement(function (y, h) {
      if (!el.isConnected) { stop(); return; }
      var r = el.getBoundingClientRect();
      var p = A.borne((h * 0.82 - r.top) / (r.height + h * 0.3), 0, 1);
      var k = Math.round(p * n);
      if (k === dernier) return;
      dernier = k;
      for (var i = 0; i < n; i++) mots[i].classList.toggle('lu', i < k);
    });
  };

  /* ---------- Couleur de la page qui change d'une section à l'autre ---------- */
  var ioCouleurs = null;
  A.couleursPage = function (sections, surChangement) {
    if (ioCouleurs) ioCouleurs.disconnect();
    if (!('IntersectionObserver' in window)) return;
    ioCouleurs = new IntersectionObserver(function (l) {
      l.forEach(function (en) {
        if (!en.isIntersecting) return;
        var s = en.target;
        document.body.style.backgroundColor = s.dataset.fond || '';
        document.body.style.color = s.dataset.encre || '';
        if (surChangement) surChangement(s);
      });
    }, { rootMargin: '-46% 0px -53% 0px', threshold: 0 });
    sections.forEach(function (s) { ioCouleurs.observe(s); });
  };
})();
