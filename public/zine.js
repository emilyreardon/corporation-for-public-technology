// =====================================================================
//  THE ZINE — made on the phone (or any browser) when someone taps "Download the zine".
//
//  A letter-size, landscape PDF with two parts:
//    for reading on a phone (first)  each panel of side 1 as its own page, in reading order,
//            the right way up, then side 2 as one page. A phone shows one at a time.
//    for printing (last two pages)   side 1 and side 2, set to print two-sided. The print
//            dialog starts on just these two pages.
//  side 1  eight panels drawn from public/zine-content.js, the zine's words. Change the words
//          there; this file lays them out. Each panel is drawn upright on its own, then placed
//          on the sheet, turned upside down where the fold needs it.
//  side 2  made fresh each time: every response to the question, newest first, as one wall
//          of text, each starting with a heart. Over it, in black bars, the question and the
//          date; and a white "your panel" box for the reader to add to.
//
//  It's built entirely in the browser with pdf-lib (public/lib/pdf-lib.min.js, MIT license),
//  so no outside service is involved and the server only sends the responses it already shows.
// =====================================================================

const ZINE = {
  page: [792, 612],               // letter, landscape, in points (72 to an inch)
  wall: { left: 52, right: 22, top: 30, bottom: 22 },   // margins of the wall of responses
  wallMax: 60, wallMin: 6,        // the wall's type size: as large as fills the page (up to wallMax), down to wallMin when there are many responses
  leading: 1.22,                  // line spacing, as a multiple of the type size
  title: { x: 36, top: 86, width: 300, size: 22 },      // the black bars with the question
  panel: { x: 26, top: 335, width: 176, size: 9 },      // the white "your panel" box, to the bottom edge
  panelText: ['Your panel: ', 'Add your idea here. Then copy the whole zine and pass it on.'],
  // side 1's type styles: size in points, line spacing, and whether the words sit on black bars
  margin: 14,
  doodles: false,                 // the passed-note look on panels 2 to 8: marker boxes and hearts (false: plain black bars)
  styles: {
    title:   { size: 16, leading: 1.25, bar: true },
    heading: { size: 11, leading: 1.3, bar: true },
    body:    { size: 9.5, leading: 1.35 },
    small:   { size: 7.5, leading: 1.4 },
    spans:   { size: 6.5, leading: 1.4 },   // the scaled-up chart on page 4
    subtitle:{ size: 7, leading: 1.3 },   // one line under the title, so a little smaller than body
    tiny:    { size: 6.5, leading: 1.35 },
    fine:    { size: 5, leading: 1.35 },   // the cover's smallest lines: the issue number and the note under the subtitle
    edition: { size: 9.5, leading: 1.35, bar: true },   // the cover's question: this issue's title, white on black, like the question in the T's bar on screen
    lockup:  { gap: 6, stroke: 7, max: 7.5, min: 5.5, leading: 1.18 },   // stroke: the letters' weight in points; max/min: the question's type size in the bar          // the CPT letters in their outline, as on the screen's ?art version
    name:    { size: 10, leading: 1.05 },   // the name stacked in capitals under the letters, as on screen
    space:   { gap: 10 },
    qr:      { gap: 8 },
    hearts:  { size: 9, gap: 10 }
  },
  // Side 1's panels, in reading order: column and row (from the top left, 4 across and 2 down,
  // as on a one-sheet, eight-page zine) and whether that panel is printed upside down.
  // Check this against your design once it's in, and change the order if needed.
  panels: [
    { col: 3, row: 1, flip: false },   // 1 front cover
    { col: 3, row: 0, flip: true },    // 2
    { col: 2, row: 0, flip: true },    // 3
    { col: 1, row: 0, flip: true },    // 4
    { col: 0, row: 0, flip: true },    // 5
    { col: 0, row: 1, flip: false },   // 6
    { col: 1, row: 1, flip: false },   // 7
    { col: 2, row: 1, flip: false }    // 8 back cover
  ]
};

// a heart, as a shape (the PDF's built-in fonts have no heart character)
const HEART_PATH = 'M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z';

// the QR code library (public/lib/qrcode.js, MIT license), loaded only when a zine is made
function loadQrLib() {
  if (window.qrcode) return Promise.resolve(window.qrcode);
  return new Promise((ok, fail) => {
    const s = document.createElement('script');
    s.src = '/lib/qrcode.js';
    s.onload = () => ok(window.qrcode);
    s.onerror = fail;
    document.head.appendChild(s);
  });
}
// the QR code's squares, as rows of true (dark) and false (light)
function qrGridFor(make, url) {
  const code = make(0, 'M');
  code.addData(url);
  code.make();
  const n = code.getModuleCount(), grid = [];
  for (let r = 0; r < n; r++) { grid.push([]); for (let c = 0; c < n; c++) grid[r].push(code.isDark(r, c)); }
  return grid;
}

function loadPdfLib() {
  if (window.PDFLib) return Promise.resolve(window.PDFLib);
  return new Promise((ok, fail) => {
    const s = document.createElement('script');
    s.src = '/lib/pdf-lib.min.js';
    s.onload = () => ok(window.PDFLib);
    s.onerror = fail;
    document.head.appendChild(s);
  });
}

// the responses to one question, newest first, with the starting ones from prompt.js last
async function zineResponses(q) {
  const list = await fetch('/api/responses', { cache: 'no-store' }).then(r => r.json());
  const first = QUESTIONS[0].id;
  const mine = list.filter(r => (r.prompt_id || first) === q.id)
    .sort((a, b) => (a.created < b.created ? 1 : -1)).map(r => r.text);
  return mine.concat(q.bank || []);
}

// Three buttons on the phone page, each one tap:
//   Read it  opens the zine one page at a time, filling the screen (read.html; Back returns here)
//   Send it  opens the phone's share sheet (text, AirDrop, email) with the zine and a message
//   Print it opens the print dialog with just the two sides of the sheet. Every print dialog
//            also offers "Save as PDF", so without a printer it saves the zine instead.
// The server makes the zine (see /zine in server.js), with this same file, because phone
// browsers, Firefox above all, won't reliably show a PDF made inside the page. On the phone
// page this file only asks the server for it.
let zineReady = null;                    // set by makeZine, on the server
let zineFetched = null;                  // { id, file, at }: the zine already fetched for Send

const zineToday = () => new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
function zineUrl(q, print) {
  return (print ? '/zine/print' : '/zine') + '?q=' + encodeURIComponent(q.id) + '&date=' + encodeURIComponent(zineToday());
}
const MOBILE = /iPad|iPhone|iPod|Android|Mobi/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

