// =====================================================================
//  LIVE TEXT SERVER
//
//  One small file that does four jobs, using only what comes with Node.js
//  (no packages to install, nothing sent to any outside company):
//
//    1. serves the display page          →  /
//    2. serves the phone page            →  /respond
//    3. stores responses in a database   →  data.db, created next to this file
//    4. tells open display pages the moment a response arrives,
//       so it appears on screen within seconds
//
//  Moderation: a response that fails the filter is refused on the spot, never saved, and the
//  sender is asked to reword. One that passes appears at once (REVIEW_FIRST, below, is false).
//  Set REVIEW_FIRST to true to hold every response at /admin until you tap Show.
//
//  Phones can also change what's on the screen (the question, and the film playing or
//  paused) from the phone page. Each change is followed by a short pause, so people
//  can't flip the screen back and forth. A screen opened with ?locked ignores phones.
//
//  Plus a page for taking responses down →  /admin   (asks for your password)
//  And a plain list for screen readers →  /responses
//
//  TO RUN:   ADMIN_PASSWORD=choose-something node server.js
// =====================================================================

// ---- moderation settings ----
// A response is refused (not shown, not saved) if it has:
//   a word or phrase listed in hold-words.txt, next to this file: slurs, sexual words,
//     threats. General swearing is allowed. Edit the list, then restart the server.
//   a web address: those are the most common kind of spam.
const REFUSE_LINKS = true;
// Every response that passes the filter waits for you at /admin, and appears once you tap Show.
// false: responses that pass the filter appear on screen at once, as before.
const REVIEW_FIRST = false;
const TIME_ZONE = 'America/New_York';

const MAX_LENGTH = 280;          // characters per response

// ---- protection against floods ----
// These keep one person, or a script, from swamping the screen or the server.
const PER_MINUTE = 5;            // most responses one phone can send in a minute
const ALL_PER_MINUTE = 60;       // most responses accepted from everyone together in a minute;
                                 // past this, senders are asked to wait a minute and try again
const MAX_SCREENS = 50;          // most display pages that can be connected at once

// ---- the phone remote ----
const QUESTION_PAUSE = 8;        // seconds after a phone changes the question before another can
const FILM_PAUSE = 3;            // seconds after a phone plays or pauses the film before another can

// =====================================================================

const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { DatabaseSync } = require('node:sqlite');
const crypto = require('node:crypto');
const vm = require('node:vm');

const PORT = process.env.PORT || 3000;
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD;
if (!ADMIN_PASSWORD) {
  console.error('Please start with a password, like:  ADMIN_PASSWORD=choose-something node server.js');
  process.exit(1);
}

// ---- the database: one table, four facts per response ----
// No names, no IP addresses, no device details. Only what the person typed,
// which question they answered, when, and whether it's showing.
const db = new DatabaseSync(path.join(__dirname, 'data.db'));
db.exec(`
  CREATE TABLE IF NOT EXISTS responses (
    id        INTEGER PRIMARY KEY,
    text      TEXT NOT NULL,
    prompt_id TEXT,
    status    TEXT NOT NULL,          -- 'approved', 'pending', or 'hidden'
    created   TEXT NOT NULL           -- when it arrived, e.g. 2026-11-10T14:05:00.000Z
  )
`);

// ---- the word filter ----
// Reads hold-words.txt once, when the server starts.
const holdList = fs.readFileSync(path.join(__dirname, 'hold-words.txt'), 'utf8')
  .split('\n').map(l => l.trim().toLowerCase()).filter(l => l && !l.startsWith('#'));
const holdWords = new Set(holdList.filter(w => !w.includes(' ')));    // single words
const holdPhrases = holdList.filter(w => w.includes(' '));             // phrases of several words

