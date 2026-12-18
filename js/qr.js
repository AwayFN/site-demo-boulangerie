/* Petit générateur de QR code (mode octets, correction M), d'après l'algorithme public de Project Nayuki (MIT).
   BD.qr.matrice(texte) -> tableau de lignes de booléens ; BD.qr.svg(texte, options) -> code SVG. */
(function (racine) {
  'use strict';
  var ECC_PAR_BLOC = { L: [-1, 7, 10, 15, 20, 26, 18, 20, 24, 30, 18], M: [-1, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26],
    Q: [-1, 13, 22, 18, 26, 18, 24, 18, 22, 20, 24], H: [-1, 17, 28, 22, 16, 22, 28, 26, 26, 24, 28] };
  var NB_BLOCS = { L: [-1, 1, 1, 1, 1, 1, 2, 2, 2, 2, 4], M: [-1, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5],
    Q: [-1, 1, 1, 2, 2, 4, 4, 6, 6, 8, 8], H: [-1, 1, 1, 2, 4, 4, 4, 5, 6, 8, 8] };
  var BITS_FORMAT = { L: 1, M: 0, Q: 3, H: 2 };

  function modulesBruts(v) {
    var r = (16 * v + 128) * v + 64;
    if (v >= 2) { var n = Math.floor(v / 7) + 2; r -= (25 * n - 10) * n - 55; if (v >= 7) r -= 36; }
    return r;
  }
  function motsDonnees(v, ecl) { return Math.floor(modulesBruts(v) / 8) - ECC_PAR_BLOC[ecl][v] * NB_BLOCS[ecl][v]; }

  function multGF(x, y) {
    var z = 0;
    for (var i = 7; i >= 0; i--) { z = (z << 1) ^ ((z >>> 7) * 0x11D); z ^= ((y >>> i) & 1) * x; }
    return z & 0xFF;
  }
  function diviseurRS(degre) {
    var r = []; for (var i = 0; i < degre - 1; i++) r.push(0); r.push(1);
    var racineRS = 1;
    for (var k = 0; k < degre; k++) {
      for (var j = 0; j < r.length; j++) { r[j] = multGF(r[j], racineRS); if (j + 1 < r.length) r[j] ^= r[j + 1]; }
      racineRS = multGF(racineRS, 0x02);
    }
    return r;
  }
  function resteRS(donnees, diviseur) {
    var r = diviseur.map(function () { return 0; });
    donnees.forEach(function (b) {
      var f = b ^ r.shift(); r.push(0);
      diviseur.forEach(function (c, i) { r[i] ^= multGF(c, f); });
    });
    return r;
  }

  function encoder(texte, ecl) {
    ecl = ecl || 'M';
    var octets = Array.from(new TextEncoder().encode(texte));
    var v;
    for (v = 1; v <= 10; v++) {
      var capaciteBits = motsDonnees(v, ecl) * 8;
      var besoin = 4 + (v <= 9 ? 8 : 16) + octets.length * 8;
      if (besoin <= capaciteBits) break;
    }
    if (v > 10) throw new Error('Texte trop long pour ce petit générateur');
    var bits = [];
    function ajouter(val, n) { for (var i = n - 1; i >= 0; i--) bits.push((val >>> i) & 1); }
    ajouter(4, 4); ajouter(octets.length, v <= 9 ? 8 : 16);
    octets.forEach(function (b) { ajouter(b, 8); });
    var cap = motsDonnees(v, ecl) * 8;
    ajouter(0, Math.min(4, cap - bits.length));
    ajouter(0, (8 - bits.length % 8) % 8);
    for (var pad = 0xEC; bits.length < cap; pad ^= 0xEC ^ 0x11) ajouter(pad, 8);
    var mots = [];
    for (var i = 0; i < bits.length; i += 8) { var o = 0; for (var j = 0; j < 8; j++) o = (o << 1) | bits[i + j]; mots.push(o); }

    // Blocs + correction d'erreurs, puis entrelacement
    var nbBlocs = NB_BLOCS[ecl][v], eccLong = ECC_PAR_BLOC[ecl][v];
    var bruts = Math.floor(modulesBruts(v) / 8);
    var nbCourts = nbBlocs - bruts % nbBlocs, longCourt = Math.floor(bruts / nbBlocs);
    var blocs = [], div = diviseurRS(eccLong), k = 0;
    for (var b = 0; b < nbBlocs; b++) {
      var dat = mots.slice(k, k + longCourt - eccLong + (b < nbCourts ? 0 : 1));
      k += dat.length;
      var ecc = resteRS(dat, div);
      if (b < nbCourts) dat.push(0);
      blocs.push(dat.concat(ecc));
    }
    var final = [];
    for (var x = 0; x < blocs[0].length; x++) {
      blocs.forEach(function (bl, bi) { if (x !== longCourt - eccLong || bi >= nbCourts) final.push(bl[x]); });
    }

    var taille = v * 4 + 17;
    var mod = [], fonc = [];
    for (var y = 0; y < taille; y++) { mod.push(new Array(taille).fill(false)); fonc.push(new Array(taille).fill(false)); }
    function poser(cx, cy, noir) { mod[cy][cx] = noir; fonc[cy][cx] = true; }

    // Motifs fixes
    for (var t = 0; t < taille; t++) { poser(6, t, t % 2 === 0); poser(t, 6, t % 2 === 0); }
    function chercheur(cx, cy) {
      for (var dy = -4; dy <= 4; dy++) for (var dx = -4; dx <= 4; dx++) {
        var d = Math.max(Math.abs(dx), Math.abs(dy)), xx = cx + dx, yy = cy + dy;
        if (xx >= 0 && xx < taille && yy >= 0 && yy < taille) poser(xx, yy, d !== 2 && d !== 4);
      }
    }
    chercheur(3, 3); chercheur(taille - 4, 3); chercheur(3, taille - 4);
    var pos = [];
    if (v > 1) {
      var n = Math.floor(v / 7) + 2, pas = Math.ceil((v * 4 + 4) / (n * 2 - 2)) * 2;
      pos = [6]; for (var p = taille - 7; pos.length < n; p -= pas) pos.splice(1, 0, p);
    }
    pos.forEach(function (a, ia) {
      pos.forEach(function (c, ic) {
        if ((ia === 0 && ic === 0) || (ia === 0 && ic === pos.length - 1) || (ia === pos.length - 1 && ic === 0)) return;
        for (var dy = -2; dy <= 2; dy++) for (var dx = -2; dx <= 2; dx++) poser(a + dx, c + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
      });
    });
    function format(masque) {
      var d = (BITS_FORMAT[ecl] << 3) | masque, r = d;
      for (var i = 0; i < 10; i++) r = (r << 1) ^ ((r >>> 9) * 0x537);
      var bitsF = ((d << 10) | r) ^ 0x5412;
      function bit(i) { return ((bitsF >>> i) & 1) !== 0; }
      for (var i2 = 0; i2 <= 5; i2++) poser(8, i2, bit(i2));
      poser(8, 7, bit(6)); poser(8, 8, bit(7)); poser(7, 8, bit(8));
      for (var i3 = 9; i3 < 15; i3++) poser(14 - i3, 8, bit(i3));
      for (var i4 = 0; i4 < 8; i4++) poser(taille - 1 - i4, 8, bit(i4));
      for (var i5 = 8; i5 < 15; i5++) poser(8, taille - 15 + i5, bit(i5));
      poser(8, taille - 8, true);
    }
    format(0);
    if (v >= 7) {
      var rv = v; for (var q = 0; q < 12; q++) rv = (rv << 1) ^ ((rv >>> 11) * 0x1F25);
      var bv = (v << 12) | rv;
      for (var q2 = 0; q2 < 18; q2++) {
        var bb = ((bv >>> q2) & 1) !== 0, aa = taille - 11 + q2 % 3, cc = Math.floor(q2 / 3);
        poser(aa, cc, bb); poser(cc, aa, bb);
      }
    }

    // Données en zigzag
    var ib = 0;
    for (var droite = taille - 1; droite >= 1; droite -= 2) {
      if (droite === 6) droite = 5;
      for (var vert = 0; vert < taille; vert++) {
        for (var jj = 0; jj < 2; jj++) {
          var xx = droite - jj, monte = ((droite + 1) & 2) === 0, yy = monte ? taille - 1 - vert : vert;
          if (!fonc[yy][xx] && ib < final.length * 8) { mod[yy][xx] = ((final[ib >>> 3] >>> (7 - (ib & 7))) & 1) !== 0; ib++; }
        }
      }
    }

    function masquer(m) {
      for (var y2 = 0; y2 < taille; y2++) for (var x2 = 0; x2 < taille; x2++) {
        if (fonc[y2][x2]) continue;
        var inv;
        switch (m) {
          case 0: inv = (x2 + y2) % 2 === 0; break;
          case 1: inv = y2 % 2 === 0; break;
          case 2: inv = x2 % 3 === 0; break;
          case 3: inv = (x2 + y2) % 3 === 0; break;
          case 4: inv = (Math.floor(x2 / 3) + Math.floor(y2 / 2)) % 2 === 0; break;
          case 5: inv = x2 * y2 % 2 + x2 * y2 % 3 === 0; break;
          case 6: inv = (x2 * y2 % 2 + x2 * y2 % 3) % 2 === 0; break;
          default: inv = ((x2 + y2) % 2 + x2 * y2 % 3) % 2 === 0;
        }
        if (inv) mod[y2][x2] = !mod[y2][x2];
      }
    }
    function penalite() {
      var s = 0, noirs = 0;
      for (var a = 0; a < taille; a++) {
        var runL = 1, runC = 1;
        for (var b2 = 0; b2 < taille; b2++) {
          if (mod[a][b2]) noirs++;
          if (b2 > 0) {
            if (mod[a][b2] === mod[a][b2 - 1]) { runL++; if (runL === 5) s += 3; else if (runL > 5) s++; } else runL = 1;
            if (mod[b2][a] === mod[b2 - 1][a]) { runC++; if (runC === 5) s += 3; else if (runC > 5) s++; } else runC = 1;
          }
          if (a < taille - 1 && b2 < taille - 1) {
            var c0 = mod[a][b2];
            if (c0 === mod[a][b2 + 1] && c0 === mod[a + 1][b2] && c0 === mod[a + 1][b2 + 1]) s += 3;
          }
          if (b2 <= taille - 7) {
            var l = [0, 1, 2, 3, 4, 5, 6].map(function (z) { return mod[a][b2 + z]; });
            var col = [0, 1, 2, 3, 4, 5, 6].map(function (z) { return mod[b2 + z][a]; });
            [l, col].forEach(function (seq) { if (seq[0] && !seq[1] && seq[2] && seq[3] && seq[4] && !seq[5] && seq[6]) s += 40; });
          }
        }
      }
      var total = taille * taille, kk = Math.ceil(Math.abs(noirs * 20 - total * 10) / total) - 1;
      return s + Math.max(0, kk) * 10;
    }
    var meilleur = 0, min = Infinity;
    for (var m = 0; m < 8; m++) {
      masquer(m); format(m);
      var pen = penalite();
      if (pen < min) { min = pen; meilleur = m; }
      masquer(m);
    }
    masquer(meilleur); format(meilleur);
    return mod;
  }

  function svg(texte, opt) {
    opt = opt || {};
    var m = encoder(texte, opt.correction || 'M'), n = m.length, marge = opt.marge == null ? 4 : opt.marge, total = n + marge * 2;
    var chemin = '';
    for (var y = 0; y < n; y++) for (var x = 0; x < n; x++) if (m[y][x]) chemin += 'M' + (x + marge) + ',' + (y + marge) + 'h1v1h-1z';
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + total + ' ' + total + '" shape-rendering="crispEdges"' +
      (opt.taille ? ' width="' + opt.taille + '" height="' + opt.taille + '"' : '') + '>' +
      '<rect width="100%" height="100%" fill="' + (opt.fond || '#fff') + '"/>' +
      '<path d="' + chemin + '" fill="' + (opt.couleur || '#000') + '"/></svg>';
  }

  var api = { matrice: encoder, svg: svg };
  if (racine.BD) racine.BD.qr = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
