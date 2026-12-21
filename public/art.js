// =====================================================================
//  LIVE TEXT — the ART version: open with ?art (needs common.js and web.js, loaded first).
//
//  Black on white. The screen is drawn exactly as the web version draws it, and the whole
//  canvas is then turned negative by one line of CSS (filter: invert(1), in index.html).
//  So the responses arrive, stretch, fade and join up exactly as they do on the live
//  version, with the same type, sizes, timings and distortion. The only difference in
//  them is the colour: black on white instead of white on black.
//
//  What this file adds:
//    the CPT lockup in the middle of the screen: C, P and T in heavy smooth strokes,
//    the T's long top bar holding the question menu (arrow at its far left), the question
//    and its "Inspired by" lines; the QR code in the corner under the bar, right of the
//    T's stem; and a heavy hand-drawn outline hugging all of it, with the name stacked
//    in capitals underneath.
//    Responses land anywhere around the lockup, on every side, never on it.
//
//  Because the canvas is inverted, everything here is drawn in the opposite colour:
//  white here shows as black on screen.
// =====================================================================

const ART = {
  S: 46,          // stroke width of the letters and the outline
  R: 124,         // the C's outer radius (the letters are 2R tall)
  GAP: 34,        // space between letters
  BAR_W: 760,     // how long the T's top bar runs
  PAD_V: 18,      // space above and below the question inside the bar
  OUT: 45,        // distance from a letter's edge to the middle of the outline
  QR: 150,        // QR code size
  NAME_SIZE: 34,  // the stacked name under the outline
  NAME: ['THE CORPORATION', 'FOR PUBLIC', 'TECHNOLOGY'],
  WOBBLE: 5       // how uneven the outline is, in pixels
};

// ---- where everything sits, worked out from the frame size and the question's height ----
function artGeo() {
  const { S, R, GAP, BAR_W, PAD_V, OUT, QR } = ART;
  const CH = 2 * R;
  // horizontal layout, with the C's left edge at 0
  const Cx = R;
  const pStemL = 2 * R + GAP, pStemR = pStemL + S;
  const BH = 0.8 * CH, BR = BH / 2, ext = 36;
  const bowlCx = pStemR + ext, bowlRight = bowlCx + BR;
  const tx = bowlRight + GAP, stemL = tx + 40, stemR = stemL + S;
  const barRight = tx + BAR_W;
  const qrLeft = stemR + 130;
  // vertical layout, with the letters' top at 0
  const qs = (typeof qSize === 'number' && qSize) ? qSize : 30;
  const barBottom = 1.55 * S;
  const barH = Math.max(1.55 * S, (typeof HEADER_H === 'number' ? HEADER_H : 120) + 2 * PAD_V);
  const barTop = barBottom - barH;
  const qrTop = barBottom + 26;
  const labelBottom = qrTop + QR + 10 + 2 * INSPIRED_SIZE * 1.35 + 14;
  const baseline = CH;
  const lowest = Math.max(baseline, labelBottom);
  const outTop = barTop - OUT - S / 2, outBottom = lowest + OUT + S / 2;
  const nameTop = outBottom + 30, nameH = ART.NAME.length * ART.NAME_SIZE * 1.0;
  const left = -OUT - S / 2, right = barRight + OUT + S / 2;
  // centre the whole thing in the frame
  const ox = Math.round((W - (right - left)) / 2 - left);
  const oy = Math.round((H - (nameTop + nameH - outTop)) / 2 - outTop);
  return {
    ox, oy, S, R, CH, Cx, cy: R, pStemL, pStemR, BH, BR, bowlCx, bowlRight, tx, stemL, stemR,
    barTop, barBottom, barRight, qrLeft, qrTop, labelBottom, baseline, lowest,
    nameTop, qs,
    // the question's origin, shifted from where common.js draws it (TOP_X, TOP_Y) into the bar
    qx: tx + 20 + qs * 1.15, qy: barTop + PAD_V,
    zone: { x: ox + left - 10, y: oy + outTop - 10, w: right - left + 20, h: nameTop + nameH - outTop + 20 }
  };
}

// how wide the question may run: from just after the menu arrow to the end of the bar
window.qRoom = function () {
  const g = artGeo();
  return g.barRight - 24 - g.qx;
};

