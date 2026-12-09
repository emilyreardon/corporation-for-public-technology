# The Corporation for Public Technology

A participatory website and a dynamic zine about public alternatives to Big Tech. A question appears in kinetic type beside a QR code; visitors answer on their phones, and their responses stream across the screen in real time. The site also prints a zine: its back carries the current question and its latest responses, so no two copies are the same.

Project page: https://emilyreardon.org/corporation-for-public-technology.html
Live: https://publictechnology.emilyreardon.org

## What's here

| | |
|---|---|
| `public/prompt.js` | The questions, and the thinkers or movements each one credits. Instructions for adding a question are at the top. |
| `public/zine-content.js` | The zine's words, panel by panel |
| `public/zine.js` | Lays out the zine as a PDF: front panels, and the back spread printed from the latest responses |
| `public/read.html` | The zine on a phone, one page at a time |
| `public/respond.html` | The phone page the QR code opens: one field, one button |
| `public/index.html`, `common.js`, `web.js`, `sticks.js`, `laces.js`, `sketch.js` | The display and its kinetic type |
| `public/lib/` | p5.js, pdf-lib, qrcode-generator and matter.js, saved here so visitors' browsers contact no one else |
| `server.js` | Serves the pages, stores responses, sends new ones to the screen, makes the zine, refuses what trips the filter |
| `hold-words.txt` | The filter list. Contains offensive language by design. |
| `setup-server.sh`, `DEPLOY.md` | How I put it on my own server |

## How it runs

Node.js and its own built-in database, with no accounts, cookies, analytics or outside services. To try it on your computer:

    ADMIN_PASSWORD=choose-something node server.js

then open the address it prints. Responses are stored in `data.db`, created on first run; it is never part of this repository. `/admin` (password protected) takes responses down; `/responses` lists them all, for screen readers and anyone.

## Credits

Concept, writing and design: Emily Reardon. Made in kara lynch's Digital Resistance course, Hunter College, CUNY. Code written with help from Claude (Anthropic). Filter list adapted from "List of Dirty, Naughty, Obscene, and Otherwise Bad Words" by Shutterstock and contributors (CC BY 4.0).

Code: MIT License (see `LICENSE`). Zine text and visitors' responses: CC BY-NC 4.0.
