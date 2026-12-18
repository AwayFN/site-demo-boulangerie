/* Moteur d'animations : packs, intensité, vitesse, mode calme.
   Le contenu est visible par défaut ; il n'est masqué (pour apparaître) que si html.anime est présent. */
(function () {
  'use strict';
  var u = BD.u;
  var A = BD.anim = {};
  var d = document.documentElement;
  var reduit = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  var pack = 'artisanal', amp = 1, vitesse = 1, actif = true;

  // Appareil modeste : moins de particules, pas de flou animé.
  (function () {
    var n = navigator, c = n.connection || {};
    if ((n.hardwareConcurrency && n.hardwareConcurrency <= 4) || (n.deviceMemory && n.deviceMemory <= 2) || c.saveData) d.classList.add('allege');
  })();

  A.calmeVisiteur = function () { try { return localStorage.getItem('bd-calme') === '1'; } catch (e) { return false; } };
  A.basculerCalme = function () {
    try { if (A.calmeVisiteur()) localStorage.removeItem('bd-calme'); else localStorage.setItem('bd-calme', '1'); } catch (e) { /* rien */ }
  };
  A.calme = function () { return reduit.matches || /[?&]calme/.test(location.search) || A.calmeVisiteur(); };
  A.estAnime = function () { return d.classList.contains('anime'); };

  A.configurer = function (com) {
    var a = com.animations || {};
    actif = !A.calme();
    pack = a.pack || 'artisanal';
    amp = { faible: 0.5, normale: 1, forte: 1.6 }[a.intensite] || 1;
    vitesse = Math.max(0.5, Math.min(1.5, parseFloat(a.vitesse) || 1));
    d.classList.toggle('anime', actif);
    BD.PACKS.forEach(function (p) { d.classList.toggle('pack-' + p.id, p.id === pack); });
    ['faible', 'normale', 'forte'].forEach(function (k) { d.classList.toggle('int-' + k, (a.intensite || 'normale') === k); });
    ['hero', 'titres', 'produits', 'galerie', 'boutons'].forEach(function (k) { d.classList.toggle('a-' + k, a[k] !== false); });
    d.style.setProperty('--v', String(vitesse));
    d.style.setProperty('--amp', String(amp));
  };
  if (reduit.addEventListener) {
    reduit.addEventListener('change', function () { var c = BD.site.commerce(); if (c) BD.site.rendre(c); });
  }

  /* Apparitions au défilement */
  var io = null;
  A.observer = function () {
    if (io) io.disconnect();
    var els = document.querySelectorAll('[data-r]:not(.vu)');
    if (!actif || !('IntersectionObserver' in window)) {
      els.forEach(function (el) { el.classList.add('vu'); });
      return;
    }
    io = new IntersectionObserver(function (entrees) {
      entrees.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('vu'); io.unobserve(en.target); }
      });
    }, { rootMargin: '0px 0px -7% 0px' });
    /* Ce qui est déjà à l'écran (même tout en bas, comme l'adresse de l'accueil) apparaît tout de suite. */
    var hEcran = window.innerHeight;
    els.forEach(function (el) {
      var r = el.getBoundingClientRect();
      if (r.top < hEcran && r.bottom > 0 && (r.width || r.height)) el.classList.add('vu');
      else io.observe(el);
    });
  };
  /* Arrivé tout en bas de la page : plus rien ne reste caché. */
  A.finDePage = function () {
    var de = document.documentElement;
    if (window.scrollY + window.innerHeight < de.scrollHeight - 8) return;
    document.querySelectorAll('[data-r]:not(.vu)').forEach(function (el) { el.classList.add('vu'); if (io) io.unobserve(el); });
  };
  A.rejouer = function () {
    var c = BD.site.commerce();
    if (c) BD.site.rendre(c, { rejouer: true });
  };

  /* Farine qui vole dans la lumière (pack Artisanal) */
  var stopFarine = null;
  A.farine = function (canvas, sec) {
    if (stopFarine) { stopFarine(); stopFarine = null; }
    if (!canvas || !actif || !d.classList.contains('a-hero')) return;
    var ctx = canvas.getContext('2d');
    if (!ctx) return;
    var dpr = Math.min(1.5, window.devicePixelRatio || 1);
    var nb = Math.round((d.classList.contains('allege') ? 14 : 34) * (0.5 + amp * 0.5));
    var w = 0, h = 0, parts = [], marche = false, raf = 0, dernier = 0, visible = true;
    var point = document.createElement('canvas');
    point.width = point.height = 32;
    var pc = point.getContext('2d'), g = pc.createRadialGradient(16, 16, 0, 16, 16, 16);
    g.addColorStop(0, 'rgba(255,250,240,1)'); g.addColorStop(0.45, 'rgba(255,247,232,.5)'); g.addColorStop(1, 'rgba(255,247,232,0)');
    pc.fillStyle = g; pc.fillRect(0, 0, 32, 32);
    function taille() {
      w = canvas.clientWidth; h = canvas.clientHeight;
      canvas.width = Math.max(1, Math.round(w * dpr)); canvas.height = Math.max(1, Math.round(h * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    function nouvelle(enBas) {
      return { x: Math.random() * w, y: enBas ? h + 10 : Math.random() * h, r: 1.2 + Math.random() * 3.2,
        vy: -(7 + Math.random() * 16), vx: (Math.random() - 0.5) * 8, ph: Math.random() * 6.28, a: 0.12 + Math.random() * 0.38 };
    }
    taille();
    for (var i = 0; i < nb; i++) parts.push(nouvelle(false));
    function boucle(t) {
      if (!marche) return;
      var dt = dernier ? Math.min(0.05, (t - dernier) / 1000) : 0.016;
      dernier = t;
      ctx.clearRect(0, 0, w, h);
      for (var k = 0; k < parts.length; k++) {
        var p = parts[k];
        p.x += (p.vx + Math.sin(t * 0.0006 + p.ph) * 7) * dt * vitesse;
        p.y += p.vy * dt * vitesse;
        if (p.y < -12) { parts[k] = nouvelle(true); continue; }
        ctx.globalAlpha = p.a * Math.min(1, p.y / 90) * Math.min(1, (h - p.y) / 140 + 0.15);
        ctx.drawImage(point, p.x - p.r * 2, p.y - p.r * 2, p.r * 4, p.r * 4);
      }
      ctx.globalAlpha = 1;
      raf = requestAnimationFrame(boucle);
    }
    function demarrer() { if (marche || !visible || document.hidden) return; marche = true; dernier = 0; raf = requestAnimationFrame(boucle); }
    function arreter() { marche = false; cancelAnimationFrame(raf); }
    var obs = 'IntersectionObserver' in window ? new IntersectionObserver(function (l) { visible = l[0].isIntersecting; if (visible) demarrer(); else arreter(); }) : null;
    if (obs) obs.observe(sec || canvas);
    function vis() { if (document.hidden) arreter(); else demarrer(); }
    document.addEventListener('visibilitychange', vis);
    var redim = u.retarder(taille, 200);
    window.addEventListener('resize', redim);
    demarrer();
    stopFarine = function () {
      arreter();
      if (obs) obs.disconnect();
      document.removeEventListener('visibilitychange', vis);
      window.removeEventListener('resize', redim);
    };
  };

  /* Étiquette suspendue : on peut la tirer vers le bas (ressort) ; tirée jusqu'au bout, elle mène aux horaires. */
  A.etiquette = function (el) {
    if (!el) return;
    var carte = el.querySelector('.etiquette-carte'), ficelle = el.querySelector('.etiquette-ficelle');
    var base = 0, rot = 0, tir = 0, vr = 0, vt = 0, raf = 0, prise = null, bouge = false;
    function appliquer() {
      el.style.transform = Math.abs(rot) > 0.01 ? 'rotate(' + rot.toFixed(2) + 'deg)' : '';
      ficelle.style.height = tir > 0.2 ? (base + tir).toFixed(1) + 'px' : '';
    }
    function ressort() {
      cancelAnimationFrame(raf);
      if (!A.estAnime()) { rot = tir = vr = vt = 0; appliquer(); raf = 0; return; }
      var t0 = performance.now();
      function pas(t) {
        var dt = Math.min(0.032, Math.max(0.001, (t - t0) / 1000));
        t0 = t;
        vr += (-90 * rot - 5.5 * vr) * dt; rot += vr * dt;
        vt += (-320 * tir - 26 * vt) * dt; tir += vt * dt;
        if (tir < 0) { tir = 0; vt = 0; }
        appliquer();
        if (Math.abs(rot) < 0.03 && Math.abs(vr) < 0.05 && tir < 0.2 && Math.abs(vt) < 0.3) { rot = tir = vr = vt = 0; appliquer(); raf = 0; return; }
        raf = requestAnimationFrame(pas);
      }
      raf = requestAnimationFrame(pas);
    }
    el._impulsion = function (dy) {
      if (prise) return;
      vr += Math.max(-35, Math.min(35, dy * 0.5)) * amp;
      if (!raf) { el.style.animation = 'none'; ressort(); }
    };
    carte.addEventListener('pointerdown', function (ev) {
      if (ev.button > 0) return;
      if (tir < 0.2) base = ficelle.offsetHeight;
      prise = { x: ev.clientX, y: ev.clientY };
      bouge = false;
      cancelAnimationFrame(raf); raf = 0;
      el.style.animation = 'none';
      try { carte.setPointerCapture(ev.pointerId); } catch (e) { /* rien */ }
    });
    carte.addEventListener('pointermove', function (ev) {
      if (!prise) return;
      var dx = ev.clientX - prise.x, dy = ev.clientY - prise.y;
      if (!bouge && Math.abs(dx) + Math.abs(dy) > 6) bouge = true;
      if (!bouge) return;
      var bas = Math.max(0, dy);
      tir = bas / (1 + bas / 260);
      rot = Math.max(-16, Math.min(16, -dx * 0.12));
      appliquer();
      var assez = tir > 100;
      if (assez && !el.classList.contains('tire') && navigator.vibrate) { try { navigator.vibrate(12); } catch (e) { /* rien */ } }
      el.classList.toggle('tire', assez);
    });
    function lacher() {
      if (!prise) return;
      prise = null;
      var assez = el.classList.contains('tire');
      el.classList.remove('tire');
      ressort();
      if (assez) {
        var cible = document.querySelector(carte.getAttribute('href'));
        if (cible) setTimeout(function () { cible.scrollIntoView({ behavior: A.estAnime() ? 'smooth' : 'auto' }); }, 220);
      }
    }
    carte.addEventListener('pointerup', lacher);
    carte.addEventListener('pointercancel', lacher);
    carte.addEventListener('click', function (ev) { if (bouge) { ev.preventDefault(); bouge = false; } });
  };
  A.secouer = function (el, dy) { if (el && el._impulsion && dy) el._impulsion(dy); };

  /* Chiffres qui comptent */
  A.compteurs = function (racine) {
    var els = racine.querySelectorAll('[data-compteur]');
    if (!els.length || !actif || !('IntersectionObserver' in window)) return;
    var obs = new IntersectionObserver(function (l) {
      l.forEach(function (en) {
        if (!en.isIntersecting) return;
        obs.unobserve(en.target);
        var el = en.target, fin = parseInt(el.dataset.compteur, 10), av = el.dataset.avant || '', ap = el.dataset.apres || '';
        var t0 = 0, duree = 1400 / vitesse;
        function pas(t) {
          if (!t0) t0 = t;
          var p = Math.min(1, (t - t0) / duree), x = 1 - Math.pow(1 - p, 3);
          el.textContent = av + Math.round(fin * x) + ap;
          if (p < 1) requestAnimationFrame(pas);
        }
        el.textContent = av + '0' + ap;
        requestAnimationFrame(pas);
      });
    }, { rootMargin: '0px 0px -7% 0px' });
    els.forEach(function (el) { obs.observe(el); });
  };

  /* Changement de catégorie */
  A.basculer = function (ancien, neuf) {
    if (ancien) ancien.hidden = true;
    if (!neuf) return;
    neuf.hidden = false;
    var enfants = Array.prototype.slice.call(neuf.children);
    enfants.forEach(function (x) { x.classList.add('vu'); });
    neuf.querySelectorAll('[data-r]').forEach(function (x) { x.classList.add('vu'); });
    if (!actif || !d.classList.contains('a-produits') || !neuf.animate) return;
    var leger = d.classList.contains('allege');
    enfants.slice(0, 12).forEach(function (el, i) {
      var o = { duration: 520 / vitesse, delay: i * 45 / vitesse, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'backwards' }, k;
      if (pack === 'luxe') k = [{ opacity: 0, transform: 'translateY(' + (10 * amp) + 'px)', filter: leger ? 'none' : 'blur(' + (5 * amp) + 'px)' }, { opacity: 1, transform: 'none', filter: 'none' }];
      else if (pack === 'energique') { k = [{ opacity: 0, transform: 'translateY(' + (28 * amp) + 'px) scale(.9)' }, { opacity: 1, transform: 'none' }]; o.easing = 'cubic-bezier(.34,1.56,.64,1)'; o.duration = 480 / vitesse; }
      else if (pack === 'minimal') { k = [{ opacity: 0 }, { opacity: 1 }]; o.delay = 0; o.duration = 380 / vitesse; }
      else k = [{ opacity: 0, transform: 'translateY(' + (16 * amp) + 'px)' }, { opacity: 1, transform: 'none' }];
      el.animate(k, o);
    });
  };

  /* Nom géant de la vitrine qui change */
  A.changerTexte = function (span, texte, apres) {
    if (!span) return;
    if (span.textContent === texte) { if (apres) apres(); return; }
    if (!actif || !span.animate) { span.textContent = texte; if (apres) apres(); return; }
    if (span.getAnimations) span.getAnimations().forEach(function (a) { a.cancel(); });
    var duree = 220 / vitesse, sortie, entree, courbe = 'cubic-bezier(.2,.8,.2,1)';
    if (pack === 'energique') {
      sortie = [{ transform: 'none', opacity: 1 }, { transform: 'translateY(-40%) rotate(-4deg)', opacity: 0 }];
      entree = [{ transform: 'translateY(50%) rotate(5deg) scale(.9)', opacity: 0 }, { transform: 'none', opacity: 1 }];
      courbe = 'cubic-bezier(.34,1.56,.64,1)';
    } else if (pack === 'luxe') {
      sortie = [{ opacity: 1, filter: 'blur(0)' }, { opacity: 0, filter: 'blur(14px)' }];
      entree = [{ opacity: 0, filter: 'blur(14px)', transform: 'scale(1.04)' }, { opacity: 1, filter: 'blur(0)', transform: 'none' }];
    } else if (pack === 'minimal') {
      sortie = [{ opacity: 1 }, { opacity: 0 }];
      entree = [{ opacity: 0 }, { opacity: 1 }];
    } else {
      sortie = [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(-14%)' }];
      entree = [{ opacity: 0, transform: 'translateY(18%)' }, { opacity: 1, transform: 'none' }];
    }
    var a = span.animate(sortie, { duration: duree, easing: 'ease-in', fill: 'forwards' });
    a.onfinish = function () {
      span.textContent = texte;
      if (apres) apres();
      span.animate(entree, { duration: duree * 1.8, easing: courbe });
      a.cancel();
    };
  };
})();