// one size for every question, a little smaller than the web version, so it sits in the bar
window.questionSize = function () {
  if (sharedSize) return sharedSize;
  const keep = Q;
  sharedSize = Q_MIN;
  for (let size = 36; size >= 24; size -= 2) {
    if (QUESTIONS.every(q => { Q = q; return layoutLines(size).length <= Q_LINES; })) { sharedSize = size; break; }
  }
  QR_SIZE = ART.QR;
  TALLEST_H = max(...QUESTIONS.map(q => { Q = q; return blockHeight(layoutLines(sharedSize).length, sharedSize); }));
  Q = keep;
  setFilmWindow();
  return sharedSize;
};

// the field: black here, so white on screen
window.drawField = function () {
  drawingContext.fillStyle = '#000';
  drawingContext.fillRect(0, 0, W, H);
};

// ---- the outline: a smooth closed curve through points around the letters ----
function artOutlinePoints(g) {
  const o = ART.OUT, Rc = g.R + o;
  const onC = deg => [g.Cx + Rc * Math.cos(deg * Math.PI / 180), g.cy + Rc * Math.sin(deg * Math.PI / 180)];
  const qrR = g.qrLeft + ART.QR;
  const pts = [
    onC(180), onC(210), onC(240), onC(270),            // around the C's left and top
    [g.pStemL + 10, -o],                               // over the P
    [g.tx - o * 0.4, g.barTop - o * 0.4],             // up the left end of the bar
    [g.barRight - 30, g.barTop - o],                   // along the top of the bar
    [g.barRight + o, g.barTop + 30], [g.barRight + o, g.barBottom - 20],
    [g.barRight - 30, g.barBottom + o],                // back in under the bar
    [qrR + o + 10, g.barBottom + o],
    [qrR + o, g.labelBottom - 20],                     // down the QR code's right side
    [qrR - 20, g.lowest + o], [g.stemR + 10, g.lowest + o],   // under the QR code
    [g.stemL + g.S / 2, g.lowest + o],                 // under the T's stem
    [g.stemL - o * 0.7, g.baseline + o * 0.4],
    [(g.pStemR + g.stemL) / 2, g.BH + o],              // up into the gap under the P's bowl
    [g.pStemR + o * 0.7, g.baseline + o * 0.4],
    [g.pStemL + g.S / 2, g.baseline + o],              // under the P's stem
    onC(90), onC(120), onC(150)                        // around the C's bottom
  ];
  // a little unevenness, the same every frame
  return pts.map(([x, y], i) => [x + ART.WOBBLE * Math.sin(i * 2.3), y + ART.WOBBLE * Math.cos(i * 1.7)]);
}

function artCurve(ctx, pts) {
  // Catmull-Rom through the points, as Bézier curves, closed
  const n = pts.length, p = i => pts[(i + n) % n];
  ctx.moveTo(p(0)[0], p(0)[1]);
  for (let i = 0; i < n; i++) {
    const p0 = p(i - 1), p1 = p(i), p2 = p(i + 1), p3 = p(i + 2);
    ctx.bezierCurveTo(p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6,
                      p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6, p2[0], p2[1]);
  }
  ctx.closePath();
}

// ---- the letters, the outline and the name (the bar itself is drawn in drawQuestion below) ----
function drawLockup(g) {
  const ctx = drawingContext, { S, R } = g;
  const outline = artOutlinePoints(g);
  ctx.save();
  ctx.translate(g.ox, g.oy);
  ctx.font = '500 ' + ART.NAME_SIZE + 'px ' + WEB_FONT;
  const nameW = Math.max(...ART.NAME.map(l => ctx.measureText(l).width));
  // inside the outline, and behind the name, the field is laid again first, so the faint
  // threads between responses pass behind the lockup instead of across it
  ctx.fillStyle = '#000';
  ctx.beginPath();
  artCurve(ctx, outline);
  ctx.fill();
  ctx.fillRect(6, g.nameTop - 8, nameW + 20, ART.NAME.length * ART.NAME_SIZE + 16);
  ctx.fillStyle = '#fff';
  // C: a thick ring, open on the right
  ctx.beginPath();
  const a0 = 42 * Math.PI / 180, a1 = 318 * Math.PI / 180;
  ctx.arc(g.Cx, g.cy, R, a0, a1, false);
  ctx.arc(g.Cx, g.cy, R - S, a1, a0, true);
  ctx.closePath();
  ctx.fill();
  // P: stem and bowl, with the bowl's hole cut out
  ctx.beginPath();
  ctx.moveTo(g.pStemL, 0);
  ctx.lineTo(g.bowlCx, 0);
  ctx.arc(g.bowlCx, g.BR, g.BR, -Math.PI / 2, Math.PI / 2, false);
  ctx.lineTo(g.pStemR, g.BH);
  ctx.lineTo(g.pStemR, g.CH);
  ctx.lineTo(g.pStemL, g.CH);
  ctx.closePath();
  ctx.moveTo(g.pStemR, S);
  ctx.lineTo(g.bowlCx, S);
  ctx.arc(g.bowlCx, g.BR, g.BR - S, -Math.PI / 2, Math.PI / 2, false);
  ctx.lineTo(g.pStemR, g.BH - S);
  ctx.closePath();
  ctx.fill('evenodd');
  // T's stem (its bar is drawn with the question)
  ctx.fillRect(g.stemL, g.barBottom - 1, S, g.CH - g.barBottom + 1);
  // the outline
  ctx.beginPath();
  artCurve(ctx, outline);
  ctx.lineWidth = S;
  ctx.lineJoin = 'round';
  ctx.strokeStyle = '#fff';
  ctx.stroke();
  // the name, stacked in capitals under the outline
  ctx.textBaseline = 'alphabetic';
  ART.NAME.forEach((line, i) => ctx.fillText(line, 16, g.nameTop + ART.NAME_SIZE * 0.82 + i * ART.NAME_SIZE));
  ctx.restore();
}