// Turn text into plain lowercase words, undoing the usual disguises:
// accents (é → e), number-for-letter swaps (h4te → hate), and spaced or dotted letters (h.a.t.e → hate).
function wordsIn(text) {
  const plain = text.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    .replace(/[0@4]/g, c => ({ '0': 'o', '@': 'a', '4': 'a' }[c]))
    .replace(/1/g, 'i').replace(/3/g, 'e').replace(/[5$]/g, 's').replace(/7/g, 't');
  const words = plain.split(/[^a-z\u00f1]+/).filter(Boolean);
  // join runs of single letters back together: "h a t e" → "hate"
  const joined = [];
  let run = '';
  for (const w of words) {
    if (w.length === 1) { run += w; continue; }
    if (run.length > 1) joined.push(run);
    run = '';
  }
  if (run.length > 1) joined.push(run);
  return words.concat(joined);
}

function tripsFilter(text) {
  const words = wordsIn(text);
  if (words.some(w => holdWords.has(w))) return true;
  const line = ' ' + words.join(' ') + ' ';
  return holdPhrases.some(p => line.includes(' ' + p + ' '));
}

let acceptedThisMinute = 0;
setInterval(() => { acceptedThisMinute = 0; }, 60000);

// why a response is refused, or '' if it's fine. The phone page tells the sender the reason
// in plain words (but never which word on the list it matched).
function refusalFor(text) {
  if (REFUSE_LINKS && /(https?:\/\/|www\.|\.[a-z]{2,}\/)/i.test(text)) return 'link';
  if (tripsFilter(text)) return 'word';
  if (++acceptedThisMinute > ALL_PER_MINUTE) return 'busy';
  return '';
}

// ---- live updates (Server-Sent Events) ----
// Each open display page keeps one connection open. When a response is approved,
// hidden or deleted, we write one line to every connection and the page reacts.
const listeners = new Set();
function broadcast(event, data) {
  const msg = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
  for (const res of listeners) res.write(msg);
}
setInterval(() => { for (const res of listeners) res.write(': still here\n\n'); }, 25000);

// what the screen is showing, as the screen last reported it, so the phone page can label
// its buttons ("Pause film" while it plays). Kept in memory only; nothing about phones.
const screenState = { question: '', playing: false };
const lastChange = { question: 0, film: 0 };

// ---- a simple speed limit, with no addresses kept ----
// To count submissions, each phone's network address is turned into a scrambled code
// (a one-way "hash") mixed with a random secret that changes every minute. Only that
// code is held, in memory, for at most one minute; the address itself is never stored,
// and the code can't be turned back into it. Nothing is written to disk.
let recent = new Map();
let secret = crypto.randomBytes(16);
setInterval(() => { recent = new Map(); secret = crypto.randomBytes(16); }, 60000);
function tooMany(req) {
  // Through a tunnel or a proxy, every visitor arrives from this computer itself; the real
  // address is then in the X-Forwarded-For header. That header is trusted only in that case,
  // because anyone could write one.
  let addr = req.socket.remoteAddress;
  const local = addr === '127.0.0.1' || addr === '::1' || addr === '::ffff:127.0.0.1';
  if (local && req.headers['x-forwarded-for']) addr = req.headers['x-forwarded-for'].split(',')[0].trim();
  const key = crypto.createHmac('sha256', secret).update(String(addr)).digest('hex');
  const n = (recent.get(key) || 0) + 1;
  recent.set(key, n);
  return n > PER_MINUTE;
}

// ---- helpers ----
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.mp4': 'video/mp4', '.webm': 'video/webm',
  '.pdf': 'application/pdf'            // the zine's fixed front side, public/zine-front.pdf
};