async function fetchZine(q) {
  const r = await fetch(zineUrl(q), { cache: 'no-store' });
  if (!r.ok) throw new Error('zine ' + r.status);
  const name = decodeURIComponent((/filename\*=UTF-8''([^;]+)/.exec(r.headers.get('Content-Disposition') || '') || [])[1] || ZINE_CONTENT.title + '.pdf');
  zineFetched = { id: q.id, file: new File([await r.blob()], name, { type: 'application/pdf' }), at: Date.now() };
  return zineFetched.file;
}
// Called by the phone page once it has loaded, and again when the question changes: the zine
// is fetched in the background, so Send can open the share sheet at once (phones only allow it
// straight after a tap). Skipped on phones set to save data. Older than five minutes: fetched again.
function prepareZine(q) {
  if (navigator.connection && navigator.connection.saveData) return;
  if (zineFetched && zineFetched.id === q.id && Date.now() - zineFetched.at < 5 * 60000) return;
  const go = () => fetchZine(q).catch(() => {});
  if (window.requestIdleCallback) requestIdleCallback(go, { timeout: 2000 }); else setTimeout(go, 800);
}

async function zineAction(q, action, button) {
  const label = button.textContent;
  const url = zineUrl(q, action === 'print');

  // Read: the zine one page at a time, filling the screen, with arrows (read.html)
  if (action === 'read') { location.href = '/read?q=' + encodeURIComponent(q.id); return; }

  if (action === 'print') {
    if (MOBILE) { location.href = url; return; }   // phones: the sheet opens, then Share > Print
    button.textContent = 'Making the zine…';
    const frame = document.createElement('iframe');
    frame.style.cssText = 'position:fixed;width:0;height:0;border:0;opacity:0';
    frame.src = url;
    frame.onload = () => {
      button.textContent = label;
      try { frame.contentWindow.focus(); frame.contentWindow.print(); }
      catch (e) { location.href = url; }   // couldn't print from the frame: open it to print
    };
    document.body.appendChild(frame);
    setTimeout(() => frame.remove(), 10 * 60000);
    return;
  }

  // Send
  const fresh = zineFetched && zineFetched.id === q.id && Date.now() - zineFetched.at < 5 * 60000;
  let file = fresh ? zineFetched.file : null;
  if (!file) {
    button.textContent = 'Making the zine…';
    try { file = await fetchZine(q); } catch (e) { file = null; }
    button.textContent = label;
  }
  const link = new URL(zineUrl(q), location.href).href;
  try {
    if (file && navigator.canShare && navigator.canShare({ files: [file] })) {
      await navigator.share({ files: [file], text: ZINE_CONTENT.message });
    } else if (navigator.share) {
      // browsers that can't share a file (Firefox on Android, some others) share a link to it
      await navigator.share({ title: ZINE_CONTENT.title, text: ZINE_CONTENT.message, url: link });
    } else {
      // no share sheet (most computers): save the zine, to attach anywhere
      const a = document.createElement('a');
      a.href = url; a.download = file ? file.name : '';
      document.body.appendChild(a); a.click(); a.remove();
    }
  } catch (e) {
    // the share sheet only opens straight after a tap; if fetching took too long, one more tap
    // opens it (the zine is ready by then). Closing the sheet on purpose also lands here: fine.
    if (e.name === 'NotAllowedError') button.textContent = '♥ Tap again to send';
  }
}

// Draws one line of words and hearts. Words between hearts are drawn as one string, not word
// by word: the PDF's Helvetica isn't embedded, so a reader without Helvetica swaps in a font
// with different widths, and word-by-word placement would leave uneven gaps.
function drawLine(pg, line, left, base, size, ink, font, bold) {
  let run = null;
  // words marked **bold** in zine-content.js are drawn in Helvetica Bold, as their own run
  const flush = () => { if (run) pg.drawText(run.text, { x: left + run.x, y: base, size, font: run.bold && bold ? bold : font, color: ink }); run = null; };
  line.forEach(t => {
    if (t.heart) { flush(); pg.drawSvgPath(HEART_PATH, { x: left + t.x, y: base + size * 0.82, scale: size * 0.034, color: ink }); }
    else if (run && !!run.bold === !!t.bold) run.text += ' ' + t.w;
    else { flush(); run = { x: t.x, text: t.w, bold: t.bold }; }
  });
  flush();
}

// The same, with the line stretched to `width`: the extra space is shared between the gaps,
// so the words fill the line edge to edge (justified). Spaces inside a run of words widen
// through the PDF's word spacing, which holds even when a reader swaps in a different font.
function drawLineJustified(pg, line, left, base, size, ink, font, width) {
  const n = line.length, end = n ? line[n - 1].x + line[n - 1].width : 0;
  const e = n > 1 ? Math.max(0, width - end) / (n - 1) : 0;
  const { setWordSpacing } = PDFLib;
  let run = null;
  const flush = () => {
    if (!run) return;
    pg.pushOperators(setWordSpacing(e));
    pg.drawText(run.text, { x: left + run.x, y: base, size, font, color: ink });
    pg.pushOperators(setWordSpacing(0));
    run = null;
  };
  line.forEach((t, k) => {
    const x = t.x + k * e;
    if (t.heart) { flush(); pg.drawSvgPath(HEART_PATH, { x: left + x, y: base + size * 0.82, scale: size * 0.034, color: ink }); }
    else if (run) run.text += ' ' + t.w;
    else run = { x, text: t.w };
  });
  flush();
}

// Draws one panel's blocks, top to bottom, on an upright page the size of one panel.
// Words wrap to the panel's width; a lone ♥ becomes a heart shape (the built-in fonts have none).
// The site's stretched type, still. On the screen a letter is cut through its middle and the thin
// slice at the cut is drawn long, a slab that leans. Here a few letters in each title on black bars
// do the same: a slice just above the baseline is pulled down and to the left, at the screen's
// slant, as a black slab out of the bar, crossing whatever is below it. The phone pages
// (read.html) pull the same letters, chosen by pickPulls, so the two match.
const PULL = {
  on: false,             // OFF for now (Dec 2026): the slabs read as confusing. true brings them back, in the PDF and on the phone pages
  slant: 0.55,           // how far a slab leans: across, per point down (the screen's SLANT)
  at: 0.2,               // where the letter is cut, as a share of the type size above the baseline
  heading: { count: 2, length: 30 },   // panel titles: letters pulled, and their slabs' length in points
  title:   { count: 2, length: 46 },   // the cover title
  question:{ count: 2, length: 130 },  // each line of the question on the back
  edition: { count: 2, length: 24, always: true }   // the cover's question: stretched even while `on` is false
};
// which letters of a line to pull: up to `count`, spread along it, the same every time for the
// same words. Returns [{ i: position in the text, len: length multiplier }]
function pickPulls(text, count) {
  const spots = [];
  [...text].forEach((ch, i) => { if (/[A-Za-z]/.test(ch)) spots.push(i); });
  if (!spots.length) return [];
  let h = 7; for (const ch of text) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const picks = [];
  for (let k = 0; k < count; k++) {
    const share = (k + 0.3 + ((h >>> (k * 4)) % 5) * 0.08) / count;
    const i = spots[Math.min(spots.length - 1, Math.floor(share * spots.length))];
    if (!picks.some(p => p.i === i)) picks.push({ i, len: [1, 0.7, 1.35][(h >>> (k * 2 + 1)) % 3] });
  }
  return picks;
}
// draws one pulled letter's slab: the slice of `ch` at the cut, stretched `length` points down
function drawPull(pg, font, ch, x, base, size, length, rgb) {
  const { pushGraphicsState, popGraphicsState, concatTransformationMatrix, rectangle, clip, endPath } = PDFLib;
  const yc = base + size * PULL.at, thin = size * 0.1, k = length / thin, f = yc - length - k * yc, sh = PULL.slant;
  // stretches the thin slice [yc, yc + thin] to [yc - length, yc], leaning as it goes down
  pg.pushOperators(pushGraphicsState(), concatTransformationMatrix(1, 0, sh * k, k, sh * (f - yc), f),
    rectangle(x - 0.5, yc, font.widthOfTextAtSize(ch, size) + 1, thin), clip(), endPath());
  pg.drawText(ch, { x, y: base, size, font, color: rgb(0, 0, 0) });
  pg.pushOperators(popGraphicsState());
}
// pulls letters of one line of white-on-black words, drawn starting at `left`
function pullLine(pg, font, text, left, base, size, opts, rgb) {
  if (!PULL.on && !opts.always) return;
  pickPulls(text, opts.count).forEach(p => {
    drawPull(pg, font, text[p.i], left + font.widthOfTextAtSize(text.slice(0, p.i), size), base, size, opts.length * p.len, rgb);
  });
}