// ---- the question, moved into the T's bar ----
// common.js draws the question (and its menu arrow, and "Inspired by") at TOP_X, TOP_Y in
// white on black. Here it's drawn shifted into the bar, then the bar's rectangle is turned
// negative, so the bar shows black on screen with the question white on it, its key
// phrases on white bars, as on the web version.
const drawQuestionWeb = window.drawQuestion;
window.drawQuestion = function (t) {
  const g = artGeo();
  drawLockup(g);
  const ctx = drawingContext;
  ctx.save();
  ctx.beginPath();
  ctx.rect(g.ox + g.tx, g.oy + g.barTop, g.barRight - g.tx, g.barBottom - g.barTop);
  ctx.clip();
  ctx.translate(g.ox + g.qx - TOP_X, g.oy + g.qy - TOP_Y);
  drawQuestionWeb(t);
  ctx.restore();
  ctx.save();
  ctx.globalCompositeOperation = 'difference';
  ctx.fillStyle = '#fff';
  ctx.fillRect(g.ox + g.tx, g.oy + g.barTop, g.barRight - g.tx, g.barBottom - g.barTop);
  ctx.restore();
};

// ---- the QR code, in the corner under the bar ----
const drawQRWeb = window.drawQR;
window.drawQR = function () {
  const g = artGeo();
  push();
  translate(g.ox + g.qrLeft - qrX(), g.oy + g.qrTop - qrY());
  drawQRWeb();
  pop();
};

// ---- the invisible menu button and its list, moved to where the question now is ----
const placeMenuWeb = window.placeMenu;
window.placeMenu = function () {
  const g = artGeo();
  const keep = qBox;
  const dx = g.ox + g.qx - TOP_X, dy = g.oy + g.qy - TOP_Y;
  qBox = { x: keep.x + dx, y: keep.y + dy, w: Math.min(keep.w, g.barRight - g.tx), h: keep.h };
  placeMenuWeb();
  qBox = keep;
  const r = document.querySelector('canvas').getBoundingClientRect(), s = r.width / W;
  menuList.style.left = (r.left + scrollX + (g.ox + g.tx) * s) + 'px';
  menuList.style.width = ((g.barRight - g.tx) * s) + 'px';
};

// ---- where the next response lands: anywhere on screen, around the lockup, never on it ----
window.place = function (w, h) {
  const g = artGeo();
  const taken = items.map(b => ({ x: b.x, y: b.y, w: b.w, h: b.h + DATE_SIZE + 10 }));
  const area = { left: 30, right: W - 30, top: 24, bottom: H - 24 };
  const spots = [];
  for (let k = 0; k < 160; k++) {
    const c = { x: random(area.left, area.right - w), y: random(area.top, area.bottom - h), w, h };
    if (overlaps(c, g.zone, 16) || overlaps(c, BUTTON_ZONE) || taken.some(o => overlaps(c, o, GAP))) continue;
    if (showVideo && overlaps(c, FILM_ZONE, 10)) continue;
    const cx = c.x + w / 2, cy = c.y + h / 2;
    c.gap = taken.length ? min(...taken.map(o => dist(cx, cy, o.x + o.w / 2, o.y + o.h / 2))) : 1;
    spots.push(c);
  }
  if (!spots.length) return null;
  const roomiest = max(...spots.map(c => c.gap));
  return random(spots.filter(c => c.gap >= roomiest * SPREAD));
};
