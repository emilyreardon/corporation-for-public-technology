// =====================================================================
//  THE QUESTIONS — this is the file you edit by hand.
//  The screen and the phone page both read from it.
//
//  Each question is one block between { and }, with:
//    id        a short name, letters, numbers and hyphens only. Every response is saved
//              with it, so once people have answered, don't change it: add a new
//              question instead.
//    short     a short name for the question, used in the zine's filename, e.g. SmallResistance.
//              Letters and numbers only, no spaces.
//    text      the question. Put *asterisks* around words to emphasize them on screen
//              (bold, with a white bar that wipes in behind them). The phone page
//              shows the same words without the asterisks.
//    inspired  who the question comes from, as a list. Each entry is one of:
//                { who: 'Name', work: 'Title', kind: 'book', year: '2020' }
//                    shows as:  Name, Title (book, 2020)
//                    kind says what it is: book, book chapter, essay, article,
//                    statement, film, video, TV, talk, project, syllabus
//                { who: 'Name', author: 'Author', work: 'Title', year: '2011' }
//                    for a group or movement written about by someone else;
//                    shows as:  Name, in Author's Title (2011)
//                { who: 'Name', quote: 'Words they said' }
//                    for a saying with no single published source;
//                    shows as:  Name, "Words they said"
//                { who: 'Name' }   when there's no single work to cite
//              Titles are shown in italics, in full, as the Digital Resistance syllabus
//              (kara lynch and Susana Loza) gives them. Each text is cited once, under the
//              question it fits best. Leave out year: when a work has no date. Leave the list empty, [], to show nothing.
//              Keep each list in alphabetical order, by surname for a person (bell hooks
//              under H) and by first word for a group (ACT UP under A).
//    note      your own note about why the question is here. Not shown anywhere.
//    bank      starting responses for this question, shown as older responses
//              until people add their own. Can be left as [].
//    bankDate  the month the bank responses date from, as 'YYYY-MM'.
//
//  TO ADD A QUESTION: copy one whole block, from { to }, paste it at the end of the
//  list, and change what's inside. Keep the comma between blocks.
//  The first question is the one the screen opens with.
//
//  Keep the quote marks, brackets and commas. Inside 'single quotes', write an
//  apostrophe as \' ; inside "double quotes" you can type it normally.
// =====================================================================