// ---------------------------------------------------------------------
//  THE PASSED-NOTE LOOK: headings in a hand-drawn marker box, a heart doodled in the corner,
//  and a string of hearts in the panel's empty space. All black ink, so it photocopies.
//  The wobbles come from a seeded random number: the same copy always draws the same way,
//  and a copy made on another day, or of another question, draws a little differently.
// ---------------------------------------------------------------------
function seededRandom(text) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 16777619); }
  return () => { h += 0x6D2B79F5; let t = h; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const wiggle = (rnd, amount) => (rnd() - 0.5) * 2 * amount;
// a loose rectangle, its corners overshooting a little, like a quick marker line (SVG coordinates: y goes down)
function markerBoxPath(rnd, x0, y0, w, h) {
  const j = 1.4, o = 2.2;
  const p = [[x0 - o + wiggle(rnd, 1), y0 + wiggle(rnd, j)], [x0 + w + wiggle(rnd, j), y0 + wiggle(rnd, j)],
             [x0 + w + wiggle(rnd, j), y0 + h + wiggle(rnd, j)], [x0 + wiggle(rnd, j), y0 + h + wiggle(rnd, j)], [x0 + wiggle(rnd, j), y0 - o]];
  let d = 'M' + p[0][0].toFixed(2) + ' ' + p[0][1].toFixed(2);
  for (let i = 1; i < p.length; i++) {
    const mx = (p[i - 1][0] + p[i][0]) / 2 + wiggle(rnd, j), my = (p[i - 1][1] + p[i][1]) / 2 + wiggle(rnd, j);
    d += ' Q' + mx.toFixed(2) + ' ' + my.toFixed(2) + ' ' + p[i][0].toFixed(2) + ' ' + p[i][1].toFixed(2);
  }
  return d;
}
// one heart, outlined or filled, centered on (cx, cy) in the panel's own coordinates
function doodleHeart(pg, rgb, cx, cy, size, filled, turn) {
  const scale = size / 20;   // HEART_PATH is about 20 units wide
  const opts = { x: cx - 12 * scale, y: cy + 12 * scale, scale, rotate: PDFLib.degrees(turn || 0) };
  if (filled) opts.color = rgb(0, 0, 0); else { opts.borderColor = rgb(0, 0, 0); opts.borderWidth = 1 / scale; }
  pg.drawSvgPath(HEART_PATH, opts);
}
// a string of hearts across the panel, hanging from a wavy line, like bunting
function heartString(pg, rgb, rnd, left, width, y) {
  const n = Math.max(4, Math.round(width / 24)), step = width / n, sag = 5 + rnd() * 3;
  let d = 'M0 0';
  for (let k = 0; k < n; k++) {
    const x1 = (k + 0.5) * step, x2 = (k + 1) * step;
    d += ' Q' + x1.toFixed(2) + ' ' + (sag + wiggle(rnd, 1.5)).toFixed(2) + ' ' + x2.toFixed(2) + ' ' + wiggle(rnd, 1).toFixed(2);
  }
  pg.drawSvgPath(d, { x: left, y, borderColor: rgb(0, 0, 0), borderWidth: 0.6 });
  for (let k = 0; k < n; k++)
    doodleHeart(pg, rgb, left + (k + 0.5) * step + wiggle(rnd, 1.5), y - sag / 2 - 5 + wiggle(rnd, 1.5), 6.5 + rnd() * 2.5, k % 2 === 1, wiggle(rnd, 16));
}


// The Corporation's seal: two rings, its name around the edge, "FOR YOU" in the middle,
// inked a little unevenly (a broken ring, a slight turn), different on every copy
function drawStamp(pg, font, rgb, rnd, cx, cy, r) {
  const ink = rgb(0, 0, 0), turn = -8 + wiggle(rnd, 6);
  const gaps = [];
  for (let k = 0; k < 3; k++) gaps.push(20 + rnd() * 60, 1 + rnd() * 3);
  pg.drawCircle({ x: cx, y: cy, size: r, borderColor: ink, borderWidth: Math.max(1, r * 0.045), borderDashArray: gaps });
  pg.drawCircle({ x: cx, y: cy, size: r * 0.68, borderColor: ink, borderWidth: Math.max(0.5, r * 0.016) });
  const words = 'CORPORATION FOR PUBLIC TECHNOLOGY ♥ EST. 2026 ♥ ', size = r * 0.16, rr = r * 0.82;
  // letters spaced evenly around the ring, each turned to face outward
  const chars = [...words], n = chars.length;
  chars.forEach((ch, i) => {
    const a = (90 + turn - i * 360 / n) * Math.PI / 180, x = cx + rr * Math.cos(a), y = cy + rr * Math.sin(a);
    const rot = (90 + turn - i * 360 / n) - 90;
    if (ch === '♥') {
      pg.drawSvgPath(HEART_PATH, { x: x - size * 0.4, y: y + size * 0.4, scale: size * 0.034, color: ink, rotate: PDFLib.degrees(rot) });
    } else if (ch !== ' ') {
      const w = font.widthOfTextAtSize(ch, size), c = Math.cos(rot * Math.PI / 180), s = Math.sin(rot * Math.PI / 180);
      pg.drawText(ch, { x: x - (w / 2) * c + (size * 0.35) * s, y: y - (w / 2) * s - (size * 0.35) * c, size, font, color: ink, rotate: PDFLib.degrees(rot) });
    }
  });
  const mid = 'FOR YOU', ms = r * 0.22, mw = font.widthOfTextAtSize(mid, ms), c = Math.cos(turn * Math.PI / 180), s = Math.sin(turn * Math.PI / 180);
  pg.drawText(mid, { x: cx - (mw / 2) * c + (ms * 0.35) * s, y: cy - (mw / 2) * s - (ms * 0.35) * c, size: ms, font, color: ink, rotate: PDFLib.degrees(turn) });
}
// a timeline: dots in order along a line, each year under its dot and a word or two over it
function drawTimeline(pg, font, rgb, left, width, base, events, size) {
  const ink = rgb(0, 0, 0), step = width / (events.length - 1);
  pg.drawLine({ start: { x: left, y: base }, end: { x: left + width, y: base }, thickness: 0.8, color: ink });
  events.forEach(([year, label], i) => {
    const x = left + i * step;
    pg.drawCircle({ x, y: base, size: 2.2, color: ink });
    const yw = font.widthOfTextAtSize(String(year), size);
    pg.drawText(String(year), { x: Math.min(Math.max(x - yw / 2, left - 2), left + width - yw + 2), y: base - size - 3, size, font, color: ink });
    const lw = font.widthOfTextAtSize(label, size * 0.85);
    pg.drawText(label, { x: Math.min(Math.max(x - lw / 2, left - 2), left + width - lw + 2), y: base + (i % 2 ? 11.5 : 4.5), size: size * 0.85, font, color: ink });   // labels in two staggered rows, so neighbors don't collide
  });
}


// "The binary is always false": rows of 1s and 0s fill the empty space, opening in the middle
// around a word. The bits spell out a message in computer code (8 bits a letter), for anyone who decodes it.
function drawBinaryGap(pg, rgb, left, width, topY, bottomY, message, word, wordFont) {
  const mono = pg.doc.embedStandardFont(PDFLib.StandardFonts.Courier), size = 7, step = size * 0.82, lead = 11;
  let bits = '';
  for (const ch of message) bits += ch.charCodeAt(0).toString(2).padStart(8, '0');
  let rows = Math.floor((topY - bottomY) / lead);
  if (rows % 2 === 0) rows--;   // an odd number of rows, so the word sits on the middle one
  if (rows < 3) return;
  const mid = (rows - 1) / 2, cx = left + width / 2, wordSize = 8.5;
  const wordW = wordFont.widthOfTextAtSize(word, wordSize), widest = wordW / 2 + 10;
  let k = 0;
  for (let r = 0; r < rows; r++) {
    const y = topY - lead * (r + 1) + 3, half = Math.max(0, widest * (1 - Math.abs(r - mid) / (mid + 0.8)));
    for (let x = left; x <= left + width - step; x += step) {
      if (Math.abs(x + step / 2 - cx) < half) continue;   // the opening
      pg.drawText(bits[k++ % bits.length], { x, y, size, font: mono, color: rgb(0, 0, 0) });
    }
  }
  pg.drawText(word, { x: cx - wordW / 2, y: topY - lead * (mid + 1) + 3, size: wordSize, font: wordFont, color: rgb(0, 0, 0) });
}


// "Local experiment, then scaled up": one row per public system, a dot for its first local
// experiment and a dot for when it spread, joined by a line, all on one shared run of years
function drawSpans(pg, font, rgb, left, width, topY, rows, size, from, to) {
  const ink = rgb(0, 0, 0), labelW = 50, yearsW = 40, x0 = left + labelW, x1 = left + width - yearsW;
  const at = y => x0 + (y - from) / (to - from) * (x1 - x0), lead = size * 1.9;
  rows.forEach(([label, first, wider], i) => {
    const y = topY - (i + 1) * lead;
    pg.drawText(label, { x: left, y, size, font, color: ink });
    pg.drawLine({ start: { x: x0, y: y + size * 0.35 }, end: { x: x1, y: y + size * 0.35 }, thickness: 0.3, color: rgb(0.6, 0.6, 0.6) });
    pg.drawLine({ start: { x: at(first), y: y + size * 0.35 }, end: { x: at(wider), y: y + size * 0.35 }, thickness: 1.4, color: ink });
    pg.drawCircle({ x: at(first), y: y + size * 0.35, size: 1.7, borderColor: ink, borderWidth: 0.8, color: rgb(1, 1, 1) });   // the local experiment: open
    pg.drawCircle({ x: at(wider), y: y + size * 0.35, size: 1.9, color: ink });                                               // scaled up: filled
    const yrs = first + '–' + wider;
    pg.drawText(yrs, { x: left + width - font.widthOfTextAtSize(yrs, size), y, size, font, color: ink });
  });
  const yAxis = topY - rows.length * lead - size * 1.4;
  [from, 1800, 1900, to].forEach(v => {
    const t = String(v), w = font.widthOfTextAtSize(t, size * 0.8);
    pg.drawText(t, { x: Math.min(Math.max(at(v) - w / 2, x0 - 2), x1 - w + 2), y: yAxis, size: size * 0.8, font, color: rgb(0.35, 0.35, 0.35) });
  });
}

// ---------------------------------------------------------------------
//  THE LOCKUP's proportions, in the same units as on screen (public/art.js): stroke, the C's
//  radius, the gap between letters, the outline's distance from them, and its wobble.
//  The cover draws it (coverLockup, in drawPanel), scaled so the stroke is ZINE.styles.lockup.stroke.
// ---------------------------------------------------------------------
const LOCKUP = { S: 46, R: 124, GAP: 34, OUT: 45, BAR: 200, WOBBLE: 3 };
function drawPanel(pg, panel, font, clean, rgb, ctx) {
  const rnd = seededRandom((ctx.date || '') + '|' + (ctx.question || '') + '|' + (panel.blocks && panel.blocks[0] ? panel.blocks[0].text : ''));
  const doodles = ZINE.doodles && !(panel.blocks || []).some(b => b.style === 'title');   // the cover keeps its black masthead
  let headRight = null;
  const { width: pw, height: ph } = pg.getSize(), m = ZINE.margin, maxW = pw - 2 * m;
  pg.drawRectangle({ x: 0, y: 0, width: pw, height: ph, color: rgb(1, 1, 1) });
  const sealR = panel.stamp || 0, narrowUntil = sealR ? m + 2 * sealR + 4 : 0;
  const widthAt = top => (top !== undefined && top < narrowUntil) ? maxW - 2 * sealR - 8 : maxW;   // lines beside the seal stop short of it
  const widthOf = (b, top) => b.beside ? maxW - b.beside : widthAt(top);   // `beside`: room kept on the right, for the code in the corner
  const wrap = (text, size, lineW = maxW) => {
    const lines = [[]];
    let x = 0, inBold = false;
    const wrapW = lineW;
    text.split(/\s+/).filter(Boolean).forEach(raw => {
      // **bold**: the stars come off, and the words between them are measured in the bold font
      if (raw.startsWith('**')) { inBold = true; raw = raw.slice(2); }
      const bold = inBold && !!ctx.bold;
      if (raw.endsWith('**')) { inBold = false; raw = raw.slice(0, -2); }
      if (!raw) return;
      const heart = raw === '\u2665', w = heart ? size * 0.85 : (bold ? ctx.bold : font).widthOfTextAtSize(clean(raw), size);
      const gap = x > 0 ? font.widthOfTextAtSize(' ', size) : 0;
      if (x + gap + w > wrapW && x > 0) { lines.push([]); x = 0; }
      const lx = x + (x > 0 ? font.widthOfTextAtSize(' ', size) : 0);
      lines[lines.length - 1].push({ heart, bold, w: heart ? '' : clean(raw), x: lx, width: w });
      x = lx + w;
    });
    return lines;
  };
  const fill = t => (t || '').replace(/\{date\}/g, ctx.date).replace(/\{question\}/g, ctx.question || '').replace(/\{series\}/g, ctx.series || '');
  const styleOf = b => { const st = ZINE.styles[b.style] || ZINE.styles.body; return b.fit ? { ...st, size: b.fit } : st; };
  // The cover's lockup: the T's top bar runs the width of the panel and holds this copy's
  // question in white; C and P sit under the bar, left of the T's stem; a smooth hand-drawn
  // outline of the same weight wraps it all, as on the screen. Without yTop it only measures.
  const coverLockup = (b, yTop) => {
    const st = ZINE.styles.lockup, S = st.stroke, k = S / LOCKUP.S;
    const R = LOCKUP.R * k, GAP = LOCKUP.GAP * k, o = LOCKUP.OUT * k, pad = S * 0.55;
    const cl = o + S / 2 + 10 * k, ct = o + S / 2;                  // where the letters start, inside the outline
    // the bar's length: to the panel's edge, less the outline's round end (which depends on the bar's height)
    const cr = maxW - S / 2 - o - 10 * k;                             // the bar runs to the panel's edge, less the outline
    let size, lines;
    for (size = st.max; size >= st.min; size -= 0.25) {
      lines = wrap(fill(b.text), size, cr - cl - 2 * pad);
      if (lines.length <= 3) break;
    }
    const barH = Math.max(S, lines.length * size * st.leading + 2 * pad);
    const Ctop = ct + barH + GAP, cy = Ctop + R, Cx = cl + R, B = Ctop + 2 * R;
    const pStemL = cl + 2 * R + GAP, pStemR = pStemL + S, BH = 0.8 * 2 * R, BR = BH / 2, bowlCx = pStemR + 36 * k;
    const stemL = bowlCx + BR + GAP, stemR = stemL + S;
    const height = B + o + 6 * k + S / 2;
    if (yTop === undefined) return { height };
    const ink = rgb(0, 0, 0);
    const at = { x: m, y: yTop };
    const r2 = v => Math.round(v * 100) / 100;
    const arcPts = (cx, cy0, r, a0, a1, steps) => {
      const out = [];
      for (let i = 0; i <= steps; i++) { const a = a0 + (a1 - a0) * i / steps; out.push([cx + r * Math.cos(a), cy0 + r * Math.sin(a)]); }
      return out;
    };
    const poly = list => 'M' + list.map(([px, py]) => r2(px) + ' ' + r2(py)).join(' L') + ' Z';
    // C
    const a0 = 42 * Math.PI / 180, a1 = 318 * Math.PI / 180;
    pg.drawSvgPath(poly(arcPts(Cx, cy, R, a0, a1, 64).concat(arcPts(Cx, cy, R - S, a1, a0, 64))), { ...at, color: ink });
    // P, then its hole in white
    pg.drawSvgPath(poly([[pStemL, Ctop], [bowlCx, Ctop], ...arcPts(bowlCx, Ctop + BR, BR, -Math.PI / 2, Math.PI / 2, 40),
      [pStemR, Ctop + BH], [pStemR, B], [pStemL, B]]), { ...at, color: ink });
    pg.drawSvgPath(poly([[pStemR, Ctop + S], [bowlCx, Ctop + S], ...arcPts(bowlCx, Ctop + BR, BR - S, -Math.PI / 2, Math.PI / 2, 40),
      [pStemR, Ctop + BH - S]]), { ...at, color: rgb(1, 1, 1) });
    // T: the bar across the top, and the stem down from it
    pg.drawSvgPath(poly([[cl, ct], [cr, ct], [cr, ct + barH], [cl, ct + barH]]), { ...at, color: ink });
    pg.drawSvgPath(poly([[stemL, ct + barH - 0.5], [stemR, ct + barH - 0.5], [stemR, B], [stemL, B]]), { ...at, color: ink });
    // the question, white in the bar
    const lh = size * st.leading, textH = lines.length * lh;
    lines.forEach((line, i) => {
      const base = yTop - (ct + (barH - textH) / 2 + (i + 1) * lh - (lh - size) / 2 - size * 0.12);
      drawLine(pg, line, m + cl + pad, base, size, rgb(1, 1, 1), font, ctx.bold);
    });
    // a short note (the issue number), in the fine size, right of the T's stem, just under the bar's outline
    if (b.note) {
      const ns = ZINE.styles.fine.size, nx = stemR + o + S + 6 * k, ny = ct + barH + o + S / 2 + ns + 3;   // just outside the outline
      pg.drawText(clean(fill(b.note)), { x: m + nx, y: yTop - ny, size: ns, font, color: ink });
    }
    // the outline: points round the shapes, evenly spaced, smoothed, with a slow wobble
    const Rc = R + o + 10 * k;
    const onC = d => [Cx + Rc * Math.cos(d * Math.PI / 180), cy + Rc * Math.sin(d * Math.PI / 180)];
    const pts = [
      onC(180), [Cx - Rc, ct + barH / 2], [cl + 8 * k, ct - o], [cr + o, ct - o],   // up the left, along the top
      [cr + o, ct + barH + o], [stemR + o, ct + barH + o],                            // down the bar's end, back under it
      [stemR + o + 6 * k, B - 20 * k], [stemR + o * 0.9, B + o * 0.9], [stemL + S / 2, B + o + 6 * k],
      [stemL - o * 0.6, B + o * 0.5], [(pStemR + stemL) / 2, Ctop + BH + o * 1.2], [pStemR + o * 0.6, B + o * 0.5],
      [pStemL + S / 2, B + o], onC(90), onC(120), onC(150)
    ];
    const step = 24 * k;
    let even = [];
    pts.forEach((p, i) => {
      const q = pts[(i + 1) % pts.length], d = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.max(1, Math.ceil(d / step));
      for (let j = 0; j < n; j++) even.push([p[0] + (q[0] - p[0]) * j / n, p[1] + (q[1] - p[1]) * j / n]);
    });
    const n = even.length;
    for (let pass = 0; pass < 3; pass++) {
      even = even.map((_, i) => {
        let x = 0, y = 0;
        for (let d = -2; d <= 2; d++) { const q = even[(i + d + n) % n]; x += q[0]; y += q[1]; }
        return [x / 5, y / 5];
      });
    }
    const p = even.map(([x, y], i) => { const a = 2 * Math.PI * i / n; return [x + LOCKUP.WOBBLE * k * Math.sin(7 * a), y + LOCKUP.WOBBLE * k * Math.cos(5 * a)]; });
    const P = i => p[(i + n) % n];
    let d = 'M' + r2(P(0)[0]) + ' ' + r2(P(0)[1]);
    for (let i = 0; i < n; i++) {
      const p0 = P(i - 1), p1 = P(i), p2 = P(i + 1), p3 = P(i + 2);
      d += ' C' + [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6, p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6, p2[0], p2[1]].map(r2).join(' ');
    }
    pg.drawSvgPath(d + ' Z', { ...at, borderColor: ink, borderWidth: S });
    return { height };
  };
  const heightOf = (b, top) => {
    const s = styleOf(b);
    if (b.style === 'space') return b.size || s.gap;
    if (b.style === 'qr') return b.corner ? 0 : (b.size || 90) + s.gap;   // a code in the corner takes no room in the column
    if (b.style === 'hearts') return s.size + s.gap;
    if (b.style === 'lockup') return coverLockup(b).height + s.gap;
    if (b.style === 'timeline') return 36;
    if (b.style === 'spans') return b.rows.length * s.size * 1.9 + s.size * 2.6;
    return wrap(fill(b.text), s.size, widthOf(b, top)).length * s.size * s.leading + (b.style === 'name' || b.join ? 0 : s.size * 0.4);
  };
  const drawBlock = (b, top) => {           // top: distance from the panel's top edge
    const s = styleOf(b);
    if (b.style === 'space') return top + (b.size || s.gap);
    if (b.style === 'qr') {
      // black squares on the white page; the margin around it is the code's own quiet zone
      const size = b.size || 90, n = ctx.qr.length, cell = size / n;
      const x0 = b.corner ? pw - m - size : m, y0 = b.corner ? m : ph - top - size;   // corner: the panel's bottom right
      ctx.qr.forEach((row, r) => row.forEach((dark, c) => {
        if (dark) pg.drawRectangle({ x: x0 + c * cell, y: y0 + (n - 1 - r) * cell, width: cell + 0.05, height: cell + 0.05, color: rgb(0, 0, 0) });
      }));
      // reading on a phone, you can't scan your own screen, so the code is also a link to tap
      if (ctx.qrUrl) {
        const pdf = pg.doc.context;
        pg.node.addAnnot(pdf.register(pdf.obj({
          Type: 'Annot', Subtype: 'Link', Rect: [x0, y0, x0 + size, y0 + size], Border: [0, 0, 0],
          A: { Type: 'Action', S: 'URI', URI: PDFLib.PDFString.of(ctx.qrUrl) }
        })));
      }
      if (b.stamp) drawStamp(pg, font, rgb, rnd, x0 + size + (pw - m - x0 - size) / 2, y0 + size / 2 + 4, b.stamp);   // the seal, beside the code
      return top + heightOf(b, top);
    }
    if (b.style === 'lockup') {
      coverLockup(b, ph - top);
      return top + heightOf(b, top);
    }
    if (b.style === 'spans') {
      drawSpans(pg, font, rgb, m, maxW, ph - top, b.rows, s.size, b.from, b.to);
      return top + heightOf(b, top);
    }
    if (b.style === 'timeline') {
      drawTimeline(pg, font, rgb, m + 6, maxW - 12, ph - top - 18, b.events, 6.5);
      return top + heightOf(b, top);
    }
    if (b.style === 'hearts') {
      // as many hearts as fit across, evenly spaced
      const size = s.size, step = size * 1.6, count = Math.floor((maxW + step - size) / step), base = ph - top - size;
      for (let k = 0; k < count; k++) pg.drawSvgPath(HEART_PATH, { x: m + k * step, y: base + size * 0.82, scale: size * 0.034, color: rgb(0, 0, 0) });
      return top + heightOf(b, top);
    }
    const lh = s.size * s.leading, ink = s.bar ? rgb(1, 1, 1) : rgb(0, 0, 0);
    const lines = wrap(fill(b.text), s.size, widthOf(b, top));
    if (b.style === 'heading' && doodles) {
      // the heading in black, in a hand-drawn box, the whole thing tilted a degree or so
      lines.forEach((line, i) => {
        const base = ph - top - (i + 1) * lh + (lh - s.size) / 2 - 2, text = line.map(t => t.w).join(' ');
        const w = font.widthOfTextAtSize(text, s.size), turn = wiggle(rnd, 1.1);
        pg.drawText(text, { x: m + 4, y: base, size: s.size, font, color: rgb(0, 0, 0), rotate: PDFLib.degrees(turn) });
        const boxTop = -(s.size * 1.05 + 3), boxH = s.size * 1.45 + 5;
        pg.drawSvgPath(markerBoxPath(rnd, -5, boxTop, w + 10, boxH), { x: m + 4, y: base, rotate: PDFLib.degrees(turn), borderColor: rgb(0, 0, 0), borderWidth: 1.3 });
        pg.drawSvgPath(markerBoxPath(rnd, -4, boxTop + 1.5, w + 8, boxH - 2), { x: m + 4, y: base, rotate: PDFLib.degrees(turn), borderColor: rgb(0, 0, 0), borderWidth: 0.5 });
        headRight = m + 4 + w + 8;
      });
      return top + heightOf(b) + 3;   // just enough room for the box's lower edge
    }
    lines.forEach((line, i) => {
      const base = ph - top - (i + 1) * lh + (lh - s.size) / 2;
      if (s.bar && line.length) {
        const end = line[line.length - 1];
        const barW = Math.min((end.x + end.width) * 1.06 + 6, maxW + 6);   // never past the panel's edge
        // a little extra width, so the bar still covers the words if a reader's device swaps in a wider font
        pg.drawRectangle({ x: m - 3, y: base - s.size * 0.28, width: barW, height: lh, color: rgb(0, 0, 0) });
      }
      drawLine(pg, line, m, base, s.size, ink, font, ctx.bold);
      if (s.bar && i === lines.length - 1)
        pullLine(pg, font, line.map(t => t.w).join(' '), m, base, s.size, b.style === 'title' ? PULL.title : PULL.heading, rgb);
    });
    return top + heightOf(b, top);
  };
  const blocks = panel.blocks || [];
  const split = blocks.findIndex(b => b.at === 'bottom');
  const topBlocks = split < 0 ? blocks : blocks.slice(0, split), bottomBlocks = split < 0 ? [] : blocks.slice(split);
  // the cover's question gets as large as fits (9.5 down to 6 points) without reaching the
  // blocks pinned to the bottom (the QR code), since questions differ in length
  topBlocks.filter(b => b.style === 'edition').forEach(b => {
    const room = ph - m - bottomBlocks.reduce((h, x) => h + heightOf(x), 0) - 6;
    for (let size = ZINE.styles.edition.size; size >= 6; size -= 0.5) {
      b.fit = size;
      if (m + topBlocks.reduce((h, x) => h + heightOf(x), 0) <= room) break;
    }
  });
  let top = m;
  topBlocks.forEach(b => { top = drawBlock(b, top); });
  let btop = ph - m - bottomBlocks.reduce((h, b) => h + heightOf(b), 0);
  if (panel.binary) drawBinaryGap(pg, rgb, m, maxW, ph - top - 8, ph - btop + 4, panel.binary.message, panel.binary.word, font);   // fills the space under the words
  if (panel.stamp) drawStamp(pg, font, rgb, rnd, pw - m - panel.stamp + 1, ph - m - panel.stamp + 1, panel.stamp);   // the seal, top right; the words beside it stop short (widthAt)   // a small seal in the top corner
  if (doodles) {
    // a heart doodled in the top corner, if the heading leaves room for it
    if (headRight !== null && pw - m - headRight > 22) {
      doodleHeart(pg, rgb, pw - m - 9, ph - m - 7, 13, false, 8 + rnd() * 10);
      doodleHeart(pg, rgb, pw - m - 19, ph - m - 18, 6, true, -10 - rnd() * 10);
    }
    // strings of hearts in the empty space between the words and the bottom of the panel
    const room = btop - top - 10;
    const rows = room >= 100 ? 3 : room >= 60 ? 2 : room >= 22 ? 1 : 0;   // as many strings as fill the space without crowding
    for (let r = 0; r < rows; r++)
      heartString(pg, rgb, rnd, m, maxW, ph - (top + 10 + room * (r + 0.5) / rows) + 6);
  }
  bottomBlocks.forEach(b => { btop = drawBlock(b, btop); });
}

async function makeZine(q, button) {
  const label = button.textContent;
  button.textContent = 'Making the zine\u2026';
  try {
    const { PDFDocument, StandardFonts, rgb, degrees, Duplex } = await loadPdfLib();
    const doc = await PDFDocument.create();
    doc.setTitle(ZINE_CONTENT.title);
    doc.setAuthor(ZINE_CONTENT.author);
    // ask printers to print both sides, flipping on the short edge (right for a landscape page).
    // Most print dialogs follow this; a few ignore it, so "two-sided" may still need ticking.
    doc.catalog.getOrCreateViewerPreferences().setDuplex(Duplex.DuplexFlipShortEdge);
    const font = await doc.embedFont(StandardFonts.Helvetica);

    // the built-in fonts only have Western European letters; anything else is left out
    const ok = {};
    const clean = t => [...t].filter(ch => {
      if (!(ch in ok)) { try { font.encodeText(ch); ok[ch] = true; } catch (e) { ok[ch] = false; } }
      return ok[ch];
    }).join('');

    const [PW, PH] = ZINE.page;
    const pw = PW / 4, ph = PH / 2;   // one panel

    // what panels can show: today's date, and a QR code to this zine's question
    const ctx = {
      date: (typeof ZINE_DATE === 'string' && ZINE_DATE) || new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }),
      question: clean(q.text.replace(/\*/g, '')).trim(),   // for {question}
      // for {series}: "Issue 2 of 5", the question's place among the questions in prompt.js (hidden ones don't count)
      series: 'Issue ' + (Math.max(0, QUESTIONS.findIndex(x => x.id === q.id)) + 1) + ' of ' + QUESTIONS.length,
      qrUrl: ZINE_CONTENT.site + '/respond?q=' + encodeURIComponent(q.id),
      qr: qrGridFor(await loadQrLib(), ZINE_CONTENT.site + '/respond?q=' + encodeURIComponent(q.id)),
      bold: await doc.embedFont(StandardFonts.HelveticaBold)   // for words marked **bold** in zine-content.js
    };
    // side 1: each panel drawn upright on its own page (these are also the phone-reading pages)
    const panelPages = ZINE_CONTENT.panels.map(panel => {
      const pg = doc.addPage([pw, ph]);
      doc.removePage(doc.getPageCount() - 1);   // drawn now, added to the PDF at the end
      drawPanel(pg, panel, font, clean, rgb, ctx);
      return pg;
    });
    // ...then placed on the sheet: four across, two down, the top row upside down for the fold
    const frontPage = doc.addPage([PW, PH]);
    doc.removePage(doc.getPageCount() - 1);
    for (let i = 0; i < ZINE.panels.length && i < panelPages.length; i++) {
      const p = ZINE.panels[i], x = p.col * pw, y = PH - (p.row + 1) * ph;
      const piece = await doc.embedPage(panelPages[i]);
      if (p.flip) frontPage.drawPage(piece, { x: x + pw, y: y + ph, width: pw, height: ph, rotate: degrees(180) });
      else frontPage.drawPage(piece, { x, y, width: pw, height: ph });
    }
    // the cut: a dashed line across the middle two panels, where the sheet is slit before folding
    frontPage.drawLine({ start: { x: pw, y: ph }, end: { x: 3 * pw, y: ph }, thickness: 0.4, color: rgb(0.6, 0.6, 0.6), dashArray: [3, 3] });

    // side 2 (drawn now, added to the PDF at the end)
    const page = doc.addPage([PW, PH]);
    doc.removePage(doc.getPageCount() - 1);
    page.drawRectangle({ x: 0, y: 0, width: PW, height: PH, color: rgb(1, 1, 1) });

    // the wall: "♥ words words; ♥ words words; ..." filling the page
    let entries = (await zineResponses(q)).map(t => clean(t).trim()).filter(Boolean);
    const W = PW - ZINE.wall.left - ZINE.wall.right, Htot = PH - ZINE.wall.top - ZINE.wall.bottom;
    const tokensOf = list => list.flatMap((t, i) => {
      // responses are joined with "; ". A full stop at the end gives way to it; a ? or ! stays as it is
      const last = i === list.length - 1;
      const words = t.replace(/\.+$/, '').split(/\s+/);
      if (!last && !/[?!]$/.test(words[words.length - 1])) words[words.length - 1] += ';';
      return [{ heart: true }, ...words.map(w => ({ w }))];
    });
    // the question and date, on black bars over the wall: worked out first, so the wall's
    // words can flow around them (and around the reader's panel) instead of hiding behind them
    const date = ctx.date;   // the reader's date, the same as the cover's
    const qt = clean(q.text.replace(/\*/g, '')).trim();
    const words = qt.split(' ');   // just the question on the bars; the date gets its own line below
    const T = ZINE.title, tl = [''];
    words.forEach(w => {
      const next = tl[tl.length - 1] ? tl[tl.length - 1] + ' ' + w : w;
      if (font.widthOfTextAtSize(next, T.size) > T.width && tl[tl.length - 1]) tl.push(w); else tl[tl.length - 1] = next;
    });
    const P = ZINE.panel, AROUND = 10;   // points of space between the wall and what it flows around
    // "Responses as of <date>", on its own line under the bars, in the body text's type from side 1
    const asOf = 'Responses as of ' + date, asOfSize = ZINE.styles.body.size;
    const asOfBase = T.top + tl.length * T.size * 1.2 + T.size * 0.28 + 6 + asOfSize;   // its baseline, from the top
    const zones = tl.map((l, i) => ({
      right: T.x + font.widthOfTextAtSize(l, T.size) * 1.06 + 8,
      top: T.top + i * T.size * 1.2 + T.size * 0.28, bottom: T.top + (i + 1) * T.size * 1.2 + T.size * 0.28
    })).concat([{ right: T.x + 3 + font.widthOfTextAtSize(asOf, asOfSize), top: asOfBase - asOfSize, bottom: asOfBase + asOfSize * 0.3 },
      { right: P.x + P.width, top: P.top, bottom: PH }]);   // measured from the top of the page
    // lays the wall out line by line; each line starts after anything it would run into
    const layout = (list, size) => {
      const space = font.widthOfTextAtSize(' ', size), heartW = size * 0.85, lh = size * ZINE.leading;
      const lineAt = i => {
        const top = ZINE.wall.top + i * lh, bottom = top + lh;
        let left = ZINE.wall.left;
        // above and below, only a hair of space (2 points), so a line beside a short last line of the
        // question starts right after its question mark instead of after the longer line above it
        zones.forEach(z => { if (top < z.bottom + 2 && bottom > z.top - 2) left = Math.max(left, z.right + AROUND); });
        return { left, width: PW - ZINE.wall.right - left, items: [] };
      };
      const lines = [lineAt(0)];
      let x = 0;
      tokensOf(list).forEach(t => {
        const w = t.heart ? heartW : font.widthOfTextAtSize(t.w, size);
        if (x + (x > 0 ? space : 0) + w > lines[lines.length - 1].width && x > 0) { lines.push(lineAt(lines.length)); x = 0; }
        lines[lines.length - 1].items.push({ ...t, x: x + (x > 0 ? space : 0), width: w });
        x += (x > 0 ? space : 0) + w;
      });
      return lines;
    };
    const fits = (list, size) => layout(list, size).length <= Math.floor(Htot / (size * ZINE.leading));
    // the wall's words are as large as will fill the page (up to WALL_MAX); only when there are
    // too many responses to fit even at wallMin are the oldest left off
    let size = ZINE.wallMin;
    if (fits(entries, ZINE.wallMax)) size = ZINE.wallMax;
    else if (fits(entries, ZINE.wallMin)) {
      let lo = ZINE.wallMin, hi = ZINE.wallMax;
      for (let k = 0; k < 14; k++) { const mid = (lo + hi) / 2; if (fits(entries, mid)) lo = mid; else hi = mid; }
      size = Math.floor(lo * 4) / 4;
    } else {
      // too many to fit: keep as many of the newest as fit, oldest left off (found by halving, so it's quick)
      let lo = 1, hi = entries.length;
      while (lo < hi) { const mid = Math.ceil((lo + hi) / 2); if (fits(entries.slice(0, mid), size)) lo = mid; else hi = mid - 1; }
      entries = entries.slice(0, lo);
    }
    const lh = size * ZINE.leading, wall = layout(entries, size);
    // justified: every line but the last runs edge to edge, so the responses fill the page as a block
    wall.forEach((line, i) => {
      const base = PH - ZINE.wall.top - size - i * lh;
      if (i < wall.length - 1) drawLineJustified(page, line.items, line.left, base, size, rgb(0, 0, 0), font, line.width);
      else drawLine(page, line.items, line.left, base, size, rgb(0, 0, 0), font);
    });

    tl.forEach((l, i) => {
      const y = PH - T.top - (i + 1) * T.size * 1.2;
      page.drawRectangle({ x: T.x, y: y - T.size * 0.28, width: font.widthOfTextAtSize(l, T.size) * 1.06 + 8, height: T.size * 1.2, color: rgb(0, 0, 0) });   // extra width: covers the words even in a wider substitute font
      page.drawText(l, { x: T.x + 3, y, size: T.size, font, color: rgb(1, 1, 1) });
      pullLine(page, font, l, T.x + 3, y, T.size, PULL.question, rgb);   // slabs across the wall, like the screen
    });
    page.drawText(asOf, { x: T.x + 3, y: PH - asOfBase, size: asOfSize, font, color: rgb(0, 0, 0) });

    // the reader's panel: a white box from here to the bottom edge
    page.drawRectangle({ x: P.x, y: 0, width: P.width, height: PH - P.top, color: rgb(1, 1, 1) });
    // ...outlined in dots, so it reads as a space to fill in. The bottom edge stays clear of
    // where home printers can't print (about a quarter inch)
    page.drawRectangle({ x: P.x, y: 22, width: P.width, height: PH - P.top - 22, borderColor: rgb(0, 0, 0), borderWidth: 1.2,
      borderDashArray: [0.01, 4], borderLineCap: PDFLib.LineCapStyle.Round });
    const pad = 8, lines = [[]];
    let x = 0;
    ZINE.panelText.forEach((part, k) => part.split(' ').filter(Boolean).forEach(w => {
      const f = font, width = f.widthOfTextAtSize(w + ' ', P.size);
      if (x + width > P.width - 2 * pad && x > 0) { lines.push([]); x = 0; }
      lines[lines.length - 1].push({ w, f, x });
      x += width;
    }));
    lines.forEach((line, i) => drawLine(page, line, P.x + pad, PH - P.top - pad - P.size - i * P.size * 1.3, P.size, rgb(0, 0, 0), font));

    // for reading on a phone: side 1's panels one per page, the right way up, then side 2
    if (frontPage) {
      for (const pg of panelPages) {
        const piece = await doc.embedPage(pg);
        const shown = doc.addPage([pw, ph]);
        shown.drawPage(piece, { x: 0, y: 0, width: pw, height: ph });
        // keep the panel's links (the cover's QR code), which a drawn copy doesn't carry
        const links = pg.node.Annots();
        if (links) for (let k = 0; k < links.size(); k++) shown.node.addAnnot(links.get(k));
      }
      const whole = await doc.embedPage(page);
      doc.addPage([PW, PH]).drawPage(whole, { x: 0, y: 0, width: PW, height: PH });
    }
    // for printing: the two sides, last; the print dialog starts on just these
    if (frontPage) doc.addPage(frontPage);
    doc.addPage(page);
    const n = doc.getPageCount(), sides = frontPage ? 2 : 1;
    doc.catalog.getOrCreateViewerPreferences().setPrintPageRange({ start: n - sides + 1, end: n });   // counted from 1, as PDF readers do
    const bytes = await doc.save({ useObjectStreams: false });   // plain structure: read by the widest range of printers and viewers
    // the file is named TheCorporationForPublicTechnology_<question>_<MM-DD-YY>.pdf, e.g.
    // TheCorporationForPublicTechnology_SmallResistance_12-08-26.pdf. The date uses dashes, not
    // slashes: a slash can't be part of a filename on any computer or phone.
    const when = isNaN(new Date(ctx.date)) ? new Date() : new Date(ctx.date);
    const two = n => String(n).padStart(2, '0');
    const stamp = two(when.getMonth() + 1) + '-' + two(when.getDate()) + '-' + two(when.getFullYear() % 100);
    const short = (q.short || q.id.replace(/(^|-)(\w)/g, (m, d, c) => c.toUpperCase())).replace(/[^A-Za-z0-9]/g, '');
    const name = 'TheCorporationForPublicTechnology_' + short + '_' + stamp + '.pdf';
    // a second, print-only file: just the two sides of the sheet, set to print two-sided
    const printDoc = await PDFDocument.create();
    printDoc.setTitle(ZINE_CONTENT.title);
    printDoc.catalog.getOrCreateViewerPreferences().setDuplex(Duplex.DuplexFlipShortEdge);
    (await printDoc.copyPages(doc, Array.from({ length: sides }, (_, k) => n - sides + k))).forEach(pg => printDoc.addPage(pg));
    const printBytes = await printDoc.save({ useObjectStreams: false });
    zineReady = {
      id: q.id,
      made: Date.now(),
      file: new File([bytes], name, { type: 'application/pdf' }),
      print: new File([printBytes], name.replace(/\.pdf$/, '_Print.pdf'), { type: 'application/pdf' })
    };
    return zineReady.file;
  } catch (e) {
    button.textContent = 'Couldn\u2019t make the zine. Try again.';
    setTimeout(() => { button.textContent = label; }, 4000);
    return null;
  }
}
