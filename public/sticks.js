// =====================================================================
//  LIVE TEXT — the STICKS version (needs common.js, loaded first).
//
//  Each response is a wide bar, like a pick-up stick: a heart, the words, and in very
//  small type the month and year. It drops in, bounces, and settles at an angle on the
//  others. When the pile gets high enough, the floor gives way, it all topples out of
//  frame, and a new pile begins. Many small acts, adding up until something gives.
// =====================================================================

const STICK_SIZE = 24;            // type size on a stick
const NEWEST_SIZE = STICK_SIZE;   // the newest uses the same size as every other stick
const STICK_MAX_W = 620;          // widest a stick gets with no film (narrower with the film on)
const PAD_X = 18, PAD_Y = 12;     // space inside each stick around its words
const LEADING = 1.2;
const TILT = 0.18;                // largest starting tilt, in radians (about 10 degrees)
const MAX_TILT = 0.44;            // sticks never tip further than this (about 25 degrees), so all stay readable
const TIPPING_POINT = 380;        // when the pile's top reaches this height, the floor gives way
const MAX_ITEMS = 45;             // or when this many have piled up

function makeItem({ r, isNewest }) {
  const size = isNewest ? NEWEST_SIZE : STICK_SIZE;
  textFont(FONT); textStyle('normal'); textSize(DATE_SIZE);
  const date = monthOf(r), dateW = date ? textWidth(date) + 14 : 0;
  textSize(size);
  const heartW = textWidth(HEART + ' ');

  // with the film on, ordinary sticks fall in the side spaces; the newest falls out from under the film
  const gutter = (W - VIDEO_W) / 2;
  let maxW, x, y = FALL_START;
  if (showVideo && !isNewest) {
    maxW = gutter - 36;
    x = random() < 0.5 ? gutter / 2 : W - gutter / 2;
  } else {
    maxW = STICK_MAX_W;
    x = random(maxW / 2 + 30, W - maxW / 2 - 30);
    if (showVideo) y = VIDEO_Y + VIDEO_H - 10;
  }

  const lines = wrap(r.text, maxW - 2 * PAD_X - heartW - dateW);
  const w = min(maxW, max(...lines.map(l => textWidth(l))) + 2 * PAD_X + heartW + dateW);
  const h = (lines.length - 1) * size * LEADING + size * 1.05 + 2 * PAD_Y;
  x = constrain(x, w / 2 + 10, W - w / 2 - 10);

  const body = Bodies.rectangle(x, y + h / 2, w, h, {
    restitution: BOUNCE, friction: FRICTION, frictionStatic: 0.9, density: 0.0012,
    angle: random(-TILT, TILT), chamfer: { radius: 2 } });
  Body.setAngularVelocity(body, random(-0.01, 0.01));
  const comp = Composite.create();
  Composite.add(comp, body);
  return { comp, bodies: [body], body, w, h, size, lines, heartW, date };
}

// keep every stick readable: no standing on end
function afterStep() {
  items.forEach(it => {
    const a = it.body.angle;
    if (abs(a) > MAX_TILT) { Body.setAngle(it.body, Math.sign(a) * MAX_TILT); Body.setAngularVelocity(it.body, 0); }
  });
}

function drawItem(s, a) {
  push();
  translate(s.body.position.x, s.body.position.y);
  rotate(s.body.angle);
  const L = -s.w / 2, T = -s.h / 2;
  fill(s.shade, 255 * a);
  rect(L, T, s.w, s.h);

  fill(INK, 255 * a);
  textFont(FONT); textStyle('normal'); textSize(s.size);
  text(HEART, L + PAD_X, T + PAD_Y + s.size * 0.86);
  s.lines.forEach((ln, i) => text(ln, L + PAD_X + s.heartW, T + PAD_Y + s.size * 0.86 + i * s.size * LEADING));

  if (s.date) {                                   // month and year, very small, at the end
    textSize(DATE_SIZE); fill(INK, 165 * a);
    textAlign(RIGHT, BASELINE);
    text(s.date, s.w / 2 - PAD_X, T + PAD_Y + s.size * 0.86 + (s.lines.length - 1) * s.size * LEADING);
    textAlign(LEFT, BASELINE);
  }
  pop();
}