function sendFile(res, file, req) {
  const full = path.join(__dirname, 'public', file);
  const type = TYPES[path.extname(full)] || 'application/octet-stream';

  // video is sent in pieces as the browser asks for them (a "Range" request), so a large
  // film starts playing quickly and never has to be held in memory all at once
  if (type.startsWith('video/')) {
    return fs.stat(full, (err, st) => {
      if (err) { res.writeHead(404); return res.end('Not found'); }
      const m = /bytes=(\d*)-(\d*)/.exec((req && req.headers.range) || '');
      if (!m) {
        res.writeHead(200, { 'Content-Type': type, 'Content-Length': st.size, 'Accept-Ranges': 'bytes' });
        return fs.createReadStream(full).pipe(res);
      }
      const startB = m[1] ? Number(m[1]) : Math.max(0, st.size - Number(m[2]));
      const endB = m[1] && m[2] ? Math.min(Number(m[2]), st.size - 1) : st.size - 1;
      if (startB > endB || startB >= st.size) { res.writeHead(416, { 'Content-Range': `bytes */${st.size}` }); return res.end(); }
      res.writeHead(206, { 'Content-Type': type, 'Content-Length': endB - startB + 1,
                           'Content-Range': `bytes ${startB}-${endB}/${st.size}`, 'Accept-Ranges': 'bytes' });
      fs.createReadStream(full, { start: startB, end: endB }).pipe(res);
    });
  }

  fs.readFile(full, (err, data) => {
    if (err) { res.writeHead(404); return res.end('Not found'); }
    // pages are never kept by the browser, so a phone always gets the screen's current state
    // and never replays an old button press when someone goes back or reopens the tab
    const headers = { 'Content-Type': type };
    if (type.startsWith('text/html')) headers['Cache-Control'] = 'no-store';
    // the project's own scripts are checked again on every load, so an open screen never runs
    // an old copy after an update (the large libraries in /lib can be kept)
    else if (type.startsWith('text/javascript') && !file.startsWith('lib/')) headers['Cache-Control'] = 'no-cache';
    res.writeHead(200, headers);
    res.end(data);
  });
}

function readBody(req) {
  return new Promise(resolve => {
    let body = '';
    req.on('data', chunk => { body += chunk; if (body.length > 10000) req.destroy(); });
    req.on('end', () => resolve(new URLSearchParams(body)));
  });
}

function redirect(res, to) { res.writeHead(303, { Location: to }); res.end(); }

