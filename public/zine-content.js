// =====================================================================
//  THE ZINE'S WORDS — edit this file to change the zine.
//
//  zine.js lays these out; this file only holds the content. To make a zine for another
//  project, copy this file, change the words, and load it in place of this one.
//
//  Each panel is a list of blocks, drawn top to bottom. Block styles:
//    title    large white words on black bars (the cover)
//    heading  smaller white words on black bars
//    body     regular text
//    small    small text
//    subtitle the cover's subtitle: one line, just under the title
//    tiny     the smallest text (dates, fine print)
//    space    an empty gap
//    qr       a QR code that opens the phone page on this zine's question (size: in points).
//             On a phone it can also be tapped, in the PDF and on the reading page.
//    hearts   a row of hearts across the panel, as decoration
//    edition  the question this copy carries
//  In any text, {date} becomes the day the zine is made, e.g. "December 8, 2026",
//  {question} becomes this copy's question, and {series} its issue in the series, e.g. "Issue 1 of 5"
//  (from the order of the questions in prompt.js).
//  Add  at: 'bottom'  to a block to pin it (and the blocks after it) to the bottom of the panel.
//  A ♥ on its own, separated by spaces, is drawn as a heart.
//  Panels are listed in reading order: 1 is the front cover, 8 is the back cover.
// =====================================================================

