# Live text

A live display that scrolls responses to one question, with a QR code that opens
a one-field page on any phone. Built with Node.js's own tools and two small
open-source libraries saved inside this folder (p5.js, LGPL; qrcode-generator, MIT).
No accounts, no cookies, no analytics, no outside services.

## What's in the folder

| File | What it is |
|---|---|
| `public/prompt.js` | **The questions. The only file you edit by hand.** Instructions for adding a question are at the top. |
| `public/test-still.png` | The still from your film, shown in the centre window with `v`. |
| `public/common.js` | The display's shared parts: question menu, QR code, privacy line, dates, shades, timing. |
| `public/sticks.js` | The sticks version: add `?sticks` to the address. |
| `public/laces.js` | The laces version: add `?laces` to the address. |
| `public/web.js` | The web version (the default). |
| `public/respond.html` | The phone page: one field, one button. |
| `public/index.html` | The page that holds the display. |
| `public/lib/` | The two libraries, stored here so visitors' browsers contact no one else. |
| `server.js` | Serves the pages, stores responses, sends new ones to the screen, refuses what trips the filter. Settings at the top. |
| `hold-words.txt` | The filter: a response with any of these words or phrases is refused (not shown, not saved) and the sender is asked to reword. General swearing is allowed. Edit it, then restart. Contains offensive language by design. |
| `data.db` | Created the first time you run it. All responses live here. Delete it to start over. |

## Running it on your Mac

1. Install Node.js (the "LTS" version) from nodejs.org, if you don't have it.
2. Open Terminal, type `cd ` (with a space), drag this folder into the window, press Return.
3. Start it with a moderation password of your choosing:

       ADMIN_PASSWORD=choose-something node server.js

4. Terminal prints an address like `http://192.168.1.23:3000`. Open **that** address in
   your browser, not `localhost`, so the QR code contains an address phones can reach.
   Press `f` for full screen.
5. Scan the QR code with a phone on the same Wi-Fi. Send a response. It should start
   appearing on the screen within a second or two.
6. There's nothing to approve: responses that pass the filter appear at once. To take one down,
   open the same address with `/admin` on the end. The username can be anything; the password
   is the one from step 3.
7. Stop it with Ctrl+C.

If the Mac asks whether to allow incoming connections for "node", choose Allow, or phones can't connect.
A note saying SQLite is "experimental" appears when it starts: that's expected.

## Updating to a new version

Stop the server (Ctrl+C), replace everything **except `data.db`**, and start it again.
`data.db` holds every response people have sent; as long as you keep it, they all come back.

## Sharing it from your Mac for a demo (temporary public link)

While the server is running, open a second Terminal window and run:

    caffeinate -di ssh -R 80:localhost:3000 nokey@localhost.run

- The first time, it asks "Are you sure you want to continue connecting?": type `yes`.
- It prints an address ending in `.lhr.life`. Open that **https** address in your browser:
  the QR code then points to it, so any phone anywhere can respond.
- `caffeinate` keeps your Mac awake while the link is open. Keep the lid open and the charger in.
- Stop it with Ctrl+C. The address changes each time, so reload the display with the new one.
- Traffic passes through localhost.run's servers while the link is open. For lasting use, the
  plan is a server of your own at interfaces.emilyreardon.org.

## Keys on the display

`f` full screen · `n` add a test response · `r` restart · `v` play or pause the film

## Addresses

| Address | Page |
|---|---|
| `/` | the display |
| `/respond` | the phone page (the QR code) |
| `/responses` | every response, grouped by question, newest first (for screen readers, and anyone) |
| `/admin` | take responses down: Hide, Show again, Delete forever |
| `/?locked` | the display, ignoring phones: for when you run the screen yourself |

## License

Code: AGPL-3.0 (add the license text as `LICENSE` before publishing the repository).
Responses: shared under CC BY-NC 4.0, as stated on the phone page.