const QUESTIONS = [
  {
    id: '2026-11-big-tech',
    short: 'SmallResistance',
    text: "What do you do as a *small resistance* to *Big Tech*?",
    inspired: [
      { who: 'Lara Baladi', work: 'Archiving a Revolution in the Digital Age, Archiving as an Act of Resistance', kind: 'essay', year: '2016' },
      { who: 'Anthony Ryan Hatch', work: 'New Technologies of Resistance: Racial Power and Protest in the United States', kind: 'article', year: '2017' },
      { who: 'Ellen Spiro et al.', work: 'DiAna\'s Hair Ego: AIDS Info Up Front', kind: 'video', year: '1990' }
    ],
    note: 'The first question, from the film.',
    bank: [
      "Breaking up with Gmail, starting to date Proton and Thundermail.",
      "Learning and talking about the issues with Big Tech.",
      "Going no contact with Whole Foods."
    ],
    bankDate: '2026-11'
  },
  {
    id: 'public-version',
    short: 'PublicVersion',
    text: "What tech most needs a *public version*, one that *loves you*?",
    inspired: [
      { who: 'Noelani Arista, Sasha Costanza-Chock et al.', work: 'Against Reduction: Designing a Human Future with Machines', kind: 'book', year: '2021' },
      { who: 'Simone Browne', work: 'B\u00aeanding Blackness: Biometric Technology and the Surveillance of Blackness', kind: 'book chapter', year: '2015' },
      { who: 'Nick Estes', work: 'Fighting for Our Lives: #NoDAPL in Historical Context', kind: 'essay', year: '2016' },
      { who: 'Lina Hoshino, Gwyn Kirk and Deborah Lee', work: 'Living Along the Fenceline', kind: 'film', year: '2012' },
      { who: 'Suzanne Kite, with Corey Stover, Melita Stover Janis and Scott Benesiinaabandan', work: 'How to Build Anything Ethically', kind: 'essay', year: '2020' },
      { who: 'Lisa Nakamura', work: 'Cyberrace', kind: 'article', year: '2008' },
      { who: 'Project SaltBox', work: 'ICE Warehouse Tracker', kind: 'project', year: '2025\u2013' },
      { who: 'Hito Steyerl', work: 'In Defense of the Poor Image', kind: 'essay', year: '2009' },
      { who: 'Kim TallBear', work: 'A Sharpening of the Already Present: Settler Apocalypse 2020', kind: 'talk', year: '2020' },
      { who: 'Brande Victorian', work: 'AI Has an Inclusivity Problem', kind: 'article', year: '2023' }
    ],
    note: 'The gaps, as a list: what a city or a public tech corporation should build first. Replaces taken and tech-that-loves.',
    bank: [],
    bankDate: '2026-12'
  },
  {
    id: 'make-it-real',
    short: 'MakeItReal',
    text: "How can people and communities *make public tech real*? Who should we *ask*, and what can we *start*?",
    inspired: [
      { who: 'Joan Tarika Lewis', work: 'Black Panthers at 50: Women in the Black Panther Party', kind: 'video', year: '2017' },
      { who: 'Susana Loza', work: 'Hashtag Feminism, #SolidarityIsForWhiteWomen, and the Other #FemFuture', kind: 'article', year: '2014' },
      { who: 'Shola Lynch', work: 'Chisholm \'72: Unbought & Unbossed', kind: 'film', year: '2004' },
      { who: 'Iris Morales', work: 'Palante, Siempre Palante! The Young Lords', kind: 'film', year: '1996' },
      { who: 'Newsreel', work: 'Black Panther / San Francisco State On Fire', kind: 'film', year: '1969' },
      { who: 'Catherine Saalfield', work: 'On the Make: Activist Video Collectives', kind: 'essay', year: '1993' },
      { who: 'Testing the Limits Collective', work: 'Testing the Limits', kind: 'video', year: '1989' }
    ],
    note: 'Who to ask (the mayor, a council member, the library) and what to start (a library service, a workshop, a neighborhood network). Replaces demand. The Panthers\' breakfasts and the Young Lords\' garbage offensive were demands made to a city.',
    bank: [],
    bankDate: '2026-12'
  },
  {
    id: 'curriculum',
    short: 'Curriculum',
    text: "Let's build a *public tech curriculum*. What *readings, films, artists and tools* belong on it, and where can we find them?",
    inspired: [
      { who: 'Steve Goodman et al.', work: 'Drop It to the Youth: Community-Based Youth Video', kind: 'essay' },
      { who: 'Elisa Harkins', work: 'Teach Me a Song', kind: 'project', year: '2019' },
      { who: 'bell hooks', work: 'Teaching to Transgress: Education as the Practice of Freedom', kind: 'book', year: '1994' },
      { who: 'kara lynch and Susana Loza', work: 'Digital Resistance', kind: 'syllabus', year: '2017\u20132026' },
      { who: 'Louis Massiah and Monica Henriquez', work: 'TCB: The Toni Cade Bambara School of Organizing', kind: 'film', year: '2025' },
      { who: 'Imani Perry with bell hooks', work: 'Teaching to Transgress Today', kind: 'talk', year: '2014' }
    ],
    note: 'A shared syllabus, built by everyone who answers, adding the tech that the Digital Resistance syllabus is missing. Asks where to find things, not for links: links are held for review. Took in who-taught-you, Dec 2026.',
    bank: [],
    bankDate: '2026-11'
  },
  {
    id: 'next-question',
    short: 'NextQuestion',
    text: "Write the *next question*.",
    inspired: [
      { who: 'The Combahee River Collective', work: 'A Black Feminist Statement', kind: 'statement', year: '1977' },
      { who: 'Sasha Costanza-Chock', work: 'Design Justice', kind: 'book', year: '2020' },
      { who: 'DYKE TV', work: 'Incite! Provoke! And Organize!', kind: 'TV', year: '2004' },
      { who: 'Anna Everett', work: 'The Revolution Will Be Digitized', kind: 'article', year: '2002' },
      { who: 'Paper Tiger TV and Deep Dish TV', work: 'Operation Storm the Media', kind: 'TV', year: '1991' }
    ],
    note: 'Participants steer the work. Nothing about us without us.',
    bank: [],
    bankDate: '2026-11'
  }

  // ----- HIDDEN QUESTIONS (Dec 2026) -----
  // Not shown on the screen or phone, but their responses are kept and still appear on the
  // responses page under "Earlier questions". Their citations moved to the questions above.
  // To bring one back, move its block above this line, out of the /* */.
  /*
  {
    id: 'taken',
    short: 'Taken',
    text: "What has Big Tech *taken* from you, or from *where you live*?",
    inspired: [
      { who: 'Simone Browne', work: 'B\u00aeanding Blackness: Biometric Technology and the Surveillance of Blackness', kind: 'book chapter', year: '2015' },
      { who: 'Nick Estes', work: 'Fighting for Our Lives: #NoDAPL in Historical Context', kind: 'essay', year: '2016' },
      { who: 'Lina Hoshino, Gwyn Kirk and Deborah Lee', work: 'Living Along the Fenceline', kind: 'film', year: '2012' },
      { who: 'Lisa Nakamura', work: 'Cyberrace', kind: 'article', year: '2008' },
      { who: 'Project SaltBox', work: 'ICE Warehouse Tracker', kind: 'project', year: '2025\u2013' },
      { who: 'Hito Steyerl', work: 'In Defense of the Poor Image', kind: 'essay', year: '2009' },
      { who: 'Brande Victorian', work: 'AI Has an Inclusivity Problem', kind: 'article', year: '2023' }
    ],
    note: 'Grounds answers in place: land, water, rent, jobs, policing.',
    bank: [],
    bankDate: '2026-11'
  },
  {
    id: 'tech-that-loves',
    short: 'TechThatLovesYou',
    text: "What would *technology that loves you* do?",
    inspired: [
      { who: 'Noelani Arista, Sasha Costanza-Chock et al.', work: 'Against Reduction: Designing a Human Future with Machines', kind: 'book', year: '2021' },
      { who: 'Suzanne Kite, with Corey Stover, Melita Stover Janis and Scott Benesiinaabandan', work: 'How to Build Anything Ethically', kind: 'essay', year: '2020' },
      { who: 'Kim TallBear', work: 'A Sharpening of the Already Present: Settler Apocalypse 2020', kind: 'talk', year: '2020' }
    ],
    note: 'Moves from refusal to imagining relations. Ties to my own framing.',
    bank: [],
    bankDate: '2026-11'
  },
  {
    id: 'demand',
    short: 'Demand',
    text: "What is your *demand*, and *who* should hear it?",
    inspired: [
      { who: 'Joan Tarika Lewis', work: 'Black Panthers at 50: Women in the Black Panther Party', kind: 'video', year: '2017' },
      { who: 'Susana Loza', work: 'Hashtag Feminism, #SolidarityIsForWhiteWomen, and the Other #FemFuture', kind: 'article', year: '2014' },
      { who: 'Shola Lynch', work: 'Chisholm \'72: Unbought & Unbossed', kind: 'film', year: '2004' },
      { who: 'Iris Morales', work: 'Palante, Siempre Palante! The Young Lords', kind: 'film', year: '1996' },
      { who: 'Newsreel', work: 'Black Panther / San Francisco State On Fire', kind: 'film', year: '1969' },
      { who: 'Catherine Saalfield', work: 'On the Make: Activist Video Collectives', kind: 'essay', year: '1993' },
      { who: 'Testing the Limits Collective', work: 'Testing the Limits', kind: 'video', year: '1989' }
    ],
    note: 'Produces collective demands you can deliver to a council or institution. The Panthers\' breakfasts and the Young Lords\' garbage offensive were demands made to a city.',
    bank: [],
    bankDate: '2026-11'
  },
  {
    id: 'who-taught-you',
    short: 'WhoTaughtYou',
    text: "Who *taught you* to use technology? What did they teach you that's meaningful to *imagining alternatives* to Big Tech?",
    inspired: [
      { who: 'Steve Goodman et al.', work: 'Drop It to the Youth: Community-Based Youth Video', kind: 'essay' },
      { who: 'Elisa Harkins', work: 'Teach Me a Song', kind: 'project', year: '2019' },
      { who: 'bell hooks', work: 'Teaching to Transgress: Education as the Practice of Freedom', kind: 'book', year: '1994' }
    ],
    note: 'Makes my social learning theory visible. Builds a lineage.',
    bank: [],
    bankDate: '2026-11'
  },
  {
    id: 'offer-need',
    short: 'OfferNeed',
    text: "What could you *offer* someone this week? What do you *need help* with?",
    inspired: [
      { who: 'Joan Tarika Lewis', work: 'Black Panthers at 50: Women in the Black Panther Party', kind: 'video', year: '2017' },
      { who: 'Iris Morales', work: 'Palante, Siempre Palante! The Young Lords', kind: 'film', year: '1996' },
      { who: 'Newsreel', work: 'Black Panther / San Francisco State On Fire', kind: 'film', year: '1969' }
    ],
    note: 'Offers and needs can be matched at the venue. Mutual aid, not just expression.',
    bank: [],
    bankDate: '2026-11'
  }
  */
];
