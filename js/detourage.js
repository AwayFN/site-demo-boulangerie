/* Détourage automatique d'un produit photographié sur un fond uni (blanc, gris ou coloré).
   Sans IA : on estime la couleur du fond partout (même en dégradé ou avec un vignetage),
   on garde ce qui s'en éloigne assez, on bouche les petits trous, on adoucit le contour
   et on retire la couleur du fond qui « bave » sur les bords.
   BD.detourer(source, reglages) -> { canvas, boite, part }
   source : HTMLImageElement, HTMLCanvasElement ou ImageBitmap déjà chargé. */
(function () {
  'use strict';
  var BD = window.BD = window.BD || {};

  var LIN = new Float32Array(256);
  for (var i = 0; i < 256; i++) {
    var c = i / 255;
    LIN[i] = c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  }
  function fl(t) { return t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116; }

  // Image RGBA -> Lab (3 valeurs par pixel)
  function versLab(px, n) {
    var lab = new Float32Array(n * 3);
    for (var k = 0, p = 0, q = 0; k < n; k++, p += 4, q += 3) {
      var R = LIN[px[p]], G = LIN[px[p + 1]], B = LIN[px[p + 2]];
      var fx = fl((R * 0.4124 + G * 0.3576 + B * 0.1805) / 0.95047);
      var fy = fl(R * 0.2126 + G * 0.7152 + B * 0.0722);
      var fz = fl((R * 0.0193 + G * 0.1192 + B * 0.9505) / 1.08883);
      lab[q] = 116 * fy - 16; lab[q + 1] = 500 * (fx - fy); lab[q + 2] = 200 * (fy - fz);
    }
    return lab;
  }

  // Flou par boîtes (3 passages ≈ gaussien) sur une grille de valeurs, en place.
  function flouBoite(v, w, h, r) {
    var t = new Float32Array(v.length), x, y, s, i0;
    for (var passe = 0; passe < 3; passe++) {
      for (y = 0; y < h; y++) {
        i0 = y * w; s = 0;
        for (x = -r; x <= r; x++) s += v[i0 + Math.min(w - 1, Math.max(0, x))];
        for (x = 0; x < w; x++) {
          t[i0 + x] = s / (2 * r + 1);
          s += v[i0 + Math.min(w - 1, x + r + 1)] - v[i0 + Math.max(0, x - r)];
        }
      }
      for (x = 0; x < w; x++) {
        s = 0;
        for (y = -r; y <= r; y++) s += t[Math.min(h - 1, Math.max(0, y)) * w + x];
        for (y = 0; y < h; y++) {
          v[y * w + x] = s / (2 * r + 1);
          s += t[Math.min(h - 1, y + r + 1) * w + x] - t[Math.max(0, y - r) * w + x];
        }
      }
    }
  }

  // Couleur du fond estimée sur une grille grossière : moyenne pondérée qui « remplit »
  // les zones couvertes par le produit à partir du fond voisin (convolution normalisée).
  function champFond(cel, poids, gw, gh) {
    var n = gw * gh, rayons = [2, 5, 10, 20], res = new Float32Array(n * 6), ok = new Uint8Array(n);
    for (var ri = 0; ri < rayons.length; ri++) {
      var canaux = [], wv = new Float32Array(n), k, ch;
      for (k = 0; k < n; k++) wv[k] = poids[k];
      for (ch = 0; ch < 6; ch++) {
        var v = new Float32Array(n);
        for (k = 0; k < n; k++) v[k] = cel[k * 6 + ch] * poids[k];
        flouBoite(v, gw, gh, rayons[ri]);
        canaux.push(v);
      }
      flouBoite(wv, gw, gh, rayons[ri]);
      for (k = 0; k < n; k++) {
        if (ok[k] || wv[k] < 0.02) continue;
        for (ch = 0; ch < 6; ch++) res[k * 6 + ch] = canaux[ch][k] / wv[k];
        ok[k] = 1;
      }
    }
    // Ce qui reste sans fond voisin : moyenne de tout le fond connu.
    var m = [0, 0, 0, 0, 0, 0], tot = 0, j;
    for (k = 0; k < n; k++) if (poids[k] > 0) { for (j = 0; j < 6; j++) m[j] += cel[k * 6 + j]; tot++; }
    for (k = 0; k < n; k++) if (!ok[k]) for (j = 0; j < 6; j++) res[k * 6 + j] = tot ? m[j] / tot : cel[k * 6 + j];
    return res;
  }

  function mediane(a) { a = a.slice().sort(function (x, y) { return x - y; }); return a[a.length >> 1]; }

  // Étiquetage des zones connexes (4 voisins) d'un masque 0/1. Renvoie {etiq, tailles, bord}.
  function zones(masque, w, h, valeur) {
    var n = w * h, etiq = new Int32Array(n).fill(-1), tailles = [], bord = [], pile = new Int32Array(n);
    for (var s = 0; s < n; s++) {
      if (masque[s] !== valeur || etiq[s] !== -1) continue;
      var id = tailles.length, haut = 0, taille = 0, touche = false;
      pile[haut++] = s; etiq[s] = id;
      while (haut) {
        var p = pile[--haut], x = p % w, y = (p / w) | 0;
        taille++;
        if (x === 0 || y === 0 || x === w - 1 || y === h - 1) touche = true;
        if (x > 0 && masque[p - 1] === valeur && etiq[p - 1] === -1) { etiq[p - 1] = id; pile[haut++] = p - 1; }
        if (x < w - 1 && masque[p + 1] === valeur && etiq[p + 1] === -1) { etiq[p + 1] = id; pile[haut++] = p + 1; }
        if (y > 0 && masque[p - w] === valeur && etiq[p - w] === -1) { etiq[p - w] = id; pile[haut++] = p - w; }
        if (y < h - 1 && masque[p + w] === valeur && etiq[p + w] === -1) { etiq[p + w] = id; pile[haut++] = p + w; }
      }
      tailles.push(taille); bord.push(touche);
    }
    return { etiq: etiq, tailles: tailles, bord: bord };
  }

  /* reglages :
     cote      : côté le plus long pour le calcul (1800 par défaut)
     zone      : [x, y, l, h] en fractions de l'image, pour ne garder qu'une partie (facultatif)
     seuil     : [début, fin] de l'écart au fond (ΔE pondéré) entre transparent et opaque ([14, 26])
     ombre     : poids de la clarté quand le pixel est plus sombre que le fond (0,35 : efface les ombres)
     clair     : poids de la clarté quand le pixel est plus clair que le fond (1)
     chroma    : poids de la couleur (2,2)
     trous     : les trous plus petits que cette part de l'objet sont bouchés (0,04)
     garder    : garde les morceaux d'au moins cette part du plus gros (0,08)
     sortie    : côté le plus long de l'image rendue (1400)
     marge     : marge autour du produit, en part de sa taille (0,03) */
  BD.detourer = function (source, reglages) {
    var r = Object.assign({ cote: 1800, seuil: [14, 26], ombre: 0.35, clair: 1, chroma: 2.2, trous: 0.04,
      garder: 0.08, sortie: 1400, marge: 0.03, zone: null, ombreBleu: 1, ombreGris: 0, gommer: null }, reglages || {});
    var sw = source.naturalWidth || source.width, sh = source.naturalHeight || source.height;
    var zx = 0, zy = 0, zl = sw, zh = sh;
    if (r.zone) { zx = r.zone[0] * sw; zy = r.zone[1] * sh; zl = r.zone[2] * sw; zh = r.zone[3] * sh; }
    var e = Math.min(1, r.cote / Math.max(zl, zh));
    var w = Math.max(8, Math.round(zl * e)), h = Math.max(8, Math.round(zh * e)), n = w * h;
    var cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    var cx = cv.getContext('2d', { willReadFrequently: true });
    cx.drawImage(source, zx, zy, zl, zh, 0, 0, w, h);
    var img = cx.getImageData(0, 0, w, h), px = img.data, lab = versLab(px, n);

    // 1. Grille grossière : moyenne Lab + RGB par cellule.
    var gw = 72, gh = Math.max(8, Math.round(72 * h / w));
    if (h > w) { gh = 72; gw = Math.max(8, Math.round(72 * w / h)); }
    var gn = gw * gh, cel = new Float32Array(gn * 6), cnt = new Float32Array(gn);
    for (var y = 0; y < h; y++) {
      var gy = Math.min(gh - 1, (y * gh / h) | 0);
      for (var x = 0; x < w; x++) {
        var gx = Math.min(gw - 1, (x * gw / w) | 0), g = gy * gw + gx, k = y * w + x;
        cel[g * 6] += lab[k * 3]; cel[g * 6 + 1] += lab[k * 3 + 1]; cel[g * 6 + 2] += lab[k * 3 + 2];
        cel[g * 6 + 3] += px[k * 4]; cel[g * 6 + 4] += px[k * 4 + 1]; cel[g * 6 + 5] += px[k * 4 + 2];
        cnt[g]++;
      }
    }
    for (g = 0; g < gn; g++) for (var j = 0; j < 6; j++) cel[g * 6 + j] /= cnt[g] || 1;

    // 2. Couleur de départ du fond : médiane des cellules du bord.
    var bl = [], ba = [], bb = [];
    for (g = 0; g < gn; g++) {
      var cx0 = g % gw, cy0 = (g / gw) | 0;
      if (cx0 < 2 || cy0 < 2 || cx0 >= gw - 2 || cy0 >= gh - 2) { bl.push(cel[g * 6]); ba.push(cel[g * 6 + 1]); bb.push(cel[g * 6 + 2]); }
    }
    var mL = mediane(bl), mA = mediane(ba), mB = mediane(bb);
    // Une ombre (plus sombre, même teinte) compte comme du fond : elle disparaît avec lui.
    var oF = r.ombreFond != null ? r.ombreFond : 1;
    var poids = new Float32Array(gn);
    for (g = 0; g < gn; g++) {
      var dl0 = cel[g * 6] - mL; if (dl0 < 0) dl0 *= oF;
      var d0 = Math.hypot(dl0, cel[g * 6 + 1] - mA, cel[g * 6 + 2] - mB);
      poids[g] = d0 < 16 ? 1 : 0;
    }
    // 3. Trois tours : champ du fond, puis on retire du fond les cellules trop différentes.
    var fond = null;
    for (var tour = 0; tour < 3; tour++) {
      fond = champFond(cel, poids, gw, gh);
      for (g = 0; g < gn; g++) {
        var dl1 = cel[g * 6] - fond[g * 6]; if (dl1 < 0) dl1 *= oF;
        var dd = Math.hypot(dl1, (cel[g * 6 + 1] - fond[g * 6 + 1]) * 1.4, (cel[g * 6 + 2] - fond[g * 6 + 2]) * 1.4);
        poids[g] = dd < 9 ? 1 : 0;
      }
    }

    // 4. Écart de chaque pixel au fond (interpolé), ombres atténuées, couleur renforcée.
    var alpha = new Float32Array(n), fondRGB = new Float32Array(n * 3);
    var t0 = r.seuil[0], t1 = r.seuil[1];
    // Couleurs à retirer de force (support, assiette, papier…) : [r, g, b, tolérance ΔE].
    var aRetirer = (r.retirer || []).map(function (c) {
      var p = new Uint8ClampedArray([c[0], c[1], c[2], 255]), l = versLab(p, 1);
      return [l[0], l[1], l[2], c[3] || 20];
    });
    for (y = 0; y < h; y++) {
      var fy = Math.max(0, Math.min(gh - 1.001, (y + 0.5) * gh / h - 0.5)), y0 = fy | 0, ty = fy - y0;
      for (x = 0; x < w; x++) {
        var fx = Math.max(0, Math.min(gw - 1.001, (x + 0.5) * gw / w - 0.5)), x0 = fx | 0, tx = fx - x0;
        var a00 = (y0 * gw + x0) * 6, a10 = a00 + 6, a01 = a00 + gw * 6, a11 = a01 + 6;
        var v = [0, 0, 0, 0, 0, 0];
        for (j = 0; j < 6; j++) {
          v[j] = (fond[a00 + j] * (1 - tx) + fond[a10 + j] * tx) * (1 - ty) + (fond[a01 + j] * (1 - tx) + fond[a11 + j] * tx) * ty;
        }
        k = y * w + x;
        var dL = lab[k * 3] - v[0], da = lab[k * 3 + 1] - v[1], db = lab[k * 3 + 2] - v[2];
        if (dL < 0) {
          // Ombre : plus sombre que le fond. À la lumière du jour elle tire sur le bleu.
          if (db < 0) db *= r.ombreBleu;
          // Pixel sombre et presque gris : très probablement une ombre (option).
          if (r.ombreGris > 0) {
            var cp = Math.hypot(lab[k * 3 + 1], lab[k * 3 + 2]);
            if (cp < r.ombreGris) { var f3 = cp / r.ombreGris; da *= f3; db *= f3; }
          }
        }
        dL *= dL < 0 ? r.ombre : r.clair;
        var d = Math.sqrt(dL * dL + r.chroma * (da * da + db * db));
        var t = (d - t0) / (t1 - t0);
        alpha[k] = t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t);
        for (var ir = 0; ir < aRetirer.length; ir++) {
          var c2 = aRetirer[ir];
          if (Math.hypot(lab[k * 3] - c2[0], lab[k * 3 + 1] - c2[1], lab[k * 3 + 2] - c2[2]) < c2[3]) { alpha[k] = 0; break; }
        }
        fondRGB[k * 3] = v[3]; fondRGB[k * 3 + 1] = v[4]; fondRGB[k * 3 + 2] = v[5];
      }
    }

    // 4 bis. Gomme : polygones à effacer, en fractions de la zone traitée [x1, y1, x2, y2, …].
    if (r.gommer && r.gommer.length) {
      var mc = document.createElement('canvas'); mc.width = w; mc.height = h;
      var mx = mc.getContext('2d'); mx.fillStyle = '#000';
      r.gommer.forEach(function (pl) {
        mx.beginPath();
        for (var q = 0; q < pl.length; q += 2) { if (q) mx.lineTo(pl[q] * w, pl[q + 1] * h); else mx.moveTo(pl[q] * w, pl[q + 1] * h); }
        mx.closePath(); mx.fill();
      });
      var md = mx.getImageData(0, 0, w, h).data;
      for (k = 0; k < n; k++) if (md[k * 4 + 3] > 127) alpha[k] = 0;
    }

    // 5. Nettoyage : petits morceaux retirés, petits trous bouchés (le trou d'un donut reste).
    var masque = new Uint8Array(n);
    for (k = 0; k < n; k++) masque[k] = alpha[k] > (r.seuilMorceaux || 0.15) ? 1 : 0;
    var zp = zones(masque, w, h, 1), plusGros = 0, i2;
    for (i2 = 0; i2 < zp.tailles.length; i2++) plusGros = Math.max(plusGros, zp.tailles[i2]);
    var objet = 0;
    for (k = 0; k < n; k++) {
      var id = zp.etiq[k];
      if (id >= 0) {
        if (zp.tailles[id] < plusGros * r.garder) { masque[k] = 0; alpha[k] = Math.min(alpha[k], 0.0); }
        else objet++;
      }
    }
    var zt = zones(masque, w, h, 0);
    for (k = 0; k < n; k++) {
      var it = zt.etiq[k];
      if (it >= 0 && !zt.bord[it] && zt.tailles[it] < objet * r.trous) { masque[k] = 1; alpha[k] = 1; }
    }

    // 6. Bord adouci (léger flou du masque, resserré pour ne pas garder de liseré).
    var a2 = new Float32Array(alpha);
    flouBoite(a2, w, h, 1);
    for (k = 0; k < n; k++) {
      var aa = Math.min(alpha[k], a2[k] * 1.15 - 0.08);
      a2[k] = aa < 0.1 ? 0 : aa > 1 ? 1 : aa;
    }

    // 7. Couleur du bord sans le fond : C = a·F + (1 − a)·B  =>  F = (C − (1 − a)·B) / a
    var minX = w, minY = h, maxX = -1, maxY = -1;
    for (y = 0; y < h; y++) for (x = 0; x < w; x++) {
      k = y * w + x;
      var al = a2[k];
      if (al > 0.02 && al < 0.98) {
        for (j = 0; j < 3; j++) {
          var f2 = (px[k * 4 + j] - (1 - al) * fondRGB[k * 3 + j]) / al;
          px[k * 4 + j] = f2 < 0 ? 0 : f2 > 255 ? 255 : f2;
        }
      }
      px[k * 4 + 3] = Math.round(al * 255);
      if (al > 0.1) { if (x < minX) minX = x; if (x > maxX) maxX = x; if (y < minY) minY = y; if (y > maxY) maxY = y; }
    }
    if (maxX < 0) return { canvas: null, boite: null, part: 0 };
    cx.putImageData(img, 0, 0);

    // 8. Recadrage serré + marge, mise à la taille de sortie.
    var bw = maxX - minX + 1, bh = maxY - minY + 1, m = Math.round(Math.max(bw, bh) * r.marge);
    var X0 = Math.max(0, minX - m), Y0 = Math.max(0, minY - m), X1 = Math.min(w, maxX + 1 + m), Y1 = Math.min(h, maxY + 1 + m);
    var es = Math.min(1, r.sortie / Math.max(X1 - X0, Y1 - Y0));
    var out = document.createElement('canvas');
    out.width = Math.round((X1 - X0) * es); out.height = Math.round((Y1 - Y0) * es);
    var ox = out.getContext('2d');
    ox.imageSmoothingQuality = 'high';
    ox.drawImage(cv, X0, Y0, X1 - X0, Y1 - Y0, 0, 0, out.width, out.height);
    return { canvas: out, boite: [X0 / w, Y0 / h, (X1 - X0) / w, (Y1 - Y0) / h], part: objet / n };
  };
})();