function escapeHtml(s) {
  return s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function isAdmin(req) {
  const header = req.headers.authorization || '';
  const given = Buffer.from(header.replace(/^Basic /, ''), 'base64').toString().split(':').slice(1).join(':');
  return given === ADMIN_PASSWORD;
}

function askForPassword(res) {
  res.writeHead(401, { 'WWW-Authenticate': 'Basic realm="moderation"' });
  res.end('Password needed');
}

// the questions, read from public/prompt.js each time they're needed, so an edit there
// shows up on the responses page without restarting the server
function loadQuestions() {
  try {
    const box = {};
    vm.runInNewContext(fs.readFileSync(path.join(__dirname, 'public', 'prompt.js'), 'utf8') + '\n;this.list = QUESTIONS;', box);
    return Array.isArray(box.list) ? box.list : [];
  } catch (e) {
    return [];
  }
}

// "Nov 2026", the same month and year shown on the screen
function monthYear(iso) {
  const d = new Date(iso.length === 7 ? iso + '-15T12:00:00Z' : iso);
  return d.toLocaleString('en-US', { month: 'short', year: 'numeric', timeZone: TIME_ZONE });
}

// the question's words for the page, with *emphasized* words in bold
function questionHtml(text) {
  return escapeHtml(text).replace(/\*([^*]+)\*/g, '<b>$1</b>');
}

// the public page of responses: one section per question, in the order of prompt.js,
// newest first within each. Responses saved before there were several questions
// (no question recorded) belong to the first one, as on the screen.
function responsesPage() {
  const questions = loadQuestions(), ids = new Set(questions.map(q => q.id));
  const rows = approvedList.all();
  const groups = new Map(questions.map(q => [q.id, []]));
  const other = [];
  rows.forEach(r => {
    const id = r.prompt_id || (questions[0] && questions[0].id);
    (ids.has(id) ? groups.get(id) : other).push({ text: r.text, when: r.created });
  });
  // the starting responses written into prompt.js, dated by their bankDate
  questions.forEach(q => (q.bank || []).forEach(text => groups.get(q.id).push({ text, when: (q.bankDate || '2026-11') + '-15T12:00:00Z', bank: true })));

  // responses are plain text: any web address in one shows as words, never as a link
  const item = r => `<li><span class="h" aria-hidden="true">\u2665</span> ${escapeHtml(r.text)}` +
    ` <small>${monthYear(r.when)}</small></li>`;
  const newestFirst = list => list.sort((a, b) => (a.when < b.when ? 1 : a.when > b.when ? -1 : 0));
  const count = n => n === 1 ? '1 response' : n + ' responses';

  const contents = questions.map(q =>
    `<li><a href="#${escapeHtml(q.id)}">${questionHtml(q.text)}</a> <small>${count(groups.get(q.id).length)}</small></li>`).join('');
  const sections = questions.map(q => {
    const list = newestFirst(groups.get(q.id));
    return `<section id="${escapeHtml(q.id)}">
      <h2>${questionHtml(q.text)}</h2>
      <p class="meta">${count(list.length)} \u00b7 <a href="/respond?q=${encodeURIComponent(q.id)}">Add yours</a></p>
      ${list.length ? `<ul>${list.map(item).join('')}</ul>` : '<p class="none">No responses yet.</p>'}
    </section>`;
  }).join('');
  const others = other.length ? `<section id="earlier"><h2>Earlier questions</h2>
      <p class="meta">${count(other.length)}, answering questions no longer on the list</p>
      <ul>${newestFirst(other).map(item).join('')}</ul></section>` : '';

  return `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Responses</title>
  <style>
    body { margin: 0; background: #000; color: #fff; font: 18px/1.45 "Helvetica Neue", Helvetica, Arial, sans-serif; }
    main { max-width: 36rem; margin: 0 auto; padding: 2rem 1.25rem 4rem; }
    h1 { font-size: 1.9rem; font-weight: normal; margin: 0 0 .3rem; }
    h2 { font-size: 1.35rem; font-weight: normal; line-height: 1.25; margin: 0 0 .3rem; }
    b { font-weight: bold; }
    a { color: #fff; }
    small, .meta, .none { color: #a5a5a5; font-size: .8rem; }
    .contents { list-style: none; padding: 0; margin: 1.2rem 0 0; }
    .contents li { margin: .55rem 0; }
    .contents a { text-decoration: none; border-bottom: 1px solid #555; }
    .contents small, section small { white-space: nowrap; }
    section { border-top: 1px solid #444; margin-top: 2.2rem; padding-top: 1.4rem; scroll-margin-top: 1rem; }
    section ul { list-style: none; padding: 0; margin: 1rem 0 0; }
    section li { margin: 0 0 .9rem; padding-left: 1.3em; text-indent: -1.3em; }
    .h { display: inline-block; width: 1.1em; text-indent: 0; }
  </style>
  <main>
    <h1>Responses</h1>
    <p class="meta">Newest first under each question. <a href="/respond">Add yours</a></p>
    <ul class="contents">${contents}${other.length ? `<li><a href="#earlier">Earlier questions</a> <small>${count(other.length)}</small></li>` : ''}</ul>
    ${sections}${others}
  </main></html>`;
}

const approvedList = db.prepare(
  "SELECT id, text, prompt_id, created FROM responses WHERE status = 'approved' ORDER BY id"
);

// ---- the zine, made here on the server ----
// The phone page used to make the zine itself, but phone browsers (Firefox on iPhone above all)
// won't reliably show a PDF made inside a page. So the server makes it, from the same
// public/zine.js and public/zine-content.js, and sends it as an ordinary PDF address, which
// every browser opens. It takes a fraction of a second, and each zine is kept until a
// response arrives or the words change, so most taps get one that's already made.
const zineBox = (() => {
  const box = { console, setTimeout, URL, Promise, TextEncoder, TextDecoder, Uint8Array, ArrayBuffer, Date, Math, JSON };
  box.window = box; box.self = box; box.globalThis = box;
  box.navigator = { userAgent: 'server', platform: 'server', maxTouchPoints: 0 };
  box.document = { head: { appendChild() {} }, createElement() { return {}; } };
  box.File = class { constructor(parts, name) { this.bytes = parts[0]; this.name = name; } };
  vm.createContext(box);
  const lib = f => fs.readFileSync(path.join(__dirname, 'public', 'lib', f), 'utf8');
  vm.runInContext(lib('pdf-lib.min.js'), box);
  vm.runInContext(lib('qrcode.js') + '\n;globalThis.qrcode = qrcode;', box);
  return box;
})();
const zineCache = new Map();      // question + date → { key, file, print }
let zineQueue = Promise.resolve(); // one zine at a time, so two taps can't mix up their pages

function zineFor(qid, date) {
  const words = ['prompt.js', 'zine-content.js', 'zine.js']
    .map(f => fs.statSync(path.join(__dirname, 'public', f)).mtimeMs).join();
  const latest = db.prepare("SELECT COUNT(*) n, MAX(id) m FROM responses WHERE status = 'approved'").get();
  const key = words + '|' + latest.n + '|' + latest.m;   // changes when a response arrives or a file is edited
  const cached = zineCache.get(qid + '|' + date);
  if (cached && cached.key === key) return Promise.resolve(cached);
  const job = zineQueue.then(async () => {
    // the zine files are run inside a function, so they can be run again for the next zine in
    // the same space as the libraries (pdf-lib only accepts lists made in its own space)
    const box = zineBox, read = f => fs.readFileSync(path.join(__dirname, 'public', f), 'utf8');
    box.QUESTIONS = loadQuestions();
    box.ZINE_DATE = date;
    box.fetch = async () => ({ ok: true, json: async () => approvedList.all() });
    const zine = vm.runInContext('(function () {\n' + read('zine-content.js') + '\n' + read('zine.js') +
      '\n;return { makeZine, ready: () => zineReady };\n})()', box);
    const q = box.QUESTIONS.find(x => x.id === qid) || box.QUESTIONS[0];
    const file = await zine.makeZine(q, { textContent: '' });
    if (!file) throw new Error('zine not made');
    const ready = zine.ready();
    const made = { key, file, print: ready.print };
    if (zineCache.size > 50) zineCache.clear();
    zineCache.set(qid + '|' + date, made);
    return made;
  });
  zineQueue = job.catch(() => {});
  return job;
}

// ---- the routes ----
const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://local');
  const route = req.method + ' ' + url.pathname;

  // pages and files
  if (route === 'GET /') return sendFile(res, 'index.html');
  if (route === 'GET /respond') return sendFile(res, 'respond.html');
  if (route === 'GET /read') return sendFile(res, 'read.html');          // the zine, one page at a time
  if (route === 'GET /favicon.ico') { res.writeHead(204); return res.end(); }   // no icon, no error
  // scripts, images and video in /public; ".." is refused so nobody can reach files outside it
  if (req.method === 'GET' && /^\/[\w\-\/.]+\.(js|css|png|jpg|mp4|webm|pdf)$/.test(url.pathname) && !url.pathname.includes('..')) {
    return sendFile(res, url.pathname.slice(1), req);
  }

  // everything approved, for the display page when it first opens
  if (route === 'GET /api/responses') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    return res.end(JSON.stringify(approvedList.all()));
  }

  // the live connection
  // what the screen is showing (for the phone page's buttons)
  // (and how many seconds are left in each pause, so the phone can hide a button until then)
  if (route === 'GET /api/state') {
    const now = Date.now() / 1000;
    const left = (kind, pause) => Math.max(0, Math.ceil(pause - (now - lastChange[kind])));
    res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
    return res.end(JSON.stringify({ ...screenState, questionWait: left('question', QUESTION_PAUSE), filmWait: left('film', FILM_PAUSE) }));
  }

  // the screen reports what it's showing after it changes
  if (route === 'POST /api/screen-state') {
    const form = await readBody(req);
    screenState.question = (form.get('question') || '').replace(/[^\w-]/g, '').slice(0, 40);
    screenState.playing = form.get('playing') === 'true';
    res.writeHead(204);
    return res.end();
  }

  // a phone asks the screen to change: show a question, or play or pause the film
  if (route === 'POST /api/control') {
    const form = await readBody(req);
    const action = form.get('action');
    const q = (form.get('q') || '').replace(/[^\w-]/g, '').slice(0, 40);
    const back = '/respond?q=' + encodeURIComponent(q) + '&';
    if (tooMany(req)) return redirect(res, back + 'ctl=wait#screen');
    const now = Date.now() / 1000;
    const wait = (kind, pause) => redirect(res, back + 'ctl=wait&s=' + Math.ceil(pause - (now - lastChange[kind])) + '#screen');
    if (action === 'question' && q) {
      if (now - lastChange.question < QUESTION_PAUSE) return wait('question', QUESTION_PAUSE);
      lastChange.question = now;
      broadcast('control', { question: q });
      return redirect(res, back + 'ctl=question#screen');   // #screen: the phone comes back to the controls
    }
    if (action === 'film') {
      if (now - lastChange.film < FILM_PAUSE) return wait('film', FILM_PAUSE);
      lastChange.film = now;
      const play = form.get('play') === '1';
      broadcast('control', { film: play ? 'play' : 'pause' });
      return redirect(res, back + 'ctl=' + (play ? 'play' : 'pause') + '#screen');
    }
    return redirect(res, back);
  }

  if (route === 'GET /api/stream') {
    if (listeners.size >= MAX_SCREENS) { res.writeHead(503); return res.end('Too many screens connected'); }
    res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache', Connection: 'keep-alive' });
    res.write(': connected\n\n');
    listeners.add(res);
    req.on('close', () => listeners.delete(res));
    return;
  }

  // a response arriving from the phone page
  if (route === 'POST /api/responses') {
    const form = await readBody(req);
    // collapse spaces, and remove invisible control characters that could hide words from the filter
    const promptId = (form.get('prompt_id') || '').replace(/[^\w-]/g, '').slice(0, 40);
    const back = '/respond?q=' + encodeURIComponent(promptId) + '&';
    const text = (form.get('text') || '').replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2060\ufeff]/g, ' ')
      .replace(/\s+/g, ' ').trim().slice(0, MAX_LENGTH);
    if (!text) return redirect(res, back + 'empty=1');
    if (tooMany(req)) return redirect(res, back + 'wait=1');

    // refused: nothing is saved, and the sender is told why
    const why = refusalFor(text);
    if (why) return redirect(res, back + 'sent=no&why=' + why);

    // Bot trap: a field people never see (hidden on the page) that form-filling scripts fill in.
    // If it has anything in it, the sender is told "sent", but nothing is saved.
    if (form.get('website')) return redirect(res, back + (REVIEW_FIRST ? 'sent=review' : 'sent=live'));

    const created = new Date().toISOString();
    const status = REVIEW_FIRST ? 'pending' : 'approved';
    const { lastInsertRowid } = db
      .prepare('INSERT INTO responses (text, prompt_id, status, created) VALUES (?, ?, ?, ?)')
      .run(text, promptId, status, created);
    if (status === 'approved') broadcast('approved', { id: Number(lastInsertRowid), text, prompt_id: promptId, created });
    return redirect(res, back + (REVIEW_FIRST ? 'sent=review' : 'sent=live'));
  }

  // the zine as a PDF: /zine?q=question-id  (and /zine/print for just the two sides of the sheet)
  // date= is the reader's own date, sent by the phone page, so the cover shows their day
  if (route === 'GET /zine' || route === 'GET /zine/print') {
    const qid = (url.searchParams.get('q') || '').replace(/[^\w-]/g, '').slice(0, 40);
    let date = url.searchParams.get('date') || '';
    if (!/^[A-Z][a-z]{2,8} \d{1,2}, \d{4}$/.test(date))
      date = new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: TIME_ZONE });
    try {
      const made = await zineFor(qid, date);
      const f = route === 'GET /zine/print' ? made.print : made.file;
      const ascii = f.name.replace(/[^\x20-\x7e]/g, '');
      res.writeHead(200, {
        'Content-Type': 'application/pdf',
        'Content-Length': f.bytes.length,
        // inline: shown in the browser, not downloaded; the filename is used if it's saved
        'Content-Disposition': `inline; filename="${ascii}"; filename*=UTF-8''${encodeURIComponent(f.name)}`,
        'Cache-Control': 'no-store'
      });
      return res.end(Buffer.from(f.bytes));
    } catch (e) {
      console.error('zine:', e);
      res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
      return res.end('The zine couldn\u2019t be made just now. Please go back and try again.');
    }
  }

  // a plain, readable list of everything approved (for screen readers, and anyone)
  if (route === 'GET /responses') {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    return res.end(responsesPage());
  }

  // ---- moderation (password protected) ----
  if (url.pathname.startsWith('/admin')) {
    if (!isAdmin(req)) return askForPassword(res);

    if (route === 'POST /admin') {
      const form = await readBody(req);
      const id = Number(form.get('id'));
      const action = form.get('action');
      const row = db.prepare('SELECT id, text, prompt_id, created, status FROM responses WHERE id = ?').get(id);
      if (row) {
        if (action === 'approve') {
          db.prepare("UPDATE responses SET status = 'approved' WHERE id = ?").run(id);
          if (row.status !== 'approved') broadcast('approved', { id, text: row.text, prompt_id: row.prompt_id, created: row.created });
        } else if (action === 'hide') {
          db.prepare("UPDATE responses SET status = 'hidden' WHERE id = ?").run(id);
          broadcast('removed', { id });
        } else if (action === 'delete') {
          db.prepare('DELETE FROM responses WHERE id = ?').run(id);
          broadcast('removed', { id });
        }
      }
      return redirect(res, '/admin');
    }

    const rows = db.prepare(
      "SELECT * FROM responses ORDER BY CASE status WHEN 'pending' THEN 0 WHEN 'approved' THEN 1 ELSE 2 END, id DESC"
    ).all();
    const button = (id, action, label) =>
      `<form method="post" action="/admin"><input type="hidden" name="id" value="${id}">` +
      `<button name="action" value="${action}">${label}</button></form>`;
    const list = rows.map(r => `<tr class="${r.status}">
        <td>${escapeHtml(r.text)}</td><td>${escapeHtml(r.prompt_id || '')}</td><td>${r.status}</td>
        <td>${new Date(r.created).toLocaleString('en-US', { timeZone: TIME_ZONE })}</td>
        <td>${r.status !== 'approved' ? button(r.id, 'approve', 'Show') : ''}
            ${r.status !== 'hidden' ? button(r.id, 'hide', 'Hide') : ''}
            ${button(r.id, 'delete', 'Delete forever')}</td></tr>`).join('');
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    return res.end(`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width">
      <title>Responses (admin)</title>
      <style>
        body{font:16px/1.4 system-ui,sans-serif;margin:1em}
        table{border-collapse:collapse;width:100%} td{border-bottom:1px solid #ccc;padding:.5em;vertical-align:top}
        tr.pending{background:#fff4cc} tr.hidden{color:#999} form{display:inline} button{margin:.1em}
      </style>
      <h1>Responses</h1>
      <p>Responses that pass the filter appear at once; there's nothing to approve.
      Use Hide to take one off the screen (you can Show it again), or Delete forever.
      Any marked "pending" are from before this change: Show or Hide them.
      <a href="/admin">Refresh</a></p>
      <table>${list || '<tr><td>No responses yet.</td></tr>'}</table>`);
  }

  res.writeHead(404);
  res.end('Not found');
});

// Give up on connections that send their request too slowly: a common way to tie up a small server.
server.headersTimeout = 10000;
server.requestTimeout = 10000;

// On the server, HOST=127.0.0.1 means only Caddy (on the same machine) can reach this program directly;
// the public reaches it through Caddy's HTTPS. On your Mac, HOST is unset, so phones on Wi-Fi can reach it.
server.listen(PORT, process.env.HOST || undefined, () => {
  console.log(`\nLive text is running.`);
  console.log(`On this computer, open the display at one of these addresses (not "localhost",`);
  console.log(`or phones scanning the QR code won't be able to reach it):`);
  for (const list of Object.values(os.networkInterfaces())) {
    for (const a of list) if (a.family === 'IPv4' && !a.internal) console.log(`   http://${a.address}:${PORT}`);
  }
  console.log(`Moderation: add /admin to the address. Stop the server with Ctrl+C.\n`);
});