const ZINE_CONTENT = {
  title: 'The Corporation for Public Technology',
  author: 'Emily Reardon, emilyreardon.org',
  fileName: 'corporation-for-public-technology-zine',
  // the QR codes always point here, whichever address the zine was downloaded from
  site: 'https://publictechnology.emilyreardon.org',
  // sent with the zine when someone shares it (to a text message, say)
  message: 'I made this zine for you, & for us, & for more loving tech futures ♥ publictechnology.emilyreardon.org',

  panels: [
    // 1 — front cover
    { blocks: [
      { style: 'title', text: 'THE CORPORATION FOR PUBLIC TECHNOLOGY' },
      { style: 'subtitle', text: 'The Potential Uses of Digital Infrastructure in Civic Life' },
      { style: 'space', size: 6 },
      // the issue: its number in the series, its title (the question), then about this copy.
      // The launch date is fixed; this copy's own date is on the back, with the answers.
      { style: 'tiny', text: '{series}' },
      { style: 'edition', text: '{question}' },
      { style: 'tiny', text: 'This copy was made for you, with our collective voices on the back. No two copies are the same. First published November 2026.' },
      { style: 'qr', size: 64, at: 'bottom' },   // about 0.9 inch printed: still scans easily
      { style: 'small', text: 'Scan or tap the code to answer this zine’s question. Your answer joins the back of the next copy.' },
      { style: 'space', size: 4 },
      { style: 'small', text: '♥ Print it, copy it, send it, pass it on' }
    ] },
    // 2 — not inevitable (paper: intro)
    { blocks: [
      { style: 'heading', text: 'NOT INEVITABLE' },
      { style: 'space', size: 6 },
      { style: 'body', text: 'A few for-profit companies now shape how we talk, work, learn, and take part in civic life, on terms built for extraction and control. The costs fall hardest on Black, Indigenous, immigrant, and poor communities.' },
      { style: 'space', size: 4 },
      { style: 'body', text: 'It can feel inevitable. It isn’t. The binary is always false: it’s never Big Tech or nothing. Better options live in the spaces in between.' },
      { style: 'space', size: 4 },
      { style: 'body', text: 'We can always already make futures that love us.' },
    ] },
    // 3 — what public tech is (paper: what is ethical tech?)
    { blocks: [
      { style: 'heading', text: 'WHAT IS PUBLIC TECH?' },
      { style: 'space', size: 6 },
      { style: 'body', text: 'Public tech puts the greater good first.' },
      { style: 'space', size: 4 },
      { style: 'body', text: '♥ It’s open to everyone, with no one shut out.' },
      { style: 'body', text: '♥ The people who use it can change it together.' },
      { style: 'body', text: '♥ It’s communal, not owned by one company.' },
      { style: 'body', text: '♥ It builds trust worth more than it costs.' },
      { style: 'space', size: 4 },
      { style: 'body', text: 'Some is already here: volunteers write Wikipedia and map the world on OpenStreetMap, tribal nations build their own networks, and nonprofits run Signal and Firefox.' },
    ] },
    // 4 — we've done this before (paper: how do we get public infrastructure? + why now)
    { blocks: [
      { style: 'heading', text: 'WE’VE DONE THIS BEFORE' },
      { style: 'space', size: 6 },
      { style: 'body', text: 'Libraries, public schools, and public radio began as local experiments. So did free school breakfast, after the Black Panthers fed thousands of children each morning. People fought for funding to make them last.' },
      { style: 'space', size: 4 },
      { style: 'body', text: 'In 1967, Congress created the Corporation for Public Broadcasting. It lost its funding and shut down, but the law still stands.' },
      { style: 'space', size: 4 },
      { style: 'body', text: 'Not all of it was for everyone. As Louis Massiah reminds us, a community “must not relinquish control over its destiny.” Public tech must be governed by the people it’s for.' },
    ] },
    // 5 — my breakup: findings
    { blocks: [
      { style: 'heading', text: 'BREAKING UP WITH GOOGLE' },
      { style: 'space', size: 6 },
      { style: 'body', text: 'Hi, I’m Emily. After 20+ years of Gmail, I’m breaking up with Google. Here’s what I’ve found.' },
      { style: 'space', size: 4 },
      { style: 'body', text: 'The easiest wins were already public: Libby, Kanopy, Firefox, DuckDuckGo. Libraries were already doing this work.' },
      { style: 'space', size: 4 },
      { style: 'body', text: 'Email was the hardest and most important. My Gmail logged me into everything, so I started there: I downloaded my data, bought my own .org address, and moved my email.' },
      { style: 'space', size: 4 },
      { style: 'body', text: 'It’s a process, not a clean break. Breaking up out loud is how we learn from each other.' },
    ] },
    // 6 — who controls it (paper: privacy vs sovereignty, resistance vs liberation)
    { blocks: [
      { style: 'heading', text: 'WHO CONTROLS IT?' },
      { style: 'space', size: 6 },
      { style: 'body', text: 'For now, I use Proton. It keeps my mail private, but it’s still a company. Privacy is about who can see my data. Sovereignty is about who sets the rules, and whether I can leave with what’s mine.' },
      { style: 'space', size: 4 },
      { style: 'body', text: 'Volunteer collectives like Disroot and Riseup come closer, because members decide together. But they’re small, and often closed to new members.' },
      { style: 'space', size: 4 },
      { style: 'body', text: 'Public tech could go further, accountable to everyone it touches. Until then, name your compromises. Honest beats perfect.' },
    ] },
    // 7 — start this week: concrete steps, easiest first
    { blocks: [
      { style: 'heading', text: 'START THIS WEEK' },
      { style: 'space', size: 6 },
      { style: 'small', text: '♥ 5 minutes: Make Firefox your default browser and DuckDuckGo your search engine. Turn off personalization.' },
      { style: 'space', size: 4 },
      { style: 'small', text: '♥ 10 minutes: Get a library card, then download Libby for books, and Kanopy, hoopla, or Freegal for films and music. They’re free, and each use supports your library.' },
      { style: 'space', size: 4 },
      { style: 'small', text: '♥ An hour: Download your Google data with Google Takeout and see what’s there.' },
      { style: 'space', size: 4 },
      { style: 'small', text: '♥ A weekend: Buy a .org address, about $10–20 a year. A .org is run by a nonprofit registry, and the address is yours: you can change email providers without changing it. Connect it to an email service like Proton, forward your Gmail to it, and start giving it out.' },
      { style: 'space', size: 4 },
      { style: 'small', text: '♥ Ongoing: Move your logins to your new address one at a time, and save the passwords in Firefox’s password manager.' },
      { style: 'space', size: 4 },
      { style: 'small', text: 'Each step still takes time, money, and skill. Public tech would make the good choice the easy one, for everyone.' },
    ] },
    // 8 — back cover: pass it on, the proposal, credits
    { blocks: [
      { style: 'heading', text: 'PASS IT ON' },
      { style: 'space', size: 6 },
      { style: 'small', text: 'This zine is a tiny first draft of a plan for public tech. Make it yours:' },
      { style: 'space', size: 4 },
      { style: 'small', text: '♥ Add your ideas to the blank panel.' },
      { style: 'small', text: '♥ Copy it, and make more.' },
      { style: 'small', text: '♥ Hand it to friends, librarians, teachers, your community board, your council member, your representatives in Congress, and Mayor Mamdani.' },
      { style: 'space', size: 4 },
      { style: 'small', text: 'Ask for a nonprofit email address for every New Yorker, public sign-in tools, workshops where people are, and funding that can’t be wiped out by small factions.' },
      { style: 'space', size: 4 },
      { style: 'small', text: 'Answer more questions or host a workshop: emilyreardon.org' },
      { style: 'small', text: 'Resistance happens in community, even when we feel alone.', at: 'bottom' },
      { style: 'space', size: 8 },
      { style: 'tiny', text: 'Made by Emily Reardon in kara lynch’s Digital Resistance course, Hunter College, CUNY.' },
      { style: 'tiny', text: '© 2026 Emily Reardon. Text and responses shared under CC BY-NC 4.0. Share with credit, never sell. Code written with help from Claude (Anthropic).' }
    ] }
  ]
};
