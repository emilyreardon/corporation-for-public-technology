// =====================================================================
//  LIVE TEXT — the LACES version (needs common.js, loaded first).
//  After Paola Ibarra, "Enredando lo desenredado".
//
//  Each response is a long, stiff lace with its words printed along it: a heart, the
//  words, and in very small type the month and year. It drops in and drapes over the
//  laces already there. Laces sit on two layers that pass through each other, so they
//  cross over and under like threads in a weave. When the tangle gets high enough, the
//  floor gives way, it all falls out of frame, and a new tangle begins.
// =====================================================================

const LACE_SIZE = 22;             // type size on a lace
const NEWEST_SIZE = LACE_SIZE;    // the newest uses the same size as every other lace
const LACE_THICK = 1.45;          // lace thickness, as a multiple of its type size
const SEG = 26;                   // length of each jointed piece of a lace, in pixels
const STIFF = 0.5;                // how stiff a lace is (0 floppy string, 1 nearly a rod)
const PAD_X = 16;                 // space at each end of a lace
const TILT = 0.12;                // largest starting tilt, in radians
const TIPPING_POINT = 380;        // when the tangle's top reaches this height, the floor gives way
const MAX_ITEMS = 26;             // or when this many have piled up

// A lace is a chain of short pieces joined end to end, with extra links that skip one
// piece: that is what makes it stiff rather than floppy.
function makeItem({ r, isNewest }) {
  const size = isNewest ? NEWEST_SIZE : LACE_SIZE;
  textFont(FONT); textStyle('normal');

  // where each character sits along the lace: heart, words, then the date in small type
  const chars = [];
  let pos = PAD_X;
  const add = (str, sz, faint) => {
    textSize(sz);
    for (const ch of str) { const cw = textWidth(ch); chars.push({ ch, s: pos, w: cw, size: sz, faint }); pos += cw; }
  };
  add(HEART + ' ', size, false);
  add(r.text, size, false);
  const date = monthOf(r);
  if (date) { pos += 14; add(date, DATE_SIZE, true); }
  const L = min(W - 120, pos + PAD_X);

  const thick = size * LACE_THICK;
  const n = max(3, ceil(L / SEG)), seg = L / n;
  const a = random(-TILT, TILT), ca = cos(a), sa = sin(a);
  const x0 = random(40, max(41, W - 40 - L * ca));
  const y0 = showVideo && isNewest ? VIDEO_Y + VIDEO_H - 10 : FALL_START + L * max(0, -sa);

  const layer = random() < 0.5 ? 1 : 2;                 // the two layers cross through each other
  const filter = { group: Body.nextGroup(true), category: layer, mask: layer | 4 };
  const comp = Composite.create();
  const segs = [];
  for (let i = 0; i < n; i++) {
    segs.push(Bodies.rectangle(x0 + (i + 0.5) * seg * ca, y0 + (i + 0.5) * seg * sa, seg, thick, {
      angle: a, restitution: BOUNCE, friction: FRICTION, frictionStatic: 0.9, density: 0.0015,
      collisionFilter: filter, chamfer: { radius: thick * 0.3 } }));
  }
  const links = [];
  for (let i = 0; i < n - 1; i++) {
    links.push(Constraint.create({ bodyA: segs[i], bodyB: segs[i + 1], stiffness: 1, length: 0,
      pointA: { x: seg / 2 * ca, y: seg / 2 * sa }, pointB: { x: -seg / 2 * ca, y: -seg / 2 * sa } }));
    if (i < n - 2) links.push(Constraint.create({ bodyA: segs[i], bodyB: segs[i + 2], stiffness: STIFF, length: 2 * seg }));
  }
  Composite.add(comp, [...segs, ...links]);
  return { comp, bodies: segs, segs, seg, thick, size, chars, flipped: false };
}

// the lace's centre line, end to end, as a list of points
function lacePoints(l) {
  const pts = l.segs.map(b => ({ x: b.position.x, y: b.position.y }));
  const f = l.segs[0], e = l.segs[l.segs.length - 1], h = l.seg / 2;
  pts.unshift({ x: f.position.x - h * cos(f.angle), y: f.position.y - h * sin(f.angle) });
  pts.push({ x: e.position.x + h * cos(e.angle), y: e.position.y + h * sin(e.angle) });
  // read left to right: if the lace has turned around, read it from the other end
  const dx = pts[pts.length - 1].x - pts[0].x;
  if (dx < -40) l.flipped = true; else if (dx > 40) l.flipped = false;
  if (l.flipped) pts.reverse();
  return pts;
}

// a point and direction at distance d along the points
function along(pts, cum, d) {
  let i = 1;
  while (i < pts.length - 1 && cum[i] < d) i++;
  const a = pts[i - 1], b = pts[i], span = max(0.001, cum[i] - cum[i - 1]);
  const u = constrain((d - cum[i - 1]) / span, 0, 1.5);
  return { x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u, ang: atan2(b.y - a.y, b.x - a.x) };
}

function drawItem(l, a) {
  const pts = lacePoints(l);
  const cum = [0];
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + dist(pts[i - 1].x, pts[i - 1].y, pts[i].x, pts[i].y));

  // the lace itself: a thick, square-ended band, with a thin dark edge so crossings read
  noFill(); strokeJoin(ROUND); strokeCap(SQUARE);
  stroke(0, 160 * a); strokeWeight(l.thick + 3);
  beginShape(); pts.forEach(p => vertex(p.x, p.y)); endShape();
  stroke(l.shade, 255 * a); strokeWeight(l.thick);
  beginShape(); pts.forEach(p => vertex(p.x, p.y)); endShape();
  noStroke();

  // the words, letter by letter along the lace
  textFont(FONT); textStyle('normal');
  l.chars.forEach(c => {
    if (c.ch === ' ') return;
    const m = along(pts, cum, c.s + c.w / 2);
    textSize(c.size); fill(INK, (c.faint ? 165 : 255) * a);
    push(); translate(m.x, m.y); rotate(m.ang);
    text(c.ch, -c.w / 2, c.size * 0.36);
    pop();
  });
}
