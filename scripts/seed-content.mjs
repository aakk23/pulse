/**
 * Pulse — Idempotent Curated Content Seed Script
 * Creates 8 distinct curated accounts and populates 500 varied, authentic posts
 * covering trending topics, daily quotes, movie reviews, books, design, and tech.
 *
 * Usage: node scripts/seed-content.mjs
 */

import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";

function unquote(v) {
  v = v.trim();
  if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) {
    return v.slice(1, -1).trim();
  }
  return v;
}

function loadEnv() {
  const envPath = path.resolve(process.cwd(), ".env.local");
  const raw = fs.readFileSync(envPath, "utf8");
  const out = {};
  for (const line of raw.split(/\r?\n/)) {
    if (!line || line.startsWith("#") || !line.includes("=")) continue;
    const i = line.indexOf("=");
    out[line.slice(0, i).trim()] = unquote(line.slice(i + 1));
  }
  return out;
}

// Deterministic pseudo-random helper so output is reproducible
let seed = 20261223;
function rand() {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return seed / 0xffffffff;
}
function pick(arr) {
  return arr[Math.floor(rand() * arr.length)];
}
function shuffle(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}
function extractTags(body) {
  const seen = new Set();
  const matches = body.match(/(?:^|\s)#([a-zA-Z0-9_]{1,64})/g) ?? [];
  const out = [];
  for (const m of matches) {
    const t = m.trim().slice(1).toLowerCase();
    if (/^\d+$/.test(t) || seen.has(t)) continue;
    seen.add(t);
    out.push(t);
  }
  return out.slice(0, 10);
}

const ACCOUNTS = [
  {
    handle: "signal_daily",
    displayName: "Signal Daily",
    email: "curator+signal_daily@pulse.local",
    bio: "Short dispatches on AI, tech, space, and what's actually shifting right now. Zero clickbait.",
    count: 65,
  },
  {
    handle: "cinephile_club",
    displayName: "Cinephile Club",
    email: "curator+cinephile_club@pulse.local",
    bio: "Sharp movie reviews, cinematography notes, and director spotlights. One rating, zero fluff.",
    count: 65,
  },
  {
    handle: "daily_aphorism",
    displayName: "Daily Aphorism",
    email: "curator+daily_aphorism@pulse.local",
    bio: "One clean line worth keeping each morning. Stoicism, craft, patience, and perspective.",
    count: 65,
  },
  {
    handle: "boxoffice_pulse",
    displayName: "Box Office Pulse",
    email: "curator+boxoffice_pulse@pulse.local",
    bio: "Weekend sleepers, underrated thrillers, sci-fi marathons, and theater energy.",
    count: 60,
  },
  {
    handle: "builders_log",
    displayName: "Builders Log",
    email: "curator+builders_log@pulse.local",
    bio: "Notes from shipping software. Postgres, TypeScript, indie hacking, and boring architecture that scales.",
    count: 65,
  },
  {
    handle: "mindful_lines",
    displayName: "Mindful Lines",
    email: "curator+mindful_lines@pulse.local",
    bio: "Calm ambition, deep work, and daily reminders to protect your attention.",
    count: 60,
  },
  {
    handle: "culture_radar",
    displayName: "Culture Radar",
    email: "curator+culture_radar@pulse.local",
    bio: "Design, music albums, architecture, and internet culture moments worth talking about.",
    count: 60,
  },
  {
    handle: "night_reader",
    displayName: "Night Reader",
    email: "curator+night_reader@pulse.local",
    bio: "Book passages, forgotten history, philosophy, and late-night thoughts worth bookmarking.",
    count: 60,
  },
];

// ─── Rich Content Generators (unique, realistic, <= 280 chars) ────────────────

function generateSignalDaily(n) {
  const hero = [
    "Small, fast models running locally just crossed the usefulness threshold for real daily workflows. Latency changes how you think. #ai #tech",
    "The quiet shift in software this year: people are deleting bloated SaaS subscriptions and shipping lean single-purpose tools instead. #trending #tech",
    "Solar + grid-scale batteries just posted another record quarter globally. Energy economics move slowly, then all at once. #trending #science",
    "Every time compute gets 10x cheaper, a category nobody took seriously becomes inevitable overnight. #ai #startups",
    "Notice how the best consumer apps right now feel calm? No flashing badges, no clutter, just fast feedback loops. #design #trending",
    "Real-time translation earbuds went from sci-fi demo to pocket utility in less than 3 years. Wild curve to watch. #tech #ai",
    "The browser is quietly becoming the only operating system most people need again—and local-first sync is the missing piece. #tech #webdev",
    "Unpopular opinion: 90% of 'AI agent' demos fail because the underlying API contracts are messy, not because the model is weak. #ai #engineering",
    "Reusability in spaceflight changed the entire math of orbit. Watching cargo launches feel routine still blows my mind. #space #trending",
    "High-speed rail vs short-haul flights isn't a culture debate—it's a pure math problem on door-to-door time. #trending #cities",
  ];
  const topics = [
    "open-weight reasoning models",
    "edge inference under 50ms",
    "solid-state EV batteries",
    "autonomous maritime shipping",
    "local-first web apps",
    "micro-satellite broadband",
    "nuclear SMR timelines",
    "voice-first computing",
    "hardware passkeys replacing passwords",
    "synthetic biology drug discovery",
    "precision agriculture drones",
    "real-time video compression",
    "ARM laptops dominating battery life",
    "distributed SQLite at the edge",
    "zero-knowledge identity proofs",
    "sodium-ion grid storage",
    "compact AR glasses",
    "desalination energy breakthroughs",
    "automated warehouse robotics",
    "sub-dollar IoT sensors",
  ];
  const angles = [
    "The headline hides the real story:",
    "Quietly trending among engineers today:",
    "Worth tracking closely this quarter:",
    "Most people are still underestimating",
    "Funny how fast the consensus flipped on",
    "The biggest bottleneck left for",
    "What finally unlocked adoption for",
    "If you only follow one trend this month, watch",
    "We are about 12 months from",
    "A surprisingly grounded take on",
  ];
  const payoffs = [
    "cost curves drop way faster than hype cycles suggest. #trending #tech",
    "teams care less about demos and more about boring reliability. #ai #tech",
    "distribution beats raw benchmark scores almost every time. #startups #trending",
    "latency feels like magic once you cross under 100ms. #tech #design",
    "the winners are simplifying workflows, not adding more buttons. #trending #product",
    "unit economics finally pencil out without heavy subsidies. #science #trending",
    "developers choose whatever removes the most configuration. #tech #engineering",
    "reliability in the real world is the new moat. #ai #startups",
    "small focused teams are out-shipping huge orgs again. #indiehacker #trending",
    "interoperability is quietly beating walled gardens. #tech #trending",
  ];

  const used = new Set(hero);
  const out = [...hero];
  let guard = 0;
  while (out.length < n && guard < 1000) {
    guard++;
    const post = `${pick(angles)} ${pick(topics)} — ${pick(payoffs)}`;
    if (post.length <= 280 && !used.has(post)) {
      used.add(post);
      out.push(post);
    }
  }
  return out.slice(0, n);
}

function generateCinephileClub(n) {
  const hero = [
    "Arrival (2016) — 9.5/10. Proof that sci-fi hits hardest when the central puzzle is grief and language, not explosions. #moviereviews #cinema",
    "Parasite (2019) — 10/10. Every single frame blocks class tension like a masterclass. Not a wasted cut in 132 minutes. #moviereviews #film",
    "Heat (1995) — 9.5/10. That diner scene still plays louder than most modern action finales. Pure craft. #cinema #moviereviews",
    "Dune: Part Two (2024) — 9/10. Scale that actually feels heavy. Villeneuve makes desert silence sound gigantic. #scifi #moviereviews",
    "Memories of Murder (2003) — 9.5/10. Dark humor folding straight into dread. That final stare haunts you for days. #film #moviereviews",
    "Blade Runner 2049 (2017) — 9/10. Roger Deakins turned every orange dust storm and neon corridor into a painting. #cinema #scifi",
    "Whiplash (2014) — 9.5/10. Edited like a thriller, scored like a fight night. Impossible to look away. #moviereviews #film",
    "Spirited Away (2001) — 10/10. Miyazaki trusts silence and curiosity more than any studio in Hollywood. #cinema #animation",
    "Zodiac (2007) — 9/10. Fincher made obsession itself the villain. The basement scene takes years off your life. #film #moviereviews",
    "In the Mood for Love (2000) — 10/10. Rain, corridors, and everything two people refuse to say out loud. #cinema #film",
  ];
  const movies = [
    ["Interstellar (2014)", "9/10", "Hans Zimmer's organ turns orbital math into pure heartbreak"],
    ["No Country for Old Men (2007)", "9.5/10", "zero score makes every desert footstep terrifying"],
    ["Past Lives (2023)", "9/10", "devastating restraint in every glance and cab ride"],
    ["Children of Men (2006)", "9.5/10", "those unbroken tracking shots remain unmatched"],
    ["Oppenheimer (2023)", "9/10", "a 3-hour courtroom thriller disguised as a biopic"],
    ["The Social Network (2010)", "9.5/10", "razor-sharp dialogue paced like a heist movie"],
    ["Ex Machina (2014)", "9/10", "three characters in one glass house outshine $200M blockbusters"],
    ["Se7en (1995)", "9/10", "rain-soaked dread where the city feels like an antagonist"],
    ["The Prestige (2006)", "9/10", "every rewatch flips the story inside out"],
    ["Prisoners (2013)", "9/10", "relentless tension that refuses easy moral comfort"],
    ["Spider-Verse (2018)", "9.5/10", "freed mainstream animation from playing it safe"],
    ["Sicario (2015)", "9/10", "the border crossing sequence is a clinic in suspense"],
    ["Eternal Sunshine (2004)", "9.5/10", "heartbreak rendered as collapsing living rooms"],
    ["Mad Max: Fury Road (2015)", "9.5/10", "pure visual storytelling at 90 miles an hour"],
    ["Before Sunrise (1995)", "9/10", "just two people walking through Vienna and talking—magic"],
    ["Oldboy (2003)", "9/10", "operatic rage with choreography burned into memory"],
    ["The Godfather II (1974)", "10/10", "watching Michael freeze emotionally frame by frame"],
    ["Her (2013)", "9/10", "warm pastel sci-fi that aged eerily well"],
    ["Goodfellas (1990)", "9.5/10", "kinetic camera energy that never lets the myth breathe"],
    ["Incendies (2010)", "9/10", "a slow burn ending that leaves the whole room silent"],
    ["Drive (2011)", "8.5/10", "neon minimalism and a synth score that sets the mood instantly"],
    ["Pulp Fiction (1994)", "9.5/10", "dialogue so electric you forget the plot is scrambled"],
    ["The Holdovers (2023)", "8.5/10", "cozy, bittersweet 70s warmth done with total sincerity"],
    ["Dunkirk (2017)", "8.5/10", "time itself turned into a ticking metronome"],
    ["Taxi Driver (1976)", "9.5/10", "lonely night-shift insomnia captured on wet asphalt"],
  ];
  const closers = [
    "Essential big-screen energy. #moviereviews #cinema",
    "Still holds up better than 95% of new releases. #film #moviereviews",
    "Put your phone in another room before pressing play. #cinema #film",
    "The sound design alone deserves a rewatch. #moviereviews #film",
    "A reminder of why tight editing beats runtime. #cinema #moviereviews",
    "Best experienced with lights off and zero distractions. #film #moviereviews",
  ];
  const used = new Set(hero);
  const out = [...hero];
  let guard = 0;
  while (out.length < n && guard < 1000) {
    guard++;
    const [title, rating, note] = pick(movies);
    const post = `${title} — ${rating}. ${note[0].toUpperCase()}${note.slice(1)}. ${pick(closers)}`;
    if (post.length <= 280 && !used.has(post)) {
      used.add(post);
      out.push(post);
    }
  }
  return out.slice(0, n);
}

function generateDailyAphorism(n) {
  const hero = [
    "Clarity is kindness. Say the simple thing plainly and watch how much friction vanishes. #dailyquote #mindset",
    "You rarely need more motivation. You almost always need a smaller first step and fewer open tabs. #dailyquote #focus",
    "How you spend your ordinary Tuesdays eventually becomes your entire life. #dailyquote #stoicism",
    "Patience is not waiting passively. It is staying steady while compounding does the heavy lifting. #dailyquote #mindset",
    "The courage to be a beginner for six months unlocks the skills people admire for a decade. #dailyquote #focus",
    "A calm mind hears signals that a rushed mind mistakes for noise. #dailyquote #stoicism",
    "Don't confuse movement with progress. Stillness in the right direction beats sprinting in circles. #dailyquote #mindset",
    "Taste is built by studying the masters long enough to notice what they left out. #dailyquote #design",
    "Protect your mornings like they belong to the person you want to become. #dailyquote #focus",
    "Consistency doesn't feel dramatic on day 12. It feels undeniable on day 300. #dailyquote #mindset",
  ];
  const starts = [
    "Quiet truth:",
    "Morning reminder:",
    "Note to self:",
    "Worth keeping:",
    "Daily line:",
    "Short reminder:",
    "Remember this:",
    "Small rule:",
  ];
  const cores = [
    "depth always beats volume over a long enough horizon.",
    "what you refuse to tolerate defines your standards more than what you praise.",
    "focus is saying no to ten good ideas so one great one can breathe.",
    "rest is part of the rhythm, not a reward for burning out.",
    "curiosity travels farther than certainty.",
    "the obstacle is usually feedback wearing an intimidating coat.",
    "good habits shrink the distance between intention and identity.",
    "simplicity is hard work disguised as effortlessness.",
    "momentum starts the moment you close the loophole.",
    "listen twice as carefully to people who have nothing to sell you.",
    "direction matters more than speed when the road is long.",
    "your attention is your rarest currency—spend it deliberately.",
    "finished work teaches lessons that planning never will.",
    "peace grows the day you stop auditing everyone else's pace.",
    "craft shows up in the details nobody sees at a glance.",
    "courage is feeling the doubt and sending the work anyway.",
  ];
  const tags = [
    "#dailyquote #stoicism",
    "#dailyquote #mindset",
    "#dailyquote #focus",
    "#stoicism #philosophy",
    "#mindset #productivity",
  ];
  const used = new Set(hero);
  const out = [...hero];
  let guard = 0;
  while (out.length < n && guard < 1000) {
    guard++;
    const post = `${pick(starts)} ${pick(cores)} ${pick(tags)}`;
    if (post.length <= 280 && !used.has(post)) {
      used.add(post);
      out.push(post);
    }
  }
  return out.slice(0, n);
}

function generateBoxOfficePulse(n) {
  const hero = [
    "Weekend watchlist pick: pair 'Ex Machina' with 'Coherence' for a zero-budget sci-fi double feature that bends your brain. #scifi #moviereviews",
    "Audiences aren't tired of going to theaters—they're tired of flat lighting and homework required before watching. #film #trending",
    "Best sub-100-minute thrillers belong in their own hall of fame. Tight pacing is a superpower. #moviereviews #cinema",
    "Rewatch check: 'Edge of Tomorrow' might be the most purely fun sci-fi action film of the last 15 years. #scifi #film",
    "A great movie trailer gives you the mood and hides the third act. Bring that art back. #cinema #trending",
    "Underrated genre: quiet competence porn—'Spotlight', 'Apollo 13', 'Margin Call'. Smart people solving hard problems. #moviereviews #film",
    "Practical miniatures and on-location light age 10x better than rushed CGI clouds. #cinema #film",
    "Hot take: mid-budget dramas are coming back strong because people crave human-scale stories again. #trending #film",
  ];
  const formats = [
    "Double feature idea:",
    "Rewatch recommendation:",
    "Theater observation:",
    "Hot take:",
    "Genre spotlight:",
    "Friday night pick:",
    "Underrated detail:",
    "Box office trend:",
  ];
  const bodies = [
    "tight 95-minute thrillers keep winning word-of-mouth over bloated 160-minute epics.",
    "original sci-fi with a sharp hook consistently outperforms tired franchise reboots.",
    "directors shooting on 35mm bring back a warmth digital flatness can't fake.",
    "'The Nice Guys' (2016) remains one of the sharpest buddy comedies ever written.",
    "'Shutter Island' hits completely differently when you know every single clue up front.",
    "'Gattaca' predicted modern bio-anxiety better than almost any film from the 90s.",
    "'Nightcrawler' turns Los Angeles neon into something unforgettable and unsettling.",
    "'Knives Out' reminded everyone how joyful a cozy, clever mystery feels in a packed crowd.",
    "great needle drops aren't random hits—they reframe the entire emotional beat of a scene.",
    "soundtracks you hum walking out to the parking lot double a movie's shelf life.",
    "animated features made for adults are quietly becoming the boldest cinema around.",
    "audience word-of-mouth still beats a massive opening-weekend ad blitz.",
    "'Collateral' (2004) proves digital night cinematography can look painterly when intentional.",
    "'Everything Everywhere All at Once' showed maximalist absurdity can still carry a tender heart.",
    "non-English thrillers from Korea, Spain, and France remain the best kept secrets for movie nights.",
  ];
  const tags = [
    "#moviereviews #cinema",
    "#film #scifi",
    "#cinema #trending",
    "#moviereviews #film",
  ];
  const used = new Set(hero);
  const out = [...hero];
  let guard = 0;
  while (out.length < n && guard < 1000) {
    guard++;
    const post = `${pick(formats)} ${pick(bodies)} ${pick(tags)}`;
    if (post.length <= 280 && !used.has(post)) {
      used.add(post);
      out.push(post);
    }
  }
  return out.slice(0, n);
}

function generateBuildersLog(n) {
  const hero = [
    "Postgres + Redis + clean indexes gets you way further than most architectures pretending to be Netflix on day one. #postgres #buildinpublic",
    "Keyset pagination (created_at, id) instead of OFFSET saves you from painful full-table scans the moment your feed grows. #postgres #engineering",
    "Shipping a crisp v1 to 50 real users teaches more than 6 months perfecting abstractions in private. #indiehacker #buildinpublic",
    "Best performance optimization in web apps: delete half the client JavaScript and cache the hot read paths for 60 seconds. #webdev #tech",
    "Strict TypeScript feels slower for 2 days and saves you 200 debugging hours over the next year. #typescript #engineering",
    "Every time you reach for a new microservice, ask if a well-structured module and a Postgres transaction do the job cleaner. #tech #startups",
    "Free tiers today are wild: you can launch globally with auth, Postgres, Redis, and edge compute for $0 before making your first dollar. #indiehacker #buildinpublic",
    "Good API contracts age gracefully. Keep envelopes uniform, validate at the boundary, and version from /v1. #engineering #typescript",
  ];
  const openers = [
    "Ship note:",
    "Architecture tip:",
    "Indie lesson:",
    "DB wisdom:",
    "Code review takeaway:",
    "Builder log:",
    "Lesson learned:",
    "Hot take:",
  ];
  const mids = [
    "denormalize counters only when you update them inside atomic database transactions.",
    "never store raw impression rows in your primary free-tier Postgres—aggregate or use TTL caches.",
    "optimistic UI updates turn average web apps into snappy native-feeling products.",
    "rate-limiting mutations early prevents a single noisy client from wrecking your whole bill.",
    "observability matters before you optimize—measure p95 latency before guessing bottlenecks.",
    "readable error messages convert frustrated users into loyal bug reporters.",
    "good default themes beat complicated settings screens every single time.",
    "boring, battle-tested databases beat shiny hype when you're sleeping at 3am.",
    "one solid integration test covering auth + RLS catches more real bugs than 50 shallow mocks.",
    "keep your recommendation weights in a single config file so tuning never touches API logic.",
    "small daily commits compound faster than heroic weekend rewrites.",
    "design your mobile-ready JSON API once and let web and native share it cleanly.",
    "RLS policies should always use (select auth.uid()) so Postgres caches the evaluation plan.",
    "foreign keys without covering indexes silently hurt deletes as tables grow.",
  ];
  const tags = [
    "#buildinpublic #indiehacker",
    "#postgres #tech",
    "#typescript #engineering",
    "#startups #buildinpublic",
  ];
  const used = new Set(hero);
  const out = [...hero];
  let guard = 0;
  while (out.length < n && guard < 1000) {
    guard++;
    const post = `${pick(openers)} ${pick(mids)} ${pick(tags)}`;
    if (post.length <= 280 && !used.has(post)) {
      used.add(post);
      out.push(post);
    }
  }
  return out.slice(0, n);
}

function generateMindfulLines(n) {
  const hero = [
    "One focused 90-minute block before checking any feed beats six fragmented hours of shallow busyness. #focus #productivity",
    "Silence notifications for one week and notice which apps genuinely earn your attention back. #mindset #focus",
    "Energy management beats time management. Do your sharpest creative work when your brain is actually awake. #productivity #mindset",
    "Walking outside without headphones resets creative blocks faster than staring harder at the screen. #focus #mindset",
    "A tidy desk isn't perfectionism—it's one less tiny tax on your working memory. #productivity #design",
    "Say 'let me think about that' more often. Instant yeses steal tomorrow's calm. #mindset #stoicism",
  ];
  const openers = [
    "Reset check:",
    "Focus cue:",
    "Calm habit:",
    "Evening note:",
    "Daily practice:",
    "Attention rule:",
    "Simple shift:",
  ];
  const mids = [
    "write tomorrow's single top priority before shutting your laptop tonight.",
    "treat shallow tasks in one afternoon batch instead of letting them puncture your whole day.",
    "close every tab unrelated to the current sentence or problem.",
    "drink water and step into sunlight before reaching for your phone.",
    "protect one screen-free hour before sleep and watch how fast your focus rebounds.",
    "slow down your breathing when a tiny inconvenience feels urgent.",
    "trade one hour of endless scrolling for 20 pages of a book that outlived its decade.",
    "measure the day by depth of attention, not count of checked boxes.",
    "leave phone chargers outside the bedroom for a week—game changer.",
    "give yourself permission to finish slightly imperfect work and move forward cleanly.",
    "unfollowing noisy accounts is the cheapest mental upgrade available.",
    "deep work feels awkward for the first 12 minutes, then effortless.",
  ];
  const tags = [
    "#focus #mindset",
    "#productivity #focus",
    "#mindset #stoicism",
    "#productivity #mindset",
  ];
  const used = new Set(hero);
  const out = [...hero];
  let guard = 0;
  while (out.length < n && guard < 1000) {
    guard++;
    const post = `${pick(openers)} ${pick(mids)} ${pick(tags)}`;
    if (post.length <= 280 && !used.has(post)) {
      used.add(post);
      out.push(post);
    }
  }
  return out.slice(0, n);
}

function generateCultureRadar(n) {
  const hero = [
    "Warm analog colors, paper textures, and readable typography are making a huge comeback across web design. People are tired of sterile glass soup. #design #trending",
    "Great typography alone handles 80% of visual hierarchy before you touch a single shadow or gradient. #design #culture",
    "Listening to a full album front-to-back without skipping feels like a quiet rebellion right now. #music #culture",
    "Minimalist architecture looks gorgeous in photos; warm wood, plants, and natural light feel gorgeous to actually live in. #design #culture",
    "Short text posts age better than noisy video feeds—a single good sentence travels straight to your brain in two seconds. #culture #trending",
    "The best product brands right now look like independent magazines instead of enterprise dashboards. #design #startups",
  ];
  const openers = [
    "Design note:",
    "Culture pulse:",
    "Spotted lately:",
    "Music thought:",
    "Creative radar:",
    "Aesthetic shift:",
    "Trend watch:",
  ];
  const mids = [
    "brutalist mono numbers paired with friendly geometric sans fonts feel ridiculously crisp.",
    "warm alabaster light modes are gently replacing blinding #FFFFFF everywhere.",
    "small curated communities are beating gigantic chaotic public feeds on actual joy.",
    "vinyl sales keep climbing because people miss holding art they actually love.",
    "generous negative space always signals confidence faster than loud banners.",
    "tiny thoughtful micro-interactions make digital tools feel handcrafted.",
    "long-form essays and crisp 280-char notes complement each other better than either alone.",
    "film photography keeps teaching digital creators the value of waiting before clicking.",
    "boutique indie magazines are setting the visual tone for modern tech brands.",
    "human curation is becoming the rarest luxury online.",
    "colors with warmth—vermilion, amber, terracotta—feel alive after years of corporate blue.",
    "city third-places like quiet libraries and late-night cafes are thriving again.",
  ];
  const tags = [
    "#design #culture",
    "#culture #trending",
    "#music #culture",
    "#design #trending",
  ];
  const used = new Set(hero);
  const out = [...hero];
  let guard = 0;
  while (out.length < n && guard < 1000) {
    guard++;
    const post = `${pick(openers)} ${pick(mids)} ${pick(tags)}`;
    if (post.length <= 280 && !used.has(post)) {
      used.add(post);
      out.push(post);
    }
  }
  return out.slice(0, n);
}

function generateNightReader(n) {
  const hero = [
    "Marcus Aurelius wrote Meditations as a private notebook—never expecting anyone to read it. Maybe the truest writing always sounds that unguarded. #books #stoicism",
    "Reading old books protects you from assuming today's anxieties are brand new. Humans have been remarkably consistent for 2,000 years. #books #history",
    "Seneca's sharpest reminder: we suffer more often in imagination than in reality. #stoicism #books",
    "A great book doesn't just give you answers; it upgrades the questions running quietly in the background of your mind. #books #philosophy",
    "Re-reading five extraordinary books beats skimming fifty forgettable ones every single time. #books #mindset",
    "History's funniest pattern: almost every breakthrough looked ridiculous to experts five minutes before it looked obvious. #history #philosophy",
  ];
  const openers = [
    "Margin note:",
    "Book nugget:",
    "Late-night thought:",
    "History footnote:",
    "Philosophy bite:",
    "Underlined tonight:",
    "Reading reflection:",
  ];
  const mids = [
    "good biographies shorten decades of trial and error into a single weekend of reading.",
    "most arguments online are people debating completely different definitions of the same word.",
    "writing down one sentence per chapter turns passive reading into permanent memory.",
    "the printing press didn't just spread books—it sparked entirely new ways of organizing thought.",
    "great essayists make complicated truths feel like an effortless conversation over coffee.",
    "understanding incentives explains 80% of puzzling human behavior.",
    "patience with slow books rebuilds the attention muscle quick feeds erode.",
    "keep a commonplace book of your favorite quotes—future you will treasure every page.",
    "philosophy stops feeling abstract the moment you actually test it during a hard week.",
    "civilizations that invested in public libraries left footprints that lasted millennia.",
    "clear writing is simply clear thinking made visible.",
    "sometimes the best productivity hack is closing the laptop and opening a 100-year-old novel.",
  ];
  const tags = [
    "#books #philosophy",
    "#books #history",
    "#stoicism #books",
    "#philosophy #mindset",
  ];
  const used = new Set(hero);
  const out = [...hero];
  let guard = 0;
  while (out.length < n && guard < 1000) {
    guard++;
    const post = `${pick(openers)} ${pick(mids)} ${pick(tags)}`;
    if (post.length <= 280 && !used.has(post)) {
      used.add(post);
      out.push(post);
    }
  }
  return out.slice(0, n);
}

const GENERATORS = {
  signal_daily: generateSignalDaily,
  cinephile_club: generateCinephileClub,
  daily_aphorism: generateDailyAphorism,
  boxoffice_pulse: generateBoxOfficePulse,
  builders_log: generateBuildersLog,
  mindful_lines: generateMindfulLines,
  culture_radar: generateCultureRadar,
  night_reader: generateNightReader,
};

async function main() {
  const env = loadEnv();
  const url = env.NEXT_PUBLIC_SUPABASE_URL;
  const key = env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    console.error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env.local");
    process.exit(1);
  }

  const admin = createClient(url, key, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  console.log("1. Creating or fetching 8 curated accounts...");
  const { data: existingList } = await admin.auth.admin.listUsers({ perPage: 200 });
  const existingByEmail = new Map((existingList?.users ?? []).map((u) => [u.email, u]));

  const profileByHandle = new Map();

  for (const acc of ACCOUNTS) {
    let user = existingByEmail.get(acc.email);
    if (!user) {
      const { data, error } = await admin.auth.admin.createUser({
        email: acc.email,
        password: crypto.randomBytes(24).toString("hex"),
        email_confirm: true,
        user_metadata: { handle: acc.handle, display_name: acc.displayName },
      });
      if (error) {
        console.error(`Failed creating ${acc.handle}:`, error);
        process.exit(1);
      }
      user = data.user;
    }

    // Ensure profile fields match persona cleanly
    const { error: profErr } = await admin
      .from("profiles")
      .update({
        handle: acc.handle,
        display_name: acc.displayName,
        bio: acc.bio,
      })
      .eq("id", user.id);
    if (profErr) {
      console.error(`Failed updating profile ${acc.handle}:`, profErr);
      process.exit(1);
    }

    profileByHandle.set(acc.handle, { id: user.id, ...acc });
  }

  // Idempotency check: skip if curated posts already exist
  const curatorIds = Array.from(profileByHandle.values()).map((p) => p.id);
  const { count: existingCuratorPosts } = await admin
    .from("posts")
    .select("id", { count: "exact", head: true })
    .in("author_id", curatorIds)
    .is("deleted_at", null);

  if ((existingCuratorPosts ?? 0) >= 450) {
    console.log(`Already seeded (${existingCuratorPosts} curated posts found). Skipping inserts.`);
    return;
  }

  console.log("2. Generating 500 unique posts across 8 voices...");
  const nowMs = Date.now();
  const postDrafts = [];

  for (const acc of ACCOUNTS) {
    const profile = profileByHandle.get(acc.handle);
    const bodies = GENERATORS[acc.handle](acc.count);
    for (const body of bodies) {
      // Realistic time distribution: rich last 24h for Trending + 14-day tail
      const r = rand();
      let ageMs;
      if (r < 0.08) ageMs = rand() * 3_600_000; // last 1h (~40 posts)
      else if (r < 0.22) ageMs = (1 + rand() * 5) * 3_600_000; // 1-6h (~70 posts)
      else if (r < 0.44) ageMs = (6 + rand() * 18) * 3_600_000; // 6-24h (~110 posts)
      else ageMs = (24 + rand() * 13 * 24) * 3_600_000; // 1-14d (~280 posts)

      postDrafts.push({
        id: crypto.randomUUID(),
        author_id: profile.id,
        body,
        tags: extractTags(body),
        created_at: new Date(nowMs - ageMs).toISOString(),
      });
    }
  }

  // Shuffle so timestamps & authors interleave naturally
  const orderedDrafts = shuffle(postDrafts);
  console.log(`   Prepared ${orderedDrafts.length} posts.`);

  // 3. Insert posts in batches of 100
  console.log("3. Inserting posts...");
  for (let i = 0; i < orderedDrafts.length; i += 100) {
    const batch = orderedDrafts.slice(i, i + 100).map((d) => ({
      id: d.id,
      author_id: d.author_id,
      body: d.body,
      created_at: d.created_at,
    }));
    const { error } = await admin.from("posts").insert(batch);
    if (error) {
      console.error("Post batch insert failed:", error);
      process.exit(1);
    }
  }

  // 4. Upsert hashtags and link post_hashtags
  console.log("4. Indexing hashtags...");
  const allTags = new Set();
  for (const d of orderedDrafts) for (const t of d.tags) allTags.add(t);

  const tagRows = Array.from(allTags).map((tag) => ({ tag }));
  await admin.from("hashtags").upsert(tagRows, { onConflict: "tag" });

  const { data: fetchedTags } = await admin.from("hashtags").select("id, tag");
  const tagIdByName = new Map((fetchedTags ?? []).map((t) => [String(t.tag).toLowerCase(), t.id]));

  const linkRows = [];
  for (const d of orderedDrafts) {
    for (const t of d.tags) {
      const hid = tagIdByName.get(t);
      if (hid) linkRows.push({ post_id: d.id, hashtag_id: hid, created_at: d.created_at });
    }
  }

  for (let i = 0; i < linkRows.length; i += 250) {
    const { error } = await admin
      .from("post_hashtags")
      .upsert(linkRows.slice(i, i + 250), { onConflict: "post_id,hashtag_id" });
    if (error) console.warn("post_hashtags batch warn:", error.message);
  }

  // 5. Realistic curator follow graph
  console.log("5. Creating curator follow graph...");
  const followRows = [];
  for (const a of curatorIds) {
    for (const b of curatorIds) {
      if (a === b) continue;
      if (rand() < 0.72) followRows.push({ follower_id: a, following_id: b });
    }
  }
  await admin.from("follows").upsert(followRows, { onConflict: "follower_id,following_id" });

  // 6. Realistic likes & bookmarks from curators (creates varied social proof & viral peaks!)
  console.log("6. Adding realistic likes & bookmarks...");
  const likeRows = [];
  const bookmarkRows = [];
  for (const d of orderedDrafts) {
    // Power-law engagement probability: some posts blow up, most get 1-4 likes
    const hot = rand() < 0.16;
    const targetLikes = hot ? 5 + Math.floor(rand() * 3) : Math.floor(rand() * 4);
    const likers = shuffle(curatorIds.filter((id) => id !== d.author_id)).slice(0, targetLikes);
    for (const uid of likers) {
      likeRows.push({ user_id: uid, post_id: d.id });
    }
    if (hot || rand() < 0.18) {
      const savers = shuffle(curatorIds.filter((id) => id !== d.author_id)).slice(
        0,
        1 + Math.floor(rand() * 2)
      );
      for (const uid of savers) {
        bookmarkRows.push({ user_id: uid, post_id: d.id });
      }
    }
  }

  for (let i = 0; i < likeRows.length; i += 250) {
    await admin.from("likes").upsert(likeRows.slice(i, i + 250), { onConflict: "user_id,post_id" });
  }
  for (let i = 0; i < bookmarkRows.length; i += 250) {
    await admin
      .from("bookmarks")
      .upsert(bookmarkRows.slice(i, i + 250), { onConflict: "user_id,post_id" });
  }

  // 7. Reconcile exact denormalized counters on profiles, posts, and hashtags
  console.log("7. Reconciling exact counters...");
  const postLikes = new Map();
  const postBookmarks = new Map();
  for (const l of likeRows) postLikes.set(l.post_id, (postLikes.get(l.post_id) ?? 0) + 1);
  for (const b of bookmarkRows) postBookmarks.set(b.post_id, (postBookmarks.get(b.post_id) ?? 0) + 1);

  const postUpdates = orderedDrafts.map((d) => ({
    id: d.id,
    likes_count: postLikes.get(d.id) ?? 0,
    bookmarks_count: postBookmarks.get(d.id) ?? 0,
  }));

  for (let i = 0; i < postUpdates.length; i += 25) {
    await Promise.all(
      postUpdates.slice(i, i + 25).map((u) =>
        admin
          .from("posts")
          .update({ likes_count: u.likes_count, bookmarks_count: u.bookmarks_count })
          .eq("id", u.id)
      )
    );
  }

  for (const acc of ACCOUNTS) {
    const uid = profileByHandle.get(acc.handle).id;
    const [{ count: pc }, { count: fc }, { count: fwc }] = await Promise.all([
      admin.from("posts").select("id", { count: "exact", head: true }).eq("author_id", uid).is("deleted_at", null),
      admin.from("follows").select("follower_id", { count: "exact", head: true }).eq("following_id", uid),
      admin.from("follows").select("following_id", { count: "exact", head: true }).eq("follower_id", uid),
    ]);
    await admin
      .from("profiles")
      .update({
        posts_count: pc ?? 0,
        followers_count: fc ?? 0,
        following_count: fwc ?? 0,
      })
      .eq("id", uid);
  }

  // Reconcile hashtag counts
  for (const t of fetchedTags ?? []) {
    const { count: tc } = await admin
      .from("post_hashtags")
      .select("post_id", { count: "exact", head: true })
      .eq("hashtag_id", t.id);
    await admin.from("hashtags").update({ posts_count: tc ?? 0 }).eq("id", t.id);
  }

  console.log(`Done! Seeded ${ACCOUNTS.length} curated accounts, ${orderedDrafts.length} posts, ${likeRows.length} likes, ${bookmarkRows.length} bookmarks, ${followRows.length} follows.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
