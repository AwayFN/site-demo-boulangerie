/* Panneau de personnalisation : caché pendant les démonstrations (mode présentation).
   Chaque réglage modifie le commerce affiché, s'affiche tout de suite et s'enregistre sur l'appareil. */
(function () {
  'use strict';
  var u = BD.u;
  var P = BD.panneau = {};
  var app = null, el = null, corps = null, titreEl = null, etatEl = null, retourEl = null, selectEl = null;
  var page = '', nId = 0;

  /* ---------- Fabrication des éléments ---------- */
  function h(tag, attrs, enfants) {
    var x = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) {
      var v = attrs[k];
      if (v == null || v === false) return;
      if (k === 'class') x.className = v;
      else if (k === 'text') x.textContent = v;
      else if (k === 'html') x.innerHTML = v;
      else if (k.slice(0, 2) === 'on' && typeof v === 'function') x.addEventListener(k.slice(2), v);
      else if (v === true) x.setAttribute(k, '');
      else x.setAttribute(k, v);
    });
    (enfants || []).forEach(function (en) {
      if (en == null || en === false) return;
      x.appendChild(typeof en === 'string' ? document.createTextNode(en) : en);
    });
    return x;
  }
  function nid() { return 'pn-' + (++nId); }
  function svg(id) { return h('span', { class: 'pn-svg', 'aria-hidden': 'true', html: '<svg viewBox="0 0 24 24"><use href="#i-' + id + '"></use></svg>' }); }
  function C() { return app.commerce(); }
  function changer(fn, o) { app.modifier(fn, o); }
  function toast(m, d) { app.toast(m, d); }
  function aide(t) { return h('p', { class: 'pn-aide', text: t }); }
  function btn(texte, action, classe, desactive) {
    return h('button', { type: 'button', class: 'pn-btn' + (classe ? ' ' + classe : ''), text: texte, disabled: !!desactive, onclick: action });
  }
  function groupe(titre, enfants, ouvert) {
    return h('details', { class: 'pn-groupe', open: ouvert !== false }, [h('summary', { text: titre }), h('div', { class: 'pn-groupe-corps' }, enfants)]);
  }
  function chemin(p) { return { get: function () { return u.get(C(), p); }, set: function (v) { u.set(C(), p, v); } }; }

  function champ(label, controle, texteAide) {
    if (!controle.id) controle.id = nid();
    var enfants = [h('label', { for: controle.id, class: 'pn-label', text: label }), controle];
    if (texteAide) { var a = aide(texteAide); a.id = controle.id + '-aide'; controle.setAttribute('aria-describedby', a.id); enfants.push(a); }
    return h('div', { class: 'pn-champ' }, enfants);
  }
  function texte(label, get, set, o) {
    o = o || {};
    var x = o.multi ? h('textarea', { rows: o.lignes || 3, placeholder: o.exemple || '' })
      : h('input', { type: o.type || 'text', placeholder: o.exemple || '', inputmode: o.inputmode, autocomplete: 'off', spellcheck: o.type === 'url' || o.type === 'email' ? 'false' : null });
    x.value = get() == null ? '' : get();
    x.addEventListener('input', function () {
      var v = x.value;
      changer(function () { set(v); }, { texte: true });
      if (o.apres) o.apres(v);
    });
    return champ(label, x, o.aide);
  }
  function texteC(label, p, o) { var g = chemin(p); return texte(label, g.get, g.set, o); }
  function choix(label, get, set, options, o) {
    o = o || {};
    var x = h('select', {}, options.map(function (op) { return h('option', { value: op[0], text: op[1] }); }));
    x.value = String(get() == null ? '' : get());
    x.addEventListener('change', function () {
      var v = x.value;
      changer(function () { set(v); }, o);
      if (o.apres) o.apres(v);
    });
    return champ(label, x, o.aide);
  }
  function choixC(label, p, options, o) { var g = chemin(p); return choix(label, g.get, g.set, options, o); }
  function hex(s) {
    s = String(s || '').trim();
    if (/^#[0-9a-f]{3}$/i.test(s)) s = '#' + s[1] + s[1] + s[2] + s[2] + s[3] + s[3];
    return /^#[0-9a-f]{6}$/i.test(s) ? s.toLowerCase() : '#000000';
  }
  function couleur(label, get, set, o) {
    o = o || { style: true };
    var v0 = hex(get());
    var nuancier = h('input', { type: 'color', value: v0, 'aria-label': label + ' (nuancier)' });
    var code = h('input', { type: 'text', value: v0, maxlength: '7', spellcheck: 'false', autocomplete: 'off', class: 'pn-hex', id: nid() });
    nuancier.addEventListener('input', function () { code.value = nuancier.value; changer(function () { set(nuancier.value); }, o); });
    code.addEventListener('input', function () {
      if (!u.couleurValide(code.value)) return;
      var v = hex(code.value);
      nuancier.value = v;
      changer(function () { set(v); }, o);
    });
    return h('div', { class: 'pn-champ pn-couleur' }, [h('label', { for: code.id, class: 'pn-label', text: label }), h('div', { class: 'pn-ligne' }, [nuancier, code])]);
  }
  function couleurC(label, p) { var g = chemin(p); return couleur(label, g.get, g.set); }
  function curseur(label, get, set, min, max, pas, format, o) {
    var x = h('input', { type: 'range', min: String(min), max: String(max), step: String(pas), id: nid() });
    x.value = get();
    var sortie = h('output', { class: 'pn-valeur', for: x.id, text: format(parseFloat(get())) });
    x.addEventListener('input', function () {
      var v = parseFloat(x.value);
      sortie.textContent = format(v);
      changer(function () { set(v); }, o || {});
      if (o && o.apres) o.apres(v);
    });
    return h('div', { class: 'pn-champ' }, [h('label', { for: x.id, class: 'pn-label' }, [label + ' ', sortie]), x]);
  }
  function bascule(label, get, set, o) {
    o = o || {};
    var x = h('input', { type: 'checkbox', role: 'switch' });
    x.checked = !!get();
    x.addEventListener('change', function () {
      var v = x.checked;
      changer(function () { set(v); }, o);
      if (o.apres) o.apres(v);
    });
    return h('label', { class: 'pn-bascule' }, [x, h('span', { class: 'pn-interrupteur', 'aria-hidden': 'true' }),
      h('span', { class: 'pn-bascule-texte' }, [label, o.aide ? h('small', { text: o.aide }) : null])]);
  }
  function basculeC(label, p, o) { var g = chemin(p); return bascule(label, g.get, g.set, o); }
  function segment(label, get, set, options, o) {
    var boite = h('div', { class: 'pn-segment', role: 'radiogroup', 'aria-label': label });
    function dessiner() {
      boite.innerHTML = '';
      options.forEach(function (op) {
        var actif = String(get()) === op[0];
        boite.appendChild(h('button', { type: 'button', role: 'radio', 'aria-checked': String(actif), class: actif ? 'actif' : '', text: op[1],
          onclick: function () { changer(function () { set(op[0]); }, o || {}); dessiner(); } }));
      });
    }
    dessiner();
    return h('div', { class: 'pn-champ' }, [h('p', { class: 'pn-label', text: label }), boite]);
  }
  function boutonSupprimer(action, libelle) {
    libelle = libelle || 'Supprimer';
    var b = h('button', { type: 'button', class: 'pn-btn pn-btn-danger', text: libelle });
    var arme = false, t = null;
    b.addEventListener('click', function () {
      if (!arme) {
        arme = true; b.textContent = 'Sûr ? Cliquez encore'; b.classList.add('arme');
        t = setTimeout(function () { arme = false; b.textContent = libelle; b.classList.remove('arme'); }, 4000);
        return;
      }
      clearTimeout(t);
      action();
    });
    return b;
  }

  /* ---------- Photos ---------- */
  function image(label, get, set, o) {
    o = o || {};
    var boite = h('div', { class: 'pn-image' });
    function dessiner() {
      boite.innerHTML = '';
      var ref = get();
      var a = ref && ref.src;
      var vignette = a ? h('img', { src: u.source(ref.src), alt: '', style: BD.site.styleImg(ref.x == null ? 50 : ref.x, ref.y == null ? 50 : ref.y, ref.z || 1) }) : null;
      var fichier = h('input', { type: 'file', accept: 'image/*', hidden: true });
      var biblio = h('div', { class: 'pn-biblio', hidden: true }, BD.BIBLIOTHEQUE.map(function (b) {
        return h('button', { type: 'button', class: 'pn-biblio-item', title: b.nom, 'aria-label': b.nom, onclick: function () {
          var ancien = get();
          changer(function () { set({ src: b.src, x: 50, y: 50, z: 1, alt: (ancien && ancien.alt) || b.nom }); });
          dessiner();
        } }, [h('img', { src: b.src, alt: '', loading: 'lazy' })]);
      }));
      fichier.addEventListener('change', function () {
        var f = fichier.files && fichier.files[0];
        if (!f) return;
        toast('Préparation de la photo…');
        u.preparerImage(f, o.max || 1600).then(function (data) {
          var ancien = get();
          changer(function () { set({ src: data, x: 50, y: 50, z: 1, alt: (ancien && ancien.alt) || '' }); });
          dessiner();
          toast('Photo ajoutée.');
        }).catch(function () { toast('Cette photo n’a pas pu être lue. Essayez une photo JPEG ou PNG.', 4500); });
      });
      boite.appendChild(h('p', { class: 'pn-label', text: label }));
      boite.appendChild(h('div', { class: 'pn-image-apercu' + (a ? '' : ' vide') + (o.rond ? ' rond' : '') }, [vignette || h('span', { text: 'Aucune photo' })]));
      boite.appendChild(h('div', { class: 'pn-boutons' }, [
        btn(a ? 'Remplacer' : 'Choisir une photo', function () { fichier.click(); }, 'pn-btn-fort'),
        o.sansBiblio ? null : btn('Photos fournies', function () { biblio.hidden = !biblio.hidden; }),
        a ? btn('Retirer', function () { changer(function () { set(null); }); if (o.apresRetrait) o.apresRetrait(); else dessiner(); }, 'pn-btn-danger') : null
      ]));
      boite.appendChild(fichier);
      boite.appendChild(biblio);
      if (a) {
        var ajusteur = function (lab, k, min, max, pas, format) {
          return curseur(lab, function () { var r = get(); return r && r[k] != null ? r[k] : (k === 'z' ? 1 : 50); },
            function (v) { var r = get(); if (r) r[k] = v; }, min, max, pas, format,
            { image: o.cle, ref: get, apres: function () { var r = get(); if (r && vignette) vignette.setAttribute('style', BD.site.styleImg(r.x == null ? 50 : r.x, r.y == null ? 50 : r.y, r.z || 1)); } });
        };
        boite.appendChild(h('details', { class: 'pn-recadrage' }, [h('summary', { text: 'Recadrer, zoomer, décrire' }),
          ajusteur('Position gauche – droite', 'x', 0, 100, 1, function (v) { return Math.round(v) + ' %'; }),
          ajusteur('Position haut – bas', 'y', 0, 100, 1, function (v) { return Math.round(v) + ' %'; }),
          ajusteur('Zoom', 'z', 1, 2.5, 0.05, function (v) { return '×' + v.toFixed(2).replace('.', ','); }),
          texte('Description (lue aux personnes malvoyantes)', function () { var r = get(); return r ? r.alt : ''; }, function (v) { var r = get(); if (r) r.alt = v; })
        ]));
      }
    }
    dessiner();
    return boite;
  }

  /* ---------- Listes (produits, catégories, avis…) ---------- */
  function liste(o) {
    var boite = h('div', { class: 'pn-liste' }), ouverts = {};
    function dessiner() {
      boite.innerHTML = '';
      var tab = o.items(), vis = o.filtre ? tab.filter(o.filtre) : tab.slice();
      if (!vis.length) boite.appendChild(h('p', { class: 'pn-vide', text: o.vide || 'Rien pour l’instant.' }));
      vis.forEach(function (it, idx) {
        var masque = o.estMasque ? o.estMasque(it) : it.visible === false;
        var titreIt = h('span', { class: 'pn-element-titre', text: o.resume(it) || 'Sans nom' });
        var det = h('details', { class: 'pn-element' + (masque ? ' masque' : ''), open: !!ouverts[it.id] }, [
          h('summary', {}, [titreIt, masque ? h('span', { class: 'pn-pastille', text: o.texteMasque || 'masqué' }) : null])
        ]);
        var corpsIt = h('div', { class: 'pn-element-corps' });
        det.appendChild(corpsIt);
        function remplir() {
          if (det.dataset.rempli) return;
          det.dataset.rempli = '1';
          o.champs(it, function () { titreIt.textContent = o.resume(it) || 'Sans nom'; }).forEach(function (x) { if (x) corpsIt.appendChild(x); });
          corpsIt.appendChild(outils(it, idx, vis, tab));
        }
        det.addEventListener('toggle', function () { ouverts[it.id] = det.open; if (det.open) remplir(); });
        if (det.open) remplir();
        boite.appendChild(det);
      });
      boite.appendChild(btn(o.ajouter || '+ Ajouter', function () {
        var n = o.nouveau();
        changer(function () { o.items().push(n); });
        ouverts[n.id] = true;
        dessiner();
        var dernier = boite.querySelectorAll('.pn-element');
        dernier = dernier[dernier.length - 1];
        if (dernier) { var champ1 = dernier.querySelector('input, textarea'); if (champ1) champ1.focus(); }
      }, 'pn-btn-ajout'));
    }
    function outils(it, idx, vis, tab) {
      function deplacer(sens) {
        var autre = vis[idx + sens];
        if (!autre) return;
        changer(function () { var a = tab.indexOf(it), b = tab.indexOf(autre); tab[a] = autre; tab[b] = it; });
        dessiner();
      }
      var b = [btn('↑ Monter', function () { deplacer(-1); }, '', idx === 0), btn('↓ Descendre', function () { deplacer(1); }, '', idx === vis.length - 1)];
      if (o.dupliquer !== false) b.push(btn('Dupliquer', function () {
        var copie = u.clone(it);
        copie.id = u.id('x');
        if (copie.nom) copie.nom += ' (copie)';
        changer(function () { tab.splice(tab.indexOf(it) + 1, 0, copie); });
        ouverts[copie.id] = true;
        dessiner();
      }));
      if (o.masquable !== false) b.push(btn(it.visible === false ? 'Afficher' : 'Masquer', function () {
        changer(function () { it.visible = it.visible === false; });
        dessiner();
      }));
      b.push(boutonSupprimer(function () {
        changer(function () { tab.splice(tab.indexOf(it), 1); if (o.apresSuppression) o.apresSuppression(it); });
        dessiner();
      }));
      return h('div', { class: 'pn-outils' }, b);
    }
    boite.redessiner = dessiner;
    dessiner();
    return boite;
  }
  function prop(it, k) { return { get: function () { return it[k]; }, set: function (v) { it[k] = v; } }; }
  function texteIt(label, it, k, maj, o) {
    var g = prop(it, k);
    o = o || {};
    var apres = o.apres;
    o.apres = function (v) { if (maj) maj(); if (apres) apres(v); };
    return texte(label, g.get, g.set, o);
  }

  /* ---------- Pages ---------- */
  function appliquerTheme(id) {
    var th = BD.theme(id);
    changer(function (c) {
      c.style.theme = th.id;
      c.style.mode = th.mode;
      c.style.couleurs = u.clone(th.couleurs);
      c.style.policeTitres = th.titres;
      c.style.policeTextes = th.textes;
    }, { style: true });
  }
  function inverserMode(sombre) {
    var co = C().style.couleurs;
    if (sombre === u.estSombre(co.fond)) return;
    var f = co.fond;
    co.fond = co.texte; co.texte = f;
    co.surface = u.melange(co.fond, co.texte, sombre ? 0.08 : 0.06);
    C().style.mode = sombre ? 'sombre' : 'clair';
  }

  function pIdentite() {
    var zoneType = h('div');
    function proposer(v) {
      var t = BD.type(v);
      zoneType.innerHTML = '';
      zoneType.appendChild(h('div', { class: 'pn-encart' }, [
        h('p', { text: 'Adapter le site à « ' + t.nom + ' » ?' }),
        h('div', { class: 'pn-boutons' }, [
          btn('Couleurs et animations conseillées', function () {
            appliquerTheme(t.theme);
            changer(function (c) { c.animations.pack = t.pack; }, { rejouer: true });
            toast('Thème « ' + BD.theme(t.theme).nom + ' » et animations « ' + BD.PACKS.filter(function (p) { return p.id === t.pack; })[0].nom + ' » appliqués.');
          }),
          C().produits.length ? null : btn('Catégories conseillées', function () {
            changer(function (c) { c.categories = t.cats.map(function (n) { return { id: u.id('cat'), nom: n, description: '', photo: null, visible: true }; }); });
            toast('Catégories : ' + t.cats.join(', ') + '.');
          })
        ])
      ]));
    }
    return [
      groupe('Le commerce', [
        choixC('Type de commerce', 'identite.type', BD.TYPES.map(function (t) { return [t.id, t.nom]; }), { apres: proposer }),
        zoneType,
        texteC('Nom du commerce', 'identite.nom', { exemple: 'Maison Brindille', apres: function () { P.majListe(); } }),
        texteC('Slogan', 'identite.slogan', { exemple: 'Boulangerie · Pâtisserie depuis 2014' }),
        texteC('Phrase d’accroche', 'identite.accroche', { multi: true, aide: 'Affichée sous le grand titre de l’accueil.' }),
        texteC('Spécialité', 'identite.specialite', { exemple: 'Baguette de tradition', aide: 'Écrite sur le macaron de l’accueil quand le texte du macaron (page Textes) est vide.' }),
        texteC('Ville', 'identite.ville', { exemple: 'Tours' })
      ]),
      groupe('Logo et onglet', [
        image('Logo', function () { return C().identite.logo; }, function (v) { C().identite.logo = v; }, { cle: 'identite.logo', max: 600, sansBiblio: true, rond: true }),
        aide('Sans logo, le nom s’affiche en belle typographie.'),
        texteC('Titre de l’onglet du navigateur', 'identite.titreOnglet', { exemple: 'Automatique : nom — type à ville' })
      ])
    ];
  }

  var boiteContraste = null;
  function majContraste() {
    if (!boiteContraste || !document.body.contains(boiteContraste)) return;
    var co = C().style.couleurs, pal = BD.site.palette(C());
    var l = [['Texte sur le fond', co.texte, co.fond, 4.5], ['Texte sur la surface', co.texte, co.surface, 4.5],
      ['Accent sur le fond (pastilles, icônes)', co.accent, co.fond, 3], ['Texte sur l’accent (calculé : ' + (pal.surAccent === '#ffffff' ? 'blanc' : 'foncé') + ')', pal.surAccent, co.accent, 4.5]];
    boiteContraste.innerHTML = '';
    l.forEach(function (x) {
      var r = u.contraste(x[1], x[2]), ok = r >= x[3];
      boiteContraste.appendChild(h('p', { class: ok ? 'ok' : 'alerte', text: (ok ? '✓ ' : '⚠ ') + x[0] + ' : ' + r.toFixed(1).replace('.', ',') + ' pour 1' + (ok ? '' : ' (faible : choisissez une couleur plus contrastée)') }));
    });
  }
  function pStyle() {
    var themes = h('div', { class: 'pn-themes' }, BD.THEMES.map(function (th) {
      var co = th.couleurs;
      return h('button', { type: 'button', class: 'pn-theme' + (C().style.theme === th.id ? ' actif' : ''), onclick: function () { appliquerTheme(th.id); afficher('style'); } }, [
        h('span', { class: 'pn-theme-pastilles', html: [co.fond, co.surface, co.texte, co.accent].map(function (x) { return '<i style="background:' + x + '"></i>'; }).join('') }),
        h('span', { text: th.nom })
      ]);
    }));
    boiteContraste = h('div', { class: 'pn-contraste', 'aria-live': 'polite' });
    setTimeout(majContraste, 0);
    var titres = BD.POLICES.filter(function (p) { return p.titre; }).map(function (p) { return [p.id, p.nom]; });
    var textes = BD.POLICES.filter(function (p) { return p.texte; }).map(function (p) { return [p.id, p.nom]; });
    var g = chemin('style.arrondiBoutons');
    return [
      groupe('Palettes prêtes à l’emploi', [themes, aide('Un clic change les quatre couleurs et les polices. Vous pouvez ensuite tout retoucher.')]),
      groupe('Couleurs', [
        bascule('Mode sombre', function () { return u.estSombre(C().style.couleurs.fond); }, inverserMode, { style: true, apres: function () { afficher('style'); } }),
        couleurC('Fond', 'style.couleurs.fond'),
        couleurC('Surface (bandes, encadrés, cartes)', 'style.couleurs.surface'),
        couleurC('Texte', 'style.couleurs.texte'),
        couleurC('Accent (bouton Appeler, pastilles, badges, jour actuel)', 'style.couleurs.accent'),
        aide('Le texte posé sur l’accent (noir ou blanc) et les bordures sont calculés tout seuls. Le site n’utilise aucune autre couleur : gardez l’accent pour ce qui doit attirer l’œil.'),
        boiteContraste
      ]),
      groupe('Polices', [
        choixC('Police des titres', 'style.policeTitres', titres, { style: true }),
        choixC('Police des textes', 'style.policeTextes', textes, { style: true }),
        curseur('Taille des gros titres', function () { return C().style.tailleTitres; }, function (v) { C().style.tailleTitres = v; }, 80, 130, 5, function (v) { return Math.round(v) + ' %'; }, { style: true }),
        aide('Avec Internet, les polices viennent de Bunny Fonts (sans pistage). Sans Internet, une police proche s’affiche.')
      ]),
      groupe('Formes et photos', [
        choix('Arrondi des boutons', g.get, function (v) { C().style.arrondiBoutons = parseInt(v, 10); }, [['0', 'Carrés'], ['8', 'Légèrement arrondis'], ['16', 'Arrondis'], ['999', 'En pilule']], { style: true }),
        curseur('Arrondi des cartes et photos', function () { return C().style.arrondiCartes; }, function (v) { C().style.arrondiCartes = v; }, 0, 40, 1, function (v) { return Math.round(v) + ' px'; }, { style: true }),
        choixC('Forme des photos', 'style.formePhotos', [['arche', 'En arche (signature)'], ['arrondi', 'Arrondies'], ['droit', 'Droites']], { style: true }),
        choixC('Filtre des photos', 'style.filtrePhotos', [['aucun', 'Aucun'], ['chaud', 'Chaleureux'], ['doux', 'Doux'], ['contraste', 'Contrasté'], ['noir-blanc', 'Noir et blanc']], { style: true }),
        choixC('Présentation des produits', 'style.presentationProduits', [['auto', 'Automatique (selon les photos)'], ['liste', 'Liste façon ardoise'], ['grille', 'Grille avec photos']])
      ])
    ];
  }

  function pAnimations() {
    var packs = h('div', { class: 'pn-packs', role: 'radiogroup', 'aria-label': 'Pack d’animation' }, BD.PACKS.map(function (p) {
      var actif = C().animations.pack === p.id;
      return h('button', { type: 'button', role: 'radio', 'aria-checked': String(actif), class: 'pn-pack' + (actif ? ' actif' : ''),
        onclick: function () { changer(function (c) { c.animations.pack = p.id; }, { rejouer: true }); afficher('animations'); } },
        [h('strong', { text: p.nom }), h('span', { text: p.desc })]);
    }));
    var ch = function (p) { return chemin('animations.' + p); };
    return [
      groupe('Pack d’animation', [packs, aide('Le site est rejoué depuis le haut pour montrer le pack choisi.')]),
      groupe('Réglages', [
        segment('Intensité', ch('intensite').get, ch('intensite').set, [['faible', 'Faible'], ['normale', 'Normale'], ['forte', 'Forte']], { rejouer: true }),
        curseur('Vitesse', ch('vitesse').get, ch('vitesse').set, 0.5, 1.5, 0.1, function (v) { return v < 0.85 ? 'lente' : v > 1.15 ? 'rapide' : 'normale'; }, { style: true }),
        basculeC('Accueil (produit et grandes lettres)', 'animations.hero', { rejouer: true }),
        basculeC('Apparition des titres', 'animations.titres', { rejouer: true }),
        basculeC('Produits et cartes', 'animations.produits', { rejouer: true }),
        basculeC('Galerie et photos', 'animations.galerie', { rejouer: true }),
        basculeC('Effets des boutons', 'animations.boutons')
      ]),
      groupe('Décor', [
        basculeC('Pastille « Ouvert / Fermé » en haut', 'options.etiquette', { aide: 'Affichée si les horaires sont remplis.' }),
        basculeC('Macaron sur l’accueil', 'options.macaron', { aide: 'Un rond de la couleur d’accent avec le texte du macaron. Il ne tourne pas.' })
      ]),
      btn('Rejouer les animations', function () { BD.anim.rejouer(); }, 'pn-btn-fort pn-large'),
      aide('Rien ne bouge en boucle : les animations se jouent une fois, au défilement ou quand on touche. Les visiteurs qui ont demandé à leur téléphone de réduire les animations voient une version calme, sans rien perdre.')
    ];
  }

  function galerie() {
    var boite = h('div', { class: 'pn-galerie' });
    function dessiner() {
      boite.innerHTML = '';
      var tab = C().photos.galerie;
      tab.forEach(function (ref, i) {
        var bloc = image('Photo ' + (i + 1), function () { return C().photos.galerie[i]; }, function (v) {
          if (v) C().photos.galerie[i] = v; else C().photos.galerie.splice(i, 1);
        }, { cle: 'galerie:' + i, apresRetrait: dessiner });
        var outils = h('div', { class: 'pn-outils' }, [
          btn('↑ Monter', function () { changer(function (c) { var g = c.photos.galerie, x = g[i]; g[i] = g[i - 1]; g[i - 1] = x; }); dessiner(); }, '', i === 0),
          btn('↓ Descendre', function () { changer(function (c) { var g = c.photos.galerie, x = g[i]; g[i] = g[i + 1]; g[i + 1] = x; }); dessiner(); }, '', i === tab.length - 1)
        ]);
        boite.appendChild(h('div', { class: 'pn-element-photo' }, [bloc, outils]));
      });
      if (!tab.length) boite.appendChild(h('p', { class: 'pn-vide', text: 'Aucune photo : la galerie n’apparaît pas sur le site.' }));
      var multi = h('input', { type: 'file', accept: 'image/*', multiple: true, hidden: true });
      multi.addEventListener('change', function () {
        var fs = Array.prototype.slice.call(multi.files || []);
        if (!fs.length) return;
        toast('Préparation de ' + fs.length + ' photo' + (fs.length > 1 ? 's' : '') + '…');
        Promise.all(fs.map(function (f) { return u.preparerImage(f).catch(function () { return null; }); })).then(function (res) {
          var ok = res.filter(Boolean);
          changer(function (c) { ok.forEach(function (d) { c.photos.galerie.push({ src: d, x: 50, y: 50, z: 1, alt: '' }); }); });
          dessiner();
          toast(ok.length + ' photo' + (ok.length > 1 ? 's' : '') + ' ajoutée' + (ok.length > 1 ? 's' : '') + '.');
        });
      });
      var biblio = h('div', { class: 'pn-biblio', hidden: true }, BD.BIBLIOTHEQUE.map(function (b) {
        return h('button', { type: 'button', class: 'pn-biblio-item', title: b.nom, 'aria-label': 'Ajouter : ' + b.nom, onclick: function () {
          changer(function (c) { c.photos.galerie.push({ src: b.src, x: 50, y: 50, z: 1, alt: b.nom }); });
          dessiner();
        } }, [h('img', { src: b.src, alt: '', loading: 'lazy' })]);
      }));
      boite.appendChild(h('div', { class: 'pn-boutons' }, [btn('+ Ajouter des photos', function () { multi.click(); }, 'pn-btn-fort'), btn('+ Photos fournies', function () { biblio.hidden = !biblio.hidden; })]));
      boite.appendChild(multi);
      boite.appendChild(biblio);
    }
    dessiner();
    return boite;
  }
  function video() {
    var boite = h('div', { class: 'pn-image' });
    function dessiner() {
      boite.innerHTML = '';
      var v = C().photos.video;
      var fichier = h('input', { type: 'file', accept: 'video/mp4,video/webm,video/quicktime,video/*', hidden: true });
      fichier.addEventListener('change', function () {
        var f = fichier.files && fichier.files[0];
        if (!f) return;
        if (f.size > 25 * 1024 * 1024) { toast('Vidéo trop lourde (' + u.tailleTexte(f.size) + '). Maximum 25 Mo : raccourcissez-la ou mettez un lien.', 6000); return; }
        toast('Ajout de la vidéo…');
        u.lireFichier(f).then(function (data) { changer(function (c) { c.photos.video.src = data; }); dessiner(); toast('Vidéo ajoutée.'); });
      });
      boite.appendChild(h('p', { class: 'pn-label', text: 'Vidéo de présentation' }));
      boite.appendChild(v.src ? h('video', { src: u.source(v.src), muted: true, playsinline: true, controls: true, preload: 'metadata', class: 'pn-video' })
        : aide('Aucune vidéo. Une courte vidéo sans son (10 à 30 secondes) rend très bien.'));
      boite.appendChild(h('div', { class: 'pn-boutons' }, [
        btn(v.src ? 'Remplacer' : 'Choisir une vidéo', function () { fichier.click(); }, 'pn-btn-fort'),
        v.src ? btn('Retirer', function () { changer(function (c) { c.photos.video.src = ''; }); dessiner(); }, 'pn-btn-danger') : null
      ]));
      boite.appendChild(fichier);
      boite.appendChild(texte('Ou adresse d’une vidéo en ligne (.mp4)', function () { return /^(data|blob):/.test(v.src) ? '' : v.src; }, function (x) { C().photos.video.src = x.trim(); }, { type: 'url', exemple: 'https://…/video.mp4' }));
      boite.appendChild(basculeC('Mettre la vidéo en fond de l’accueil', 'photos.video.fondAccueil', { aide: 'Sinon, elle s’affiche dans « Notre histoire ». La grande photo sert d’image d’attente.' }));
    }
    dessiner();
    return boite;
  }
  function pPhotos() {
    var img = function (label, k) { return image(label, function () { return C().photos[k]; }, function (v) { C().photos[k] = v; }, { cle: 'photos.' + k }); };
    return [
      groupe('Photos principales', [
        img('Grande photo d’accueil', 'accueil'),
        img('Devanture', 'devanture'),
        img('Intérieur, fournil', 'interieur'),
        img('Équipe ou patron', 'equipe'),
        aide('Devanture, intérieur et équipe s’affichent dans « Notre histoire » (ou dans la galerie si l’histoire est vide). Les photos sont réduites automatiquement pour rester rapides.')
      ]),
      groupe('Galerie', [galerie()]),
      groupe('Vidéo', [video()])
    ];
  }

  function pTextes() {
    var t = function (label, k, o) { return texteC(label, 'textes.' + k, o); };
    var etoile = 'Astuce : un mot entre *étoiles* s’écrit dans la couleur d’accent (à garder rare). Laisser vide = rien ne s’affiche.';
    var recit = liste({
      items: function () { return C().recit; },
      nouveau: function () { return { id: u.id('r'), photo: null, mot: 'Nouveau.', phrase: '' }; },
      resume: function (it) { return u.brut(it.mot) || u.brut(it.phrase); },
      masquable: false, dupliquer: false, ajouter: '+ Ajouter une étape',
      vide: 'Aucune étape : cette partie n’apparaît pas.',
      champs: function (it, maj) {
        return [
          texteIt('Grand mot', it, 'mot', maj, { exemple: 'La passion' }),
          texteIt('Phrase', it, 'phrase', maj, { exemple: 'Notre équipe façonne tous nos produits dans notre fournil.' }),
          image('Photo plein écran', function () { return it.photo; }, function (v) { it.photo = v; }, { cle: 'recit:' + it.id })
        ];
      }
    });
    var chiffres = liste({
      items: function () { return C().chiffres; },
      nouveau: function () { return { id: u.id('ch'), valeur: '', texte: '' }; },
      resume: function (it) { return [it.valeur, it.texte].filter(Boolean).join(' — '); },
      masquable: false, dupliquer: false, ajouter: '+ Ajouter un chiffre',
      vide: 'Aucun chiffre.',
      champs: function (it, maj) {
        return [texteIt('Chiffre', it, 'valeur', maj, { exemple: '12 ans', aide: 'Uniquement de vrais chiffres.' }), texteIt('Ce qu’il veut dire', it, 'texte', maj, { exemple: 'de passion et d’expérience' })];
      }
    });
    return [
      aide(etoile),
      groupe('Accueil', [t('Grand titre', 'heroTitre', { multi: true, lignes: 2, aide: 'Vide = le nom du commerce.' }), t('Sous-titre', 'heroSousTitre', { multi: true, aide: 'Vide = la phrase d’accroche.' })]),
      groupe('Boutons', [t('Voir les produits', 'boutonProduits'), t('Appeler', 'boutonAppeler'), t('Itinéraire', 'boutonItineraire'), t('Commander', 'boutonCommander'), t('Réserver', 'boutonReserver')], false),
      groupe('Bandeau (une ligne fixe sous l’accueil)', [t('Texte du bandeau', 'bandeau', { multi: true, aide: 'Séparez les morceaux avec ✦ ou un retour à la ligne. Vide = pas de bandeau. Évitez de répéter la phrase d’accroche.' })], false),
      groupe('Spécialités (la vitrine)', [t('Titre', 'specialitesTitre'), t('Petit texte', 'specialitesIntro', { multi: true }), aide('Les produits affichés ici se choisissent dans Produits : « Mettre en avant sur l’accueil ».')], false),
      groupe('Le geste (récit au défilement)', [recit], false),
      groupe('Le produit vedette (la croûte s’ouvre au défilement)', [
        t('Titre', 'vedetteTitre', { exemple: 'La baguette de tradition.', aide: 'Vide = cette partie ne s’affiche pas.' }),
        t('Phrase, quand la croûte est fermée', 'vedettePhrase', { multi: true, exemple: 'Celle qu’on entame avant même d’être rentré.' }),
        t('Texte, quand la mie apparaît', 'vedetteTexte', { multi: true }),
        t('Points forts', 'vedettePoints', { multi: true, aide: 'Séparez-les avec ✦ ou un retour à la ligne. N’écrivez que ce qui est vrai pour ce commerce.' }),
        image('Photo 1 : la croûte (elle se coupe au milieu)', function () { return C().photos.vedetteCroute; }, function (v) { C().photos.vedetteCroute = v; }, { cle: 'photos.vedetteCroute' }),
        image('Photo 2 : la mie (découverte derrière)', function () { return C().photos.vedetteMie; }, function (v) { C().photos.vedetteMie = v; }, { cle: 'photos.vedetteMie' })
      ], false),
      groupe('Catégories et carte', [t('Titre des catégories', 'categoriesTitre'), t('Titre de la carte', 'produitsTitre'), t('Petit texte de la carte', 'produitsIntro', { multi: true })], false),
      groupe('Notre histoire', [t('Titre', 'histoireTitre'), t('Texte', 'histoireTexte', { multi: true, lignes: 6, aide: 'Laissez une ligne vide entre deux paragraphes.' }), t('Signature', 'histoireSignature', { exemple: 'Julien et Clara' }), h('p', { class: 'pn-label', text: 'Chiffres clés' }), chiffres, t('Titre de la vidéo', 'videoTitre')], false),
      groupe('Autres titres', [t('Galerie', 'galerieTitre'), t('Services', 'servicesTitre'), t('Petit texte des services', 'servicesIntro', { multi: true }), t('Avis', 'avisTitre'), t('Infos pratiques', 'infosTitre')], false),
      groupe('Contact et bas de page', [t('Titre du contact', 'contactTitre'), t('Texte du contact', 'contactTexte', { multi: true }), t('Texte du bas de page', 'piedTexte', { multi: true }), t('Mentions légales', 'mentionsLegales', { multi: true, lignes: 4 }), basculeC('Afficher « Site de démonstration : commerce fictif »', 'options.mentionDemo')], false)
    ];
  }

  function pAnnonces() {
    return [
      aide('Un ruban en haut du site, par exemple « Nouveau : notre brioche maison ». Avec des dates, il s’affiche et disparaît tout seul. S’il y en a plusieurs, elles défilent.'),
      liste({
        items: function () { return C().annonces; },
        nouveau: function () { return { id: u.id('ann'), texte: 'Nouveau : ', actif: true, du: '', au: '' }; },
        resume: function (it) { return u.brut(it.texte); },
        estMasque: function (it) { return it.actif === false; }, texteMasque: 'éteinte',
        masquable: false, ajouter: '+ Ajouter une annonce', vide: 'Aucune annonce.',
        champs: function (it, maj) {
          return [
            texteIt('Texte', it, 'texte', maj),
            bascule('Annonce allumée', function () { return it.actif !== false; }, function (v) { it.actif = v; }),
            texte('Du (facultatif)', function () { return it.du; }, function (v) { it.du = v; }, { type: 'date' }),
            texte('Au (facultatif)', function () { return it.au; }, function (v) { it.au = v; }, { type: 'date' })
          ];
        }
      })
    ];
  }

  function pCategories() {
    return [
      aide('L’ordre ici est l’ordre des onglets de la carte. Une catégorie sans produit n’apparaît pas sur le site.'),
      liste({
        items: function () { return C().categories; },
        nouveau: function () { return { id: u.id('cat'), nom: '', description: '', photo: null, visible: true }; },
        resume: function (it) {
          var n = C().produits.filter(function (p) { return p.categorie === it.id; }).length;
          return (it.nom || 'Sans nom') + ' · ' + n + ' produit' + (n > 1 ? 's' : '');
        },
        ajouter: '+ Ajouter une catégorie', vide: 'Aucune catégorie : les produits s’affichent en une seule liste.',
        apresSuppression: function (it) { C().produits.forEach(function (p) { if (p.categorie === it.id) p.categorie = ''; }); },
        champs: function (it, maj) {
          return [
            texteIt('Nom', it, 'nom', maj, { exemple: 'Viennoiseries' }),
            texteIt('Description', it, 'description', maj, { multi: true, lignes: 2 }),
            image('Photo de la catégorie', function () { return it.photo; }, function (v) { it.photo = v; }, { cle: 'categories:' + it.id })
          ];
        }
      })
    ];
  }

  function pProduits() {
    var filtre = '__tous', recherche = '';
    var cats = function () { return [['__tous', 'Toutes les catégories']].concat(C().categories.map(function (k) { return [k.id, k.nom || 'Sans nom']; })).concat([['', 'Sans catégorie']]); };
    var boite = liste({
      items: function () { return C().produits; },
      filtre: function (p) {
        var okCat = filtre === '__tous' || (filtre === '' ? !C().categories.some(function (k) { return k.id === p.categorie; }) : p.categorie === filtre);
        return okCat && (!recherche || u.brut(p.nom).toLowerCase().indexOf(recherche) >= 0);
      },
      nouveau: function () {
        var cat = filtre !== '__tous' ? filtre : (C().categories[0] ? C().categories[0].id : '');
        return { id: u.id('p'), categorie: cat, nom: '', description: '', photo: null, prix: '', ancienPrix: '', format: '', ingredients: '', allergenes: '',
          badges: { nouveau: false, specialite: false, maison: false, populaire: false, promo: false, rupture: false }, vitrine: false, couleur: '', visible: true };
      },
      resume: function (p) { var pr = u.prix(p.prix); return (p.nom || 'Sans nom') + (pr ? ' · ' + pr : '') + (p.vitrine ? ' · ★ accueil' : ''); },
      ajouter: '+ Ajouter un produit', vide: 'Aucun produit ici.',
      champs: function (p, maj) {
        var badges = h('div', { class: 'pn-badges' }, BD.BADGES.map(function (b) {
          return bascule(b.nom, function () { return p.badges[b.id]; }, function (v) { p.badges[b.id] = v; });
        }));
        return [
          texteIt('Nom', p, 'nom', maj, { exemple: 'Croissant aux amandes' }),
          choix('Catégorie', function () { return p.categorie || ''; }, function (v) { p.categorie = v; }, [['', 'Sans catégorie']].concat(C().categories.map(function (k) { return [k.id, k.nom || 'Sans nom']; }))),
          texteIt('Description', p, 'description', maj, { multi: true, lignes: 2 }),
          image('Photo', function () { return p.photo; }, function (v) { p.photo = v; }, { cle: 'produits:' + p.id }),
          h('div', { class: 'pn-deux' }, [
            texteIt('Prix', p, 'prix', maj, { inputmode: 'decimal', exemple: '1,30', aide: 'Vide = pas de prix affiché.' }),
            texteIt('Ancien prix (promo)', p, 'ancienPrix', maj, { inputmode: 'decimal', exemple: '1,50' })
          ]),
          texteIt('Poids, taille ou nombre de parts', p, 'format', maj, { exemple: '250 g · 6 parts' }),
          texteIt('Ingrédients', p, 'ingredients', maj, { multi: true, lignes: 2 }),
          texteIt('Allergènes', p, 'allergenes', maj, { exemple: 'Gluten, lait, œufs' }),
          h('p', { class: 'pn-label', text: 'Badges' }), badges,
          bascule('Mettre en avant sur l’accueil (la vitrine)', function () { return p.vitrine; }, function (v) { p.vitrine = v; }, { apres: maj })
        ];
      }
    });
    var selCat = h('select', { 'aria-label': 'Filtrer par catégorie' }, cats().map(function (o) { return h('option', { value: o[0], text: o[1] }); }));
    selCat.addEventListener('change', function () { filtre = selCat.value; boite.redessiner(); });
    var cherche = h('input', { type: 'search', placeholder: 'Chercher un produit', 'aria-label': 'Chercher un produit' });
    cherche.addEventListener('input', function () { recherche = cherche.value.trim().toLowerCase(); boite.redessiner(); });
    return [h('div', { class: 'pn-filtres' }, [selCat, cherche]), boite,
      aide('Prix, photo, badges : tout est facultatif. Un produit sans photo s’affiche proprement, sans image cassée.')];
  }

  function pServices() {
    var zone = h('div');
    var l = liste({
      items: function () { return C().services; },
      nouveau: function () { return { id: u.id('s'), nom: '', texte: '', visible: true }; },
      resume: function (it) { return it.nom; },
      ajouter: '+ Ajouter un service', vide: 'Aucun service : cette section n’apparaît pas.',
      champs: function (it, maj) { return [texteIt('Nom', it, 'nom', maj), texteIt('Description', it, 'texte', maj, { multi: true, lignes: 2 })]; }
    });
    function idees() {
      zone.innerHTML = '';
      var deja = C().services.map(function (s) { return s.nom.toLowerCase(); });
      var reste = BD.SERVICES_IDEES.filter(function (s) { return deja.indexOf(s.nom.toLowerCase()) < 0; });
      if (!reste.length) return;
      zone.appendChild(h('p', { class: 'pn-label', text: 'Ajouter en un clic' }));
      zone.appendChild(h('div', { class: 'pn-puces' }, reste.map(function (s) {
        return btn('+ ' + s.nom, function () {
          changer(function (c) { c.services.push({ id: u.id('s'), nom: s.nom, texte: s.texte, visible: true }); });
          l.redessiner(); idees();
        }, 'pn-puce');
      })));
    }
    idees();
    return [zone, l, aide('Le bouton sous les services mène au lien « Commander » (Réseaux et liens) ou, à défaut, au téléphone.')];
  }

  function pAvis() {
    return [
      basculeC('Afficher la section Avis', 'avis.visible'),
      groupe('Note Google', [
        h('div', { class: 'pn-deux' }, [texteC('Note sur 5', 'avis.note', { inputmode: 'decimal', exemple: '4,8' }), texteC('Nombre d’avis', 'avis.nombre', { inputmode: 'numeric', exemple: '214' })]),
        texteC('Lien vers les avis', 'avis.lien', { type: 'url', exemple: 'https://g.page/…' }),
        aide('Uniquement les vrais chiffres du commerce.')
      ]),
      groupe('Avis de clients', [liste({
        items: function () { return C().avis.liste; },
        nouveau: function () { return { id: u.id('avis'), nom: '', texte: '', etoiles: 5, visible: true }; },
        resume: function (it) { return (it.nom || 'Client') + ' · ' + it.etoiles + '★'; },
        ajouter: '+ Ajouter un avis', vide: 'Aucun avis.',
        champs: function (it, maj) {
          return [
            texteIt('Nom du client', it, 'nom', maj, { exemple: 'Camille R.' }),
            texteIt('Avis', it, 'texte', maj, { multi: true }),
            choix('Étoiles', function () { return String(it.etoiles || 5); }, function (v) { it.etoiles = parseInt(v, 10); maj(); }, [['5', '5 étoiles'], ['4', '4 étoiles'], ['3', '3 étoiles'], ['2', '2 étoiles'], ['1', '1 étoile']])
          ];
        }
      })])
    ];
  }

  function horaires() {
    var boite = h('div', { class: 'pn-horaires' });
    function dessiner() {
      boite.innerHTML = '';
      u.JOURS.forEach(function (j) {
        var d = C().infos.horaires[j.id];
        var sel = h('select', { 'aria-label': j.nom }, [['', '—'], ['ouvert', 'Ouvert'], ['ferme', 'Fermé']].map(function (o) { return h('option', { value: o[0], text: o[1] }); }));
        sel.value = d.etat || '';
        sel.addEventListener('change', function () {
          changer(function () { d.etat = sel.value; if (sel.value === 'ouvert' && !d.plages[0][0]) d.plages[0] = ['08:00', '19:00']; });
          dessiner();
        });
        var ligne = h('div', { class: 'pn-jour' }, [h('span', { class: 'pn-jour-nom', text: j.nom }), sel]);
        if (d.etat === 'ouvert') {
          [0, 1].forEach(function (k) {
            var p = d.plages[k];
            var de = h('input', { type: 'time', value: p[0] || '', step: '300', 'aria-label': j.nom + (k ? ' après-midi' : '') + ' : ouverture' });
            var a = h('input', { type: 'time', value: p[1] || '', step: '300', 'aria-label': j.nom + (k ? ' après-midi' : '') + ' : fermeture' });
            de.addEventListener('input', function () { changer(function () { p[0] = de.value; }); });
            a.addEventListener('input', function () { changer(function () { p[1] = a.value; }); });
            ligne.appendChild(h('div', { class: 'pn-plage' }, [h('span', { class: 'pn-plage-nom', text: k ? 'puis' : 'de' }), de, h('span', { text: 'à' }), a]));
          });
        }
        boite.appendChild(ligne);
      });
      boite.appendChild(aide('La 2e plage sert à la pause de midi ; laissez-la vide si c’est ouvert en continu.'));
      boite.appendChild(btn('Copier le mardi sur tous les jours ouverts', function () {
        changer(function (c) {
          var m = c.infos.horaires.mar;
          u.JOURS.forEach(function (j) { var x = c.infos.horaires[j.id]; if (j.id !== 'mar' && x.etat === 'ouvert') x.plages = u.clone(m.plages); });
        });
        dessiner();
      }));
    }
    dessiner();
    return boite;
  }
  function pInfos() {
    return [
      groupe('Adresse et contact', [
        texteC('Adresse', 'infos.adresse', { exemple: '12 rue des Fourniers, 37000 Tours' }),
        texteC('Lien Google Maps (facultatif)', 'infos.lienMaps', { type: 'url', aide: 'Sinon, l’itinéraire est calculé à partir de l’adresse.' }),
        texteC('Téléphone', 'infos.telephone', { type: 'tel', exemple: '02 47 00 00 00', aide: 'Fait apparaître les boutons « Appeler ».' }),
        texteC('E-mail', 'infos.email', { type: 'email' })
      ]),
      groupe('Horaires', [horaires()]),
      groupe('Fermetures exceptionnelles et vacances', [liste({
        items: function () { return C().infos.fermetures; },
        nouveau: function () { return { id: u.id('fer'), du: '', au: '', motif: 'Congés' }; },
        resume: function (it) { return (it.motif || 'Fermeture') + (it.du ? ' · ' + u.date(it.du) + (it.au && it.au !== it.du ? ' → ' + u.date(it.au) : '') : ''); },
        masquable: false, dupliquer: false, ajouter: '+ Ajouter une fermeture', vide: 'Aucune fermeture prévue.',
        champs: function (it, maj) {
          return [
            texte('Du', function () { return it.du; }, function (v) { it.du = v; maj(); }, { type: 'date' }),
            texte('Au (compris)', function () { return it.au; }, function (v) { it.au = v; maj(); }, { type: 'date' }),
            texteIt('Motif', it, 'motif', maj, { exemple: 'Congés d’été' })
          ];
        }
      })]),
      groupe('Bon à savoir', [
        texteC('Livraison', 'infos.livraison', { multi: true, lignes: 2 }),
        texteC('Retrait des commandes', 'infos.retrait', { multi: true, lignes: 2 }),
        texteC('Paiement', 'infos.paiement', { multi: true, lignes: 2 }),
        texteC('Accès', 'infos.acces', { multi: true, lignes: 2 })
      ], false)
    ];
  }

  function pReseaux() {
    var l = [['instagram', 'Instagram'], ['facebook', 'Facebook'], ['tiktok', 'TikTok'], ['maps', 'Google Maps (fiche)'], ['commander', 'Lien pour commander'], ['reserver', 'Lien pour réserver']];
    return [aide('Un réseau sans adresse n’apparaît pas. Les liens « commander » et « réserver » ajoutent des boutons.')].concat(l.map(function (x) {
      return groupe(x[1], [
        texteC('Adresse du lien', 'reseaux.' + x[0] + '.url', { type: 'url', exemple: 'https://…' }),
        basculeC('Afficher', 'reseaux.' + x[0] + '.visible')
      ]);
    }));
  }

  function pSections() {
    var boite = h('div', { class: 'pn-sections' });
    function dessiner() {
      boite.innerHTML = '';
      var pres = BD.site.presentes(), secs = C().sections;
      secs.forEach(function (s, i) {
        var def = BD.SECTIONS.filter(function (d) { return d.id === s.id; })[0];
        var vide = s.visible !== false && !pres[s.id];
        boite.appendChild(h('div', { class: 'pn-section' + (s.visible === false ? ' masque' : '') }, [
          bascule(def.nom, function () { return s.visible !== false; }, function (v) { s.visible = v; }, { apres: function () { setTimeout(dessiner, 120); } }),
          vide ? h('span', { class: 'pn-pastille', text: 'vide : ne s’affiche pas' }) : null,
          h('div', { class: 'pn-outils' }, [
            btn('↑', function () { changer(function () { secs.splice(i - 1, 0, secs.splice(i, 1)[0]); }); dessiner(); }, 'pn-mini', i === 0),
            btn('↓', function () { changer(function () { secs.splice(i + 1, 0, secs.splice(i, 1)[0]); }); dessiner(); }, 'pn-mini', i === secs.length - 1)
          ])
        ]));
      });
    }
    dessiner();
    return [aide('Une section vide ne s’affiche jamais, même cochée : pas de trou sur le site.'), boite];
  }

  function dateCourte(iso) {
    if (!iso) return '';
    var d = new Date(iso);
    return isNaN(d) ? '' : d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' }) + ' à ' + d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
  }
  function pCommerces() {
    var zoneListe = h('div', { class: 'pn-commerces' });
    function dessiner() {
      BD.stockage.lister().then(function (l) {
        zoneListe.innerHTML = '';
        var actif = C().id;
        l.forEach(function (x) {
          var nom = h('strong', { text: x.nom });
          var ligne = h('div', { class: 'pn-commerce' + (x.id === actif ? ' actif' : '') });
          var infos = h('div', { class: 'pn-commerce-infos' }, [nom, h('small', { text: BD.type(x.type).nom + (x.modifie ? ' · ' + dateCourte(x.modifie) : '') + (x.id === actif ? ' · affiché' : '') })]);
          var outils = h('div', { class: 'pn-outils' }, [
            x.id !== actif ? btn('Ouvrir', function () { app.ouvrir(x.id); }, 'pn-btn-fort') : null,
            btn('Dupliquer', function () { app.dupliquer(x.id).then(dessiner); }),
            btn('Renommer', function () {
              var champ = h('input', { type: 'text', value: x.nom, 'aria-label': 'Nouveau nom' });
              var ok = btn('OK', function () { app.renommer(x.id, champ.value).then(function () { P.majListe(); dessiner(); if (x.id === actif) afficher('commerces'); }); }, 'pn-btn-fort');
              infos.replaceChild(h('div', { class: 'pn-ligne' }, [champ, ok]), nom);
              champ.focus(); champ.select();
              champ.addEventListener('keydown', function (ev) { if (ev.key === 'Enter') ok.click(); });
            }),
            boutonSupprimer(function () { app.supprimer(x.id).then(function () { P.majListe(); dessiner(); }); })
          ]);
          ligne.appendChild(infos);
          ligne.appendChild(outils);
          zoneListe.appendChild(ligne);
        });
      });
    }
    dessiner();
    var selType = h('select', { 'aria-label': 'Type du nouveau commerce' }, BD.TYPES.map(function (t) { return h('option', { value: t.id, text: t.nom }); }));
    selType.value = 'boulangerie-patisserie';
    var nomNouveau = h('input', { type: 'text', placeholder: 'Nom du commerce', 'aria-label': 'Nom du nouveau commerce' });
    var fichier = h('input', { type: 'file', accept: '.json,application/json', hidden: true });
    var zoneImport = h('div');
    fichier.addEventListener('change', function () {
      var f = fichier.files && fichier.files[0];
      if (!f) return;
      BD.stockage.lireImport(f).then(function (x) {
        return BD.stockage.lire(x.id).then(function (existe) {
          if (!existe) return app.importer(x, 'remplacer').then(function () { P.majListe(); dessiner(); });
          zoneImport.innerHTML = '';
          zoneImport.appendChild(h('div', { class: 'pn-encart' }, [
            h('p', { text: '« ' + existe.identite.nom + ' » existe déjà sur cet appareil.' }),
            h('div', { class: 'pn-boutons' }, [
              btn('Remplacer par le fichier', function () { app.importer(x, 'remplacer').then(function () { zoneImport.innerHTML = ''; P.majListe(); dessiner(); }); }, 'pn-btn-fort'),
              btn('Garder les deux', function () { app.importer(x, 'copie').then(function () { zoneImport.innerHTML = ''; P.majListe(); dessiner(); }); })
            ])
          ]));
        });
      }).catch(function (er) { toast(er.message || 'Fichier illisible.', 5000); });
      fichier.value = '';
    });
    var partage = BD.stockage.partageDispo() ? btn('Partager le fichier…', function () {
      BD.stockage.partager(C()).catch(function (er) { if (er && er.name !== 'AbortError') toast('Partage impossible ici : utilisez « Exporter ».'); });
    }) : null;
    return [
      groupe('Commerces enregistrés sur cet appareil', [zoneListe, aide('Un clic sur « Ouvrir » change de commerce. Tout est enregistré automatiquement, même en fermant la page.')]),
      groupe('Nouveau commerce', [h('div', { class: 'pn-ligne' }, [selType]), h('div', { class: 'pn-ligne' }, [nomNouveau, btn('Créer', function () { app.nouveau(selType.value, nomNouveau.value).then(function () { P.majListe(); afficher('identite'); }); }, 'pn-btn-fort')])]),
      groupe('Changer d’appareil', [
        aide('Exporter crée un fichier qui contient tout ce commerce : textes, prix, photos, couleurs, animations. Importez-le sur un autre téléphone ou ordinateur pour le retrouver à l’identique.'),
        h('div', { class: 'pn-boutons' }, [
          btn('Exporter ce commerce', function () {
            toast('Préparation du fichier…');
            BD.stockage.exporter(C()).then(function (r) { toast('Fichier « ' + r.nom + ' » créé (' + u.tailleTexte(r.taille) + ').', 4500); });
          }, 'pn-btn-fort'),
          partage,
          btn('Importer un commerce', function () { fichier.click(); })
        ]),
        fichier, zoneImport
      ]),
      groupe('Démonstration', [
        aide('Remet « Maison Brindille » (complet), « Boulangerie du Marché » (presque vide) et « Sucre Glace » (palette Moderne) comme au départ. Vos autres commerces ne bougent pas.'),
        boutonSupprimer(function () { app.reinitialiserDemo().then(function () { P.majListe(); dessiner(); }); }, 'Réinitialiser les ' + BD.DEMOS.length + ' exemples')
      ], false)
    ];
  }

  var APPAREILS = [
    { id: 'petit', nom: 'Petit Android', l: 360, h: 800 },
    { id: 'iphone', nom: 'iPhone', l: 390, h: 844 },
    { id: 'grand', nom: 'Grand téléphone', l: 430, h: 932 },
    { id: 'tablette', nom: 'Tablette', l: 820, h: 1180 },
    { id: 'ordi', nom: 'Ordinateur', l: 1440, h: 900 }
  ];
  function pPresentation() {
    var qr = h('div', { class: 'pn-qr' });
    try { qr.innerHTML = BD.qr.svg(BD.ADRESSE_EN_LIGNE, { marge: 3 }); } catch (e) { qr.textContent = BD.ADRESSE_EN_LIGNE; }
    return [
      groupe('Voir le site comme sur…', [h('div', { class: 'pn-appareils' }, APPAREILS.map(function (a) {
        return btn(a.nom + ' · ' + a.l + '×' + a.h, function () { P.apercu(a.id); });
      })), aide('L’aperçu se met à jour pendant que vous modifiez.')]),
      groupe('Mode présentation', [
        aide('Le panneau et le bouton « Réglages » disparaissent complètement : le commerçant ne voit que son site.'),
        btn('Lancer le mode présentation', function () { app.presentation(true); }, 'pn-btn-fort pn-large'),
        aide('Pour revenir aux réglages : tapez 5 fois rapidement sur « © … » tout en bas du site, ou tapez le mot « panneau » au clavier. Le mode reste actif même si on ferme et rouvre la page.')
      ]),
      groupe('Animations', [btn('Rejouer les animations depuis le haut', function () { BD.anim.rejouer(); })]),
      groupe('Le site en ligne', [qr, h('a', { class: 'pn-lien', href: BD.ADRESSE_EN_LIGNE, target: '_blank', rel: 'noopener', text: BD.ADRESSE_EN_LIGNE }),
        aide('À scanner avec un téléphone pour ouvrir la démo. Les commerces que vous créez restent sur l’appareil où vous les avez faits : pour les montrer ailleurs, exportez puis importez.')])
    ];
  }

  var PAGES = [
    { id: 'identite', nom: 'Identité', desc: 'Type, nom, slogan, logo', f: pIdentite },
    { id: 'style', nom: 'Couleurs et style', desc: 'Thèmes, couleurs, polices, formes', f: pStyle },
    { id: 'animations', nom: 'Animations', desc: 'Pack, intensité, vitesse', f: pAnimations },
    { id: 'photos', nom: 'Photos et vidéo', desc: 'Accueil, devanture, galerie, vidéo', f: pPhotos },
    { id: 'textes', nom: 'Textes', desc: 'Titres, boutons, histoire, récit', f: pTextes },
    { id: 'annonces', nom: 'Annonces', desc: 'Ruban « Nouveau : … » en haut', f: pAnnonces },
    { id: 'categories', nom: 'Catégories', desc: 'Pains, viennoiseries, pâtisseries…', f: pCategories },
    { id: 'produits', nom: 'Produits', desc: 'Prix, photos, badges, allergènes', f: pProduits },
    { id: 'services', nom: 'Services', desc: 'Gâteaux sur commande, livraison…', f: pServices },
    { id: 'avis', nom: 'Avis', desc: 'Note Google et avis clients', f: pAvis },
    { id: 'infos', nom: 'Infos pratiques', desc: 'Adresse, téléphone, horaires, congés', f: pInfos },
    { id: 'reseaux', nom: 'Réseaux et liens', desc: 'Instagram, Facebook, commander', f: pReseaux },
    { id: 'sections', nom: 'Sections', desc: 'Afficher, masquer, changer l’ordre', f: pSections },
    { id: 'commerces', nom: 'Mes commerces', desc: 'Changer, dupliquer, exporter, importer', f: pCommerces },
    { id: 'presentation', nom: 'Aperçu et présentation', desc: 'Téléphone, tablette, présentation, QR code', f: pPresentation }
  ];

  function menu() {
    return [
      aide('Chaque changement s’affiche tout de suite et s’enregistre sur cet appareil.'),
      h('nav', { class: 'pn-menu', 'aria-label': 'Rubriques des réglages' }, PAGES.map(function (p) {
        return h('button', { type: 'button', class: 'pn-menu-item', onclick: function () { afficher(p.id); } },
          [h('span', { class: 'pn-menu-nom', text: p.nom }), h('span', { class: 'pn-menu-desc', text: p.desc }), svg('suiv')]);
      }))
    ];
  }
  function afficher(id) {
    page = id;
    var p = PAGES.filter(function (x) { return x.id === id; })[0];
    corps.innerHTML = '';
    corps.scrollTop = 0;
    retourEl.hidden = !p;
    titreEl.textContent = p ? p.nom : 'Réglages';
    (p ? p.f() : menu()).forEach(function (x) { if (x) corps.appendChild(x); });
    if (p) corps.appendChild(btn('← Toutes les rubriques', function () { afficher(''); }, 'pn-retour-bas'));
  }

  /* ---------- Coque du panneau ---------- */
  P.init = function (a) {
    app = a;
    el = document.getElementById('panneau');
    el.innerHTML = '';
    retourEl = h('button', { type: 'button', class: 'pn-icone', 'aria-label': 'Retour aux rubriques', hidden: true, onclick: function () { afficher(''); } }, [svg('prec')]);
    titreEl = h('h2', { class: 'pn-titre', text: 'Réglages' });
    etatEl = h('span', { class: 'pn-etat', role: 'status', text: 'Enregistré' });
    selectEl = h('select', { class: 'pn-select-commerce', 'aria-label': 'Commerce affiché' });
    selectEl.addEventListener('change', function () { app.ouvrir(selectEl.value); });
    var tete = h('div', { class: 'pn-tete' }, [
      h('div', { class: 'pn-ligne1' }, [
        retourEl, titreEl, etatEl,
        h('button', { type: 'button', class: 'pn-icone pn-taille', 'aria-label': 'Agrandir ou réduire le panneau', onclick: function () {
          el.classList.toggle('grand');
        } }, [svg('bas')]),
        h('button', { type: 'button', class: 'pn-icone', 'aria-label': 'Fermer les réglages', onclick: function () { P.fermer(); } }, [svg('fermer')])
      ]),
      h('div', { class: 'pn-ligne2' }, [
        selectEl,
        btn('Aperçu', function () { P.apercu('iphone'); }),
        btn('Présenter', function () { app.presentation(true); }, 'pn-btn-fort')
      ])
    ]);
    corps = h('div', { class: 'pn-corps' });
    el.appendChild(tete);
    el.appendChild(corps);
    el.addEventListener('keydown', function (ev) { if (ev.key === 'Escape' && !ev.defaultPrevented) P.fermer(); });
    P.majListe();
    afficher('');
  };
  P.majListe = function () {
    if (!selectEl) return;
    BD.stockage.lister().then(function (l) {
      var c = C();
      if (c && !l.some(function (x) { return x.id === c.id; })) l.unshift({ id: c.id, nom: c.identite.nom });
      selectEl.innerHTML = '';
      l.forEach(function (x) { selectEl.appendChild(h('option', { value: x.id, text: (c && x.id === c.id ? c.identite.nom : x.nom) })); });
      if (c) selectEl.value = c.id;
    });
  };
  P.ouvrir = function (id) {
    if (!el) return;
    el.hidden = false;
    document.documentElement.classList.add('panneau-ouvert');
    document.getElementById('bouton-reglages').setAttribute('aria-expanded', 'true');
    P.majListe();
    afficher(id || page || '');
    var f = el.querySelector('.pn-corps button, .pn-corps input');
    if (f && window.innerWidth >= 900) f.focus({ preventScroll: true });
  };
  P.fermer = function (sansFocus) {
    if (!el) return;
    el.hidden = true;
    document.documentElement.classList.remove('panneau-ouvert');
    if (BD.site && BD.site.mesurer) BD.site.mesurer();
    var b = document.getElementById('bouton-reglages');
    b.setAttribute('aria-expanded', 'false');
    if (!sansFocus) b.focus();
  };
  P.estOuvert = function () { return !!el && !el.hidden; };
  P.rafraichir = function () { if (el && !el.hidden) afficher(page); P.majListe(); };
  P.apresRendu = function () { majContraste(); };
  P.etat = function (e) {
    if (!etatEl) return;
    etatEl.textContent = e === 'ok' ? 'Enregistré' : e === 'erreur' ? 'Non enregistré !' : 'Enregistrement…';
    etatEl.className = 'pn-etat ' + (e || '');
  };

  /* ---------- Aperçu sur différents appareils ---------- */
  P.apercu = function (id) {
    var zone = document.getElementById('apercu');
    var a = APPAREILS.filter(function (x) { return x.id === id; })[0] || APPAREILS[1];
    var paysage = false;
    zone.hidden = false;
    zone.innerHTML = '';
    var cadre = h('div', { class: 'ap-cadre ap-' + a.id }, [h('iframe', { src: 'index.html?apercu=1', title: 'Aperçu du site sur ' + a.nom })]);
    var boiteCadre = h('div', { class: 'ap-boite' }, [cadre]);
    var scene = h('div', { class: 'ap-scene' }, [boiteCadre]);
    var outils = h('div', { class: 'ap-barre' }, APPAREILS.map(function (x) {
      return h('button', { type: 'button', class: 'ap-btn' + (x.id === a.id ? ' actif' : ''), text: x.nom, onclick: function () { P.apercu(x.id); } });
    }).concat([
      h('button', { type: 'button', class: 'ap-btn', text: 'Tourner', onclick: function () { paysage = !paysage; placer(); } }),
      h('button', { type: 'button', class: 'ap-btn ap-fermer', text: 'Fermer l’aperçu', onclick: function () { app.fermerApercu(); } })
    ]));
    zone.appendChild(outils);
    zone.appendChild(scene);
    function placer() {
      var w = paysage ? a.h : a.l, hh = paysage ? a.l : a.h;
      var k = Math.min(1, (scene.clientWidth - 32) / w, (scene.clientHeight - 32) / hh);
      cadre.style.width = w + 'px';
      cadre.style.height = hh + 'px';
      cadre.style.transform = 'scale(' + k + ')';
      boiteCadre.style.width = Math.round(w * k) + 'px';
      boiteCadre.style.height = Math.round(hh * k) + 'px';
    }
    requestAnimationFrame(placer);
    if (P.placerApercu) window.removeEventListener('resize', P.placerApercu);
    P.placerApercu = placer;
    window.addEventListener('resize', placer);
    zone.onkeydown = function (ev) { if (ev.key === 'Escape') app.fermerApercu(); };
    zone.querySelector('.ap-btn.actif').focus();
  };
})();
