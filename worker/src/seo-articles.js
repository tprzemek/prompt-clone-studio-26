// PromptClone Editorial Guides & SEO Landing Articles (HTML + Markdown Negotiation + Article/FAQ JSON-LD)
// Human-voiced, varied-length playbooks targeting high-intent browser party & AI workshop queries.

function escapeHtml(s) {
  return String(s || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export const SEO_ARTICLE_SLUGS = [
  'guides',
  'reverse-prompt-game',
  'valentines-day-party-game',
  'prompt-engineering-game-for-teams',
  'super-bowl-party-game',
  'jackbox-alternative',
  'christmas-party-game',
  'office-holiday-party-game',
];

export const SEO_LASTMOD = {
  '/': '2027-01-01',
  '/guides': '2027-01-01',
  '/reverse-prompt-game': '2027-01-01',
  '/valentines-day-party-game': '2027-01-01',
  '/prompt-engineering-game-for-teams': '2027-01-01',
  '/super-bowl-party-game': '2027-01-01',
  '/jackbox-alternative': '2026-12-30',
  '/christmas-party-game': '2026-12-30',
  '/office-holiday-party-game': '2026-12-30',
};

const ARTICLES = {
  '/reverse-prompt-game': {
    slug: '/reverse-prompt-game',
    category: 'AI & Browser Games',
    readTime: '6 min read',
    publishedAt: '2027-01-01',
    updatedAt: '2027-01-01',
    evergreen: true,
    badge: '🎨 REVERSE PROMPT GAME · PLAY IN BROWSER',
    title: 'Reverse Prompt Game Online: How It Works, Scoring Tips & Free Play - PromptClone',
    cardTitle: 'Reverse Prompt Game Online: How It Works & How to Win',
    description: 'Play a live multiplayer reverse prompt game right in your browser (zero download). See one artwork, write a 60-second prompt to recreate it with AI, and get scored across 5 visual axes.',
    h1: 'The Reverse Prompt Game: Why Describing a Picture Beats Drawing It Every Time',
    lead: 'Most drawing party games hit the same wall ten minutes in: one friend went to art school, everyone else draws lopsided stick figures, and half the table stops trying. A reverse prompt game flips that completely—your words are the paintbrush, and AI does the rendering.',
    ctaHref: '/?from=reverse-prompt-game',
    ctaLabel: '🚀 Play 1 Free Reverse-Prompt Round →',
    heroImg: '/assets/hero-party.jpg?v=p1',
    heroAlt: 'Friends laughing on phones while playing a reverse prompt AI art game together',
    artCards: [
      ['/assets/nye-1.jpg', 'Disco Ball Astronaut DJ target artwork', '🪩 Disco Ball Astronaut DJ'],
      ['/assets/val-1.jpg', 'Cupid Cat Cafe Barista target artwork', '🐱 Cupid Cat Barista'],
      ['/assets/sum-1.jpg', 'Surfing Golden Taco Wave target artwork', '🏄 Surfing Taco Retriever'],
    ],
    bullets: [
      ['⚡ 60-Second Reverse-Engineering', 'Everyone stares at the exact same target artwork for one minute, then races to write the prompt that will make an image model reproduce it as closely as possible.'],
      ['🎯 Objective 5-Axis Vision Judging', 'No biased crowd voting. Every player\'s AI clone is scored from 0–100 across Subject (30), Setting (20), Props (20), Art Style (15), and Palette & Layout (15).'],
      ['📱 Zero Downloads for 2–40 Players', 'Open promptclone.party on one host screen (or just your phone). Guests scan a QR code and submit from Safari or Chrome in four seconds flat.'],
    ],
    sections: [
      {
        h2: 'What Is a Reverse Prompt Game, Exactly?',
        paragraphs: [
          'If you have ever played Pictionary, Telestrations, or Gartic Phone, you already understand the energy of a visual guessing game. Reverse prompting takes the opposite direction of normal AI image generation. Instead of inventing a prompt out of thin air and hoping something cool comes out, the game hands everyone the finished picture first—say, a claymation penguin tangled in fairy lights on top of a ski chalet, or a baroque oil painting of a golden retriever wearing a velvet collar.',
          'Now everyone has 60 seconds on their phone to reverse-engineer the words that could reproduce that exact image. Nobody sees what anyone else typed until the clock hits zero. Then the host screen flips through every player\'s AI-generated clone side-by-side against the original target, followed by an instant visual similarity score and a short roast-style judge comment explaining what nailed it—and what went hilariously off the rails.',
          'The magic happens in the gap between what you think you described and what the AI actually built. Tell the model "a cat making coffee in a pink cafe" without mentioning that it\'s a watercolor illustration, or that the cat is wearing tiny round glasses and holding a heart-shaped latte, and you will get a photorealistic tabby staring awkwardly at a Keurig. The whole room erupts the second it reveals.'
        ]
      },
      {
        h2: 'Why Non-Artists Love It (and Why It Levels Every Room)',
        paragraphs: [
          'Traditional drawing games quietly punish anyone who cannot sketch on a tiny phone screen with their thumb. A reverse prompt game rewards completely different instincts: noticing small background details, naming an art medium accurately, and editing ruthlessly under a ticking timer.',
          'In practice, the person who wins round one is almost never the person the room expected. Lawyers, product managers, readers, and detail-obsessed relatives who would never volunteer for Pictionary suddenly dominate because they spot that the lighting is golden-hour rim light or that the background is a snowy Japanese street instead of generic mountains. Meanwhile, the fast typist who writes four paragraphs of purple prose often loses to someone who wrote two razor-sharp sentences.'
        ]
      },
      {
        h2: 'How the 5-Axis Scoring Rubric Actually Works (and How to Beat Your Friends)',
        paragraphs: [
          'Most solo prompt-guessing web toys rely on rough text similarity—meaning you can game them by guessing buzzwords even if your output looks nothing like the target. PromptClone grades the actual generated image visually against the target artwork across five weighted axes:',
        ],
        list: [
          'Subject (30 points): Who or what is front and center, their species/character, pose, expression, and exact count. Getting two dogs instead of one—or a husky instead of a bulldog—costs big points immediately.',
          'Setting (20 points): The environment, background landmarks, weather, and time of day. Always name the time of day ("dusk," "neon midnight," "bright noon") or the model defaults to flat afternoon daylight.',
          'Props & Wardrobe (20 points): Hats, glasses, held objects, scarves, mugs, vehicles, or secondary characters. Mentioning the two most distinct props separates an 82% from a 94%.',
          'Art Style & Medium (15 points): Is it 3D Pixar-style clay, stained glass, vintage risograph, oil painting, crochet yarn, or pixel art? Skipping the medium is the single most common rookie mistake.',
          'Palette & Composition (15 points): Camera framing (close-up portrait vs. wide aerial shot) and dominant color temperature (warm amber candlelight vs. icy cyan neon).'
        ]
      },
      {
        h2: 'Four Mistakes Beginners Make in Their First Round',
        paragraphs: [
          'After watching hundreds of live rounds, the same four habits trip players up over and over:',
          '1. Writing "very detailed, super cool, amazing" instead of concrete nouns. Filler adjectives waste precious seconds and contribute zero visual information. Swap "cool futuristic jacket" for "glossy crimson varsity jacket with glowing cyan stripes."',
          '2. Describing the story instead of the frame. Writing "a fox who is excited to go skiing after a long week" confuses image models. Describe what a camera sees: "smiling red fox in vintage yellow ski goggles holding wooden skis on a snowy ridge."',
          '3. Forgetting camera distance. If the target is a tight head-and-shoulders portrait and you don\'t say "close-up portrait," the AI may draw a tiny character standing in a massive landscape.',
          '4. Ignoring the art medium until the last 3 seconds. Put the medium right at the front of your prompt—e.g., "Hand-knitted yarn diorama of..." or "1960s travel poster illustration of..."—so it anchors the entire render.'
        ]
      },
      {
        h2: 'Hosting a Reverse Prompt Night in 30 Seconds (Solo, Party, or Zoom)',
        paragraphs: [
          'You don\'t need accounts, downloads, or a console. Open promptclone.party on a laptop, TV browser, or even just your phone. Start with your 1 free trial round to test the flow with up to 4 players—everyone scans the on-screen QR code and plays right from Safari or Chrome.',
          'When you\'re ready for a full game night, a single one-time $12.99 Party Night Pass unlocks 80 live AI images for 48 hours (plenty for 8–10 full rounds with a living room full of friends), and guests never pay a cent. Want to crank the laughs up to eleven? Switch to Custom Photo Mode and upload a real group photo or embarrassing vacation snapshot as the secret round target.'
        ]
      }
    ],
    faqs: [
      ['Is there a free reverse prompt game online I can try right now?', 'Yes! PromptClone includes 1 free trial round right in your browser with zero signup or app downloads. Just open promptclone.party, scan the QR code with friends (or play solo/duo), and watch your AI clones battle live.'],
      ['How is a reverse prompt game different from Pictionary or Gartic Phone?', 'Instead of sketching with your finger on a phone screen, every player writes a short text prompt to recreate the same target image. AI generates each player\'s picture in seconds and scores visual similarity across 5 axes, so non-artists compete on equal footing.'],
      ['What makes a winning prompt in a reverse prompt game?', 'Lead with the art style (e.g., "watercolor," "claymation," "oil painting"), name the exact subject and pose, list 2–3 signature props, specify the setting and time of day, and finish with camera framing and color lighting.'],
      ['Can I play with a large group or over Zoom?', 'Yes. Standard Party Passes support up to 20 guests on phones, and the $149 Corporate Event Pass supports up to 40 live players in-person or over Zoom/Teams screen share.']
    ],
  },

  '/valentines-day-party-game': {
    slug: '/valentines-day-party-game',
    category: 'Seasonal & Holiday Parties',
    readTime: '5 min read',
    publishedAt: '2027-01-01',
    updatedAt: '2027-01-01',
    evergreen: true,
    badge: '💘 VALENTINE\'S & GALENTINE\'S · PLAY ON PHONES',
    title: 'Valentine’s Day Party Games for Adults on Phones (No App) - PromptClone',
    cardTitle: 'Valentine’s Day & Galentine’s Party Game on Phones',
    description: 'Skip awkward couples trivia and printable sheets. Play a hilarious Valentine\'s Day or Galentine\'s AI art party game on phones—built-in Valentine\'s pack + custom photo rounds.',
    h1: 'A Valentine’s Day Party Game for Adults That Isn’t Awkward (Zero App Download)',
    lead: 'Most adult Valentine\'s party games fall into two painful traps: cheesy "How Well Do You Know Your Partner?" worksheets that feel like a dentist waiting room, or drinking games that leave half the group sitting out. Here is a 60-second phone game that actually works for double dates, Galentine\'s nights, and mixed singles-and-couples house parties.',
    ctaHref: '/?theme=valentines&from=valentines-day-party-game',
    ctaLabel: '💘 Launch Valentine’s Theme Free →',
    heroImg: '/assets/hero-valentines.jpg?v=val1',
    heroAlt: 'Friends laughing on phones during a Valentine\'s Day and Galentine\'s party game',
    artCards: [
      ['/assets/val-1.jpg', 'Cupid Cat Cafe Barista Valentine artwork', '🐱 Cupid Cat Barista'],
      ['/assets/val-2.jpg', 'Romantic Venetian Gondola Dogs Valentine artwork', '🛶 Venetian Gondola Pups'],
      ['/assets/val-3.jpg', 'Retro Neon Roller Rink Hearts Valentine artwork', '🛼 Neon Roller Rink'],
    ],
    bullets: [
      ['💘 Built-In Valentine’s Artwork Pack', 'Launch straight into our dedicated Valentine\'s theme featuring whimsical romance, cafe, and retro-neon studio artworks—zero prep or printing required.'],
      ['📸 Custom Couple-Photo Bonus Round', 'Upload a real engagement photo, awful first-date selfie, or friend-group vacation pic and watch everyone try to reverse-prompt it with AI.'],
      ['🥂 Zero Awkwardness for Mixed Groups', 'Whether it\'s 4 people on a double date or 18 friends at a Galentine\'s mixer, everyone plays on equal footing with zero cringe personal questions.'],
    ],
    sections: [
      {
        h2: 'Why Most Valentine’s Party Games Flop With Adults',
        paragraphs: [
          'If you have ever hosted a February 14th dinner or a Galentine\'s wine night, you know the vibe shift when someone pulls out a stack of printed "Newlywed Game" sheets. Half the table starts overthinking their answers, anyone who came solo or just started dating someone feels weird, and twenty minutes later everyone is back on Instagram.',
          'The best adult party games create shared comedy right in the room—something visual, fast, and slightly chaotic that doesn\'t require anybody to confess secrets or memorize trivia facts. That is why live AI reverse-prompting hits so hard on Valentine\'s night: everybody stares at one absurdly charming picture for 60 seconds, writes a quick description on their phone, and watches the AI turn their half-remembered details into comedy gold.'
        ]
      },
      {
        h2: 'Three Ways to Run PromptClone on Valentine’s Weekend',
        paragraphs: [
          'Because rounds take about two minutes start to finish and guests join by pointing their phone camera at a QR code, you can match the game to whatever crowd is in your living room:',
        ],
        list: [
          '1. Double-Date or Couples-Night Showdown (4–8 players): Play individually for the first three rounds using the built-in Valentine\'s pack, then pair up by couple for a "Tag-Team Round" where one partner looks at the artwork for 20 seconds and describes it out loud while the other types the prompt blind.',
          '2. Galentine’s Cocktail & Dessert Night (6–16 players): Keep rounds brisk between refills. Award a mini prize (fancy chocolate bar or bottle of prosecco) to whoever nails the highest single-round Vision score—and a separate "Best Chaotic Miss" crown for the funniest AI hallucination of the night.',
          '3. The Custom Throwback Finale: For the final round, switch to Custom Photo Mode and upload a real photo from your camera roll—the host couple\'s first awkward vacation selfie, a beloved pet in a bow tie, or a favorite group night out. Watching AI reconstruct your actual friends from 60-second prompts is guaranteed to bring the house down.'
        ]
      },
      {
        h2: 'No TV Takeover Needed (Works Right Around the Dinner Table)',
        paragraphs: [
          'You don\'t need to herd everybody onto a couch in front of a console or download anything from the App Store. Prop an iPad or laptop at the end of the dining table—or host straight off your own phone and cast or pass it around for reveals. Every guest joins from Safari or Chrome in four seconds.',
          'Start with 1 free trial round to see everyone\'s reaction before you spend a dime. When the table demands another round, one host grabs the $12.99 48-Hour Party Night Pass (80 live AI images—enough for an entire Valentine\'s weekend of parties), and all guests play free.'
        ]
      }
    ],
    faqs: [
      ['What is a fun Valentine’s Day party game adults can play on their phones?', 'PromptClone turns every guest\'s phone into a live AI art controller with zero app download. Everyone sees a Valentine\'s-themed artwork (or your own uploaded photo), writes a 60-second prompt to recreate it, and laughs at the side-by-side AI reveals and 5-axis scores.'],
      ['Does this work for Galentine’s parties or groups with singles and couples?', 'Yes! Unlike couples-only trivia games, PromptClone is 100% inclusive for singles, friends, coworkers, and couples alike—no awkward relationship questions required.'],
      ['Can we upload our own couple or friend-group photos as a round?', 'Yes! Custom Photo Mode lets the host upload any photo straight from their phone or laptop so everyone competes to reverse-prompt a real memory.'],
      ['How much does it cost to host a Valentine’s night?', 'Your first trial round is free. After that, a one-time $12.99 Party Night Pass gives the host 80 live AI images for 48 hours (up to 20 guests), or grab the $29.99 Season Pass (250 images for 90 days) to cover Super Bowl, Valentine\'s, and spring parties together.']
    ],
  },

  '/prompt-engineering-game-for-teams': {
    slug: '/prompt-engineering-game-for-teams',
    category: 'Office & AI Workshops',
    readTime: '7 min read',
    publishedAt: '2026-12-31',
    updatedAt: '2027-01-01',
    evergreen: true,
    badge: '🤖 AI WORKSHOP & TEAM FACILITATOR PLAYBOOK · UP TO 40 PLAYERS',
    title: 'Prompt Engineering Game for Teams & AI Workshops - PromptClone',
    cardTitle: 'Prompt Engineering Game for Teams: 15-Minute AI Workshop Playbook',
    description: 'Ditch boring AI training slides. Run a 15-minute live prompt engineering game for 5–40 teammates right in their browser with QR join, instant AI image renders, and 5-axis Vision scoring.',
    h1: 'The Live Prompt Engineering Game That Actually Teaches Specificity in 15 Minutes',
    lead: 'Every company has sat through the same sleepy "Intro to Generative AI" slide deck—45 minutes of bullet points about adding context and constraints while half the Zoom room silently checks Slack. Put 20 coworkers into a 60-second visual reverse-prompt battle instead, and the entire room learns why wording matters in one laugh-out-loud round.',
    ctaHref: '/?from=prompt-engineering-game-for-teams',
    ctaLabel: '🚀 Run 1 Free Team Trial Round →',
    heroImg: '/assets/hero-party.jpg?v=p1',
    heroAlt: 'Team collaborating and laughing during a live AI prompt engineering workshop game',
    artCards: [
      ['/assets/nye-1.jpg', 'Disco Ball Astronaut DJ studio artwork', '🪩 Disco Ball Astronaut DJ'],
      ['/assets/sum-1.jpg', 'Surfing Golden Taco Wave studio artwork', '🏄 Surfing Taco Retriever'],
      ['/assets/val-1.jpg', 'Cupid Cat Cafe Barista studio artwork', '🐱 Cupid Cat Barista'],
    ],
    bullets: [
      ['🧠 Teaches Specificity Without Lectures', 'Employees immediately see why missing context, style, or constraints produces wild AI drift—scored live across 5 objective visual dimensions.'],
      ['⚡ Zero IT Approval or Downloads', 'Runs 100% in Chrome, Safari, or Edge. Put the QR on the conference room screen or paste the link in Zoom/Teams chat—zero employee logins.'],
      ['🏢 Built for Offsites & All-Hands ($149 Pack)', 'One-time Corporate Event Pass covers up to 40 simultaneous players and 800 live AI images with automatic workplace-safe filtering and an instant Stripe expense receipt.'],
    ],
    sections: [
      {
        h2: 'Why Traditional Prompt-Engineering Slides Put Teams to Sleep',
        paragraphs: [
          'If you have ever been tapped to run an AI literacy lunch-and-learn, a product offsite icebreaker, or a client innovation workshop, you know the hardest part isn\'t the engineers—it\'s getting sales, ops, finance, marketing, and leadership genuinely engaged in the same room.',
          'When you lecture abstract rules like "be specific about persona, tone, format, and edge cases," everyone nods politely and forgets it by lunch. When you instead flash a quirky studio illustration on the big screen and give everyone 60 seconds on their phone to prompt an AI to recreate it, the lesson hits viscerally in seconds.',
          'Someone in accounting writes "dog in a boat" and gets a beige labrador sitting in a fiberglass fishing skiff. Someone in marketing writes "warm gouache storybook illustration of two dachshunds wearing striped gondolier shirts steering a wooden Venetian gondola under glowing sunset lanterns" and scores a 94%. Nobody needs a slide deck to understand prompt specificity after seeing those two pictures side-by-side.'
        ]
      },
      {
        h2: 'The 15-Minute Facilitator Run-of-Show (Tested for In-Room & Hybrid Zoom)',
        paragraphs: [
          'You don\'t need an hour to run this. Here is the exact 15-minute workshop structure that consistently gets the highest energy and cleanest learning transfer:',
        ],
        list: [
          'Minutes 0–2 (Zero-Friction Join): Open promptclone.party on the shared screen and pop open the QR code (or drop the room URL into Zoom/Teams/Slack chat). Up to 40 teammates type their first name and land in the lobby—no accounts, no app installs.',
          'Minutes 2–5 (Round 1 — The Cold Run): Give zero prompt coaching yet. Pick a vivid studio artwork and let everyone fire off their first instinct in 60 seconds. Reveal the clones side-by-side and let the room laugh at how wildly vague prompts drift.',
          'Minutes 5–8 (3-Minute Debrief on the 5 Axes): Point straight to PromptClone\'s 5-axis Vision breakdown—Subject, Setting, Props, Style, and Composition. Ask the room: "Which axis did almost everyone forget?" (90% of the time, it\'s Art Style and Lighting/Composition—the exact visual equivalents of Format and Tone in ChatGPT/Copilot/Claude!)',
          'Minutes 8–13 (Round 2 — The Structured Rematch): Run a second 60-second round using a 4-part mental checklist: Format/Style + Core Subject + Specific Constraints/Details + Context/Tone. Watch the room\'s average score jump 20–30 points immediately.',
          'Minutes 13–15 (Work Translation): Close with one question: "In your real job this week, what is the \'Art Style\' or \'Camera Angle\' you usually forget to specify when prompting an AI assistant?" That bridges the game straight back to emails, SQL queries, specs, and executive summaries.'
        ]
      },
      {
        h2: 'Upload Your Own Brand Mascot, Product UI, or Office Photo',
        paragraphs: [
          'Built-in studio artworks are perfect for warm-up rounds, but Custom Photo Mode is the secret weapon for company offsites and client mixers. Upload your company mascot, a clean diagram of your flagship product, or a photo of the executive team at last year\'s retreat as the final-round target.',
          'Every submitted prompt automatically passes through PromptClone\'s built-in workplace-safe content filter before generation, so facilitators never have to sweat putting live reveals up on a 90-inch boardroom screen.'
        ]
      },
      {
        h2: 'Simple One-Time Expensing (Zero Per-Seat SaaS Procurement)',
        paragraphs: [
          'Enterprise workshop tools love locking you into annual per-seat subscriptions and 3-week vendor security reviews. PromptClone keeps it dead simple: test your setup ahead of time with 1 free trial round, then unlock a one-time pass on a corporate card.',
          'For smaller team lunches (up to 20 people), the $12.99 48-Hour Party Pass (80 images) or $29.99 Season Pass (250 images) works great. For department all-hands, leadership offsites, and client workshops up to 40 live players, the $149 Corporate Event Pass includes 800 live AI images for 14 days plus an instant itemized Stripe receipt ready for Expensify or Concur.'
        ]
      }
    ],
    faqs: [
      ['What are some fun AI-based team building activities for an AI workshop?', 'Live reverse-prompting games like PromptClone are one of the highest-engagement AI workshop icebreakers because technical and non-technical employees compete on equal footing: everyone sees one picture, writes a 60-second prompt, and immediately sees how precise wording changes AI output.'],
      ['What are some fun prompts to practice with Copilot, ChatGPT, or image AI in teams?', 'Start teams with visual reverse-prompting because image drift makes missing constraints instantly obvious (style, subject count, setting, lighting), then map those exact four levers directly onto text prompts (format, audience, constraints, tone).'],
      ['How many employees can play a round together?', 'PromptClone supports up to 20 simultaneous players on standard passes and up to 40 live players on the $149 Corporate Event Pass—ideal for team offsites, department meetings, and client workshops.'],
      ['Does our IT department need to approve software or employee accounts?', 'No. PromptClone runs 100% in standard web browsers with zero downloads, zero guest logins, and automatic workplace-safe prompt filtering.']
    ],
  },

  '/super-bowl-party-game': {
    slug: '/super-bowl-party-game',
    category: 'Seasonal & Holiday Parties',
    readTime: '4 min read',
    publishedAt: '2026-12-31',
    updatedAt: '2027-01-01',
    evergreen: true,
    badge: '🏈 BIG GAME WATCH PARTY · PLAY ON PHONES',
    title: 'Super Bowl Watch Party Game on Phones (No App) - PromptClone',
    cardTitle: 'Super Bowl Watch Party Game on Phones (Keep the Game on TV)',
    description: 'Need a hilarious Super Bowl party game for commercials and halftime without taking over the TV? Guests scan a QR code on phones and battle in 2-minute AI art rounds.',
    h1: 'The Halftime & Commercial-Break Party Game That Never Takes Over the TV',
    lead: 'Super Bowl squares only get interesting four times all night—and half the living room isn\'t even watching the third-and-long replay anyway. Here is how to run fast 2-minute AI reverse-prompt battles during commercials and halftime completely on phones, without ever switching the living room TV away from the Big Game.',
    heroImg: '/assets/hero-superbowl.jpg?v=sb1',
    heroAlt: 'Friends laughing on phones during a Big Game watch party with stadium-themed AI art cards',
    ctaHref: '/?theme=superbowl&from=super-bowl-party-game',
    ctaLabel: '🏈 Launch Big Game Theme Free →',
    artCards: [
      ['/assets/sum-1.jpg', 'Surfing Golden Taco Wave artwork', '🏄 Surfing Taco Retriever'],
      ['/assets/nye-1.jpg', 'Disco Ball Astronaut DJ artwork', '🪩 Disco Ball Astronaut DJ'],
      ['/assets/val-1.jpg', 'Cupid Cat Cafe Barista artwork', '🐱 Cupid Cat Barista'],
    ],
    bullets: [
      ['📺 Zero TV Takeover Required', 'Host and reveal straight on phones or a coffee-table iPad—the Big Game stays uninterrupted on the living room TV the entire evening.'],
      ['⏱️ Built for 2-Minute Commercial Breaks', 'Start a 60-second round the second a TV timeout hits, reveal the AI clones before kickoff resumes, and pick right back up at halftime.'],
      ['📱 Zero App Download for Guests', 'Nobody wants to type an Apple ID password mid-buffalo-wings. Guests scan the QR code and join live in Safari or Chrome in four seconds.'],
    ],
    sections: [
      {
        h2: 'The Real Problem With Most Super Bowl Party Games',
        paragraphs: [
          'Every watch party has two completely different crowds on the same couch: die-hard football fans tracking play clocks, and friends who showed up for nachos, commercials, and the halftime show. Console party games fail immediately because nobody is letting you unplug the broadcast to boot up a PlayStation. Trivia sheets fail because half the guests don\'t care who won MVP in 1998.',
          'PromptClone solves both at once. Because every round is self-contained and lasts about two minutes, you can play right on phones around the coffee table whenever commercials roll—and anyone who just wants to watch the fourth quarter can sit out a round without breaking the lobby.'
        ]
      },
      {
        h2: 'Three Crowd-Favorite Watch-Party House Rules',
        paragraphs: [
          'Want to make your living room roar between quarters? Try these three quick twists:',
        ],
        list: [
          'The Commercial-Break Blitz: The host launches one 60-second round right as a quarter ends. Everyone types with one hand while holding a plate of wings in the other, and you reveal the winning AI clone right as the teams line back up.',
          'Halftime Host-Photo Showdown: Right before the halftime show (or right after), switch to Custom Photo Mode and upload a funny photo of the watch-party host, the family dog in a jersey, or the snack spread. Whoever gets the closest AI recreation gets first pick of dessert or doesn\'t help clean up.',
          'Winner Calls the Next Target: Whoever tops the 5-axis Vision leaderboard gets handed the host phone/iPad to pick the next artwork pack (Big Game theme, Retro Studio, or Custom Photo).'
        ]
      },
      {
        h2: 'Free to Test Before Kickoff, $12.99 Covers the Whole Watch Party',
        paragraphs: [
          'Test everything in 60 seconds before guests arrive using your 1 free trial round. When the room is full, one host grabs the $12.99 48-Hour Party Night Pass (80 live AI images for up to 20 guests—plenty for pre-game, commercial breaks, and halftime), and every guest joins completely free. Hosting both Super Bowl Sunday AND a Valentine\'s night the next weekend? The $29.99 Season Pass (250 images for 90 days) covers both under one pass.'
        ]
      }
    ],
    faqs: [
      ['What is a fun Super Bowl party game everyone can play on their phones?', 'PromptClone turns every guest\'s phone into a live AI art controller with zero app install. Everyone sees the same picture for 60 seconds, writes a quick description to recreate it, and laughs at the side-by-side AI reveals during commercials or halftime.'],
      ['Do we have to take over the main TV during the game?', 'Not at all! You can host and view reveals completely on phones or a tablet on the coffee table—so the Big Game never has to leave the living room TV.'],
      ['How many people can join at a watch party?', 'Up to 20 guests on a single one-time $12.99 48-Hour Party Pass (after 1 free trial round), and all guests play free.']
    ],
  },

  '/jackbox-alternative': {
    slug: '/jackbox-alternative',
    category: 'AI & Browser Games',
    readTime: '5 min read',
    publishedAt: '2026-12-30',
    updatedAt: '2026-12-30',
    evergreen: true,
    badge: '🎮 ZERO-DOWNLOAD BROWSER PARTY GAME',
    title: 'Browser Jackbox Alternative on Phones (No Download) - PromptClone',
    cardTitle: 'Browser Jackbox Alternative: Play on Phones for 2–40 Guests',
    description: 'Looking for games like Jackbox with zero download? PromptClone pairs QR phone controllers with live AI art battles for 2–40 players right in any browser.',
    h1: 'Jackbox Meets AI Art — Right in Your Browser (Zero Download)',
    lead: 'Love how Jackbox turns everyone\'s phone into a party controller, but don\'t want to haul a console, buy Steam packs, or cap out at 8 active players? PromptClone runs 100% in any browser for 2 to 40 guests—with live AI image reveals every round.',
    ctaHref: '/?from=jackbox-alternative',
    ctaLabel: '🚀 Play 1 Free Trial Round →',
    heroImg: '/assets/hero-party.jpg?v=p1',
    heroAlt: 'Friends playing a browser-based Jackbox alternative on their phones',
    bullets: [
      ['🌐 100% Browser-Based (No Steam or Console)', 'Host from any phone, iPad, or laptop in Safari or Chrome. Guests scan a QR code and play in 4 seconds—no room-code typos or downloads.'],
      ['👥 Scales Beyond 8 Players', 'While classic party packs cap active players at 8, PromptClone lets 2 to 40 guests compete simultaneously in the exact same round.'],
      ['🎨 56 Artworks + 12 Seasonal Themes', 'Play year-round with dedicated NYE, Super Bowl, Valentine\'s, Summer, Halloween, and Holiday packs—or upload any personal photo for live AI reveals.'],
    ],
    sections: [
      {
        h2: 'When You Want Jackbox Energy Without the Setup Headache',
        paragraphs: [
          'Jackbox invented the modern living-room phone-controller party game, and when you have an Xbox or a laptop plugged into a TV with 6 friends, it\'s a classic. The friction shows up the moment you are at a friend\'s Airbnb without your console, at a restaurant booth, on a holiday trip with 14 relatives, or on a company Zoom call where IT blocks Steam.',
          'PromptClone keeps the best part of that formula—every guest plays on their own phone in a browser—and removes every piece of hardware friction. There is nothing to download, no Steam client to update, no 4-letter room code to mishear across a loud room (guests just point their camera at the QR code), and you don\'t even need a TV if you\'re playing around a kitchen table.'
        ]
      },
      {
        h2: 'Why Live AI Reveals Stay Fresh After Round Five',
        paragraphs: [
          'Text-only party games can start feeling repetitive once everyone learns the group\'s usual inside jokes. Because PromptClone generates a brand-new AI image for every player\'s prompt and judges it visually across 5 axes, no two rounds ever play out the same way—even if you replay the same target picture with a different crowd. And when you want a truly personal finale, Custom Photo Mode turns any photo on your camera roll into a live AI art battle.'
        ]
      }
    ],
    faqs: [
      ['Where can I play a Jackbox-style party game in my browser for free?', 'PromptClone lets you host 1 full free trial round directly in Safari or Chrome with zero downloads or signups. If your group loves it, one-time Party Passes start at $12.99 for 48 hours and guests always join free.'],
      ['How is PromptClone different from Jackbox?', 'PromptClone needs no console, Steam install, or even a TV—you can host straight from a phone. Every round uses live AI image generation and 5-axis Vision judging, and scales up to 40 simultaneous players.'],
      ['Do guests have to pay to join?', 'Never. Only the host unlocks a one-time Party Pass (starting at $12.99 after a free trial round), and all guests join free.'],
      ['Does it work on both iPhone and Android?', 'Yes! PromptClone runs smoothly in mobile Safari, Chrome, Edge, and Firefox on any modern phone.'],
    ],
  },

  '/christmas-party-game': {
    slug: '/christmas-party-game',
    category: 'Seasonal & Holiday Parties',
    readTime: '3 min read',
    publishedAt: '2026-12-30',
    updatedAt: '2026-12-30',
    badge: '🎄 CHRISTMAS & HOLIDAY PARTY GAME',
    title: 'Christmas Party Game on Phones (No App Download) - PromptClone',
    cardTitle: 'Christmas & Holiday Family Party Game on Phones',
    description: 'Host a hilarious, kid-safe Christmas party game on phones in 10 seconds! Scan a QR code, race to reverse-prompt festive artworks with live AI, and laugh at every reveal.',
    h1: 'The Hilarious Christmas Party Game Everyone Plays on Their Phones',
    lead: 'Zero app downloads, zero setup, and works with 2 to 20+ guests—no TV required! Everyone sees one festive artwork, writes a 60-second prompt on their phone, and watches live AI battle to recreate it.',
    bullets: [
      ['📱 Instant QR Join (Zero Apps)', 'Guests scan a QR code on your phone, tablet, or TV and join in 4 seconds right inside Safari or Chrome.'],
      ['🤖 Live AI Art & 5-Axis Judging', 'Every player\'s prompt renders a live AI clone and gets scored across Subject, Setting, Props, Style & Palette.'],
      ['🎅 Kid-Safe & Family-Friendly', 'Built-in moderation keeps every round safe for kids, parents, grandparents, and mixed holiday crowds.'],
    ],
    faqs: [
      ['Do my party guests need to download an app?', 'No! Guests simply scan your QR code and play right in their phone\'s web browser in seconds.'],
      ['Do I need a TV or projector to host?', 'Not at all—a TV is completely optional. You can host the entire game straight from your phone or tablet.'],
      ['How much does it cost?', 'You get 1 free trial round to try it first. One-time Party Passes start at $12.99 (no subscription)—only the host pays, and all guests join free.'],
    ],
  },

  '/office-holiday-party-game': {
    slug: '/office-holiday-party-game',
    category: 'Office & AI Workshops',
    readTime: '3 min read',
    publishedAt: '2026-12-30',
    updatedAt: '2026-12-30',
    badge: '🏢 OFFICE & CLIENT PARTY GAME · UP TO 40 GUESTS',
    title: 'Office Holiday Party Game for Large Groups (Up to 40) - PromptClone',
    cardTitle: 'Office Holiday Party Game for Large Groups (Up to 40)',
    description: 'The ultimate no-download office holiday party game & Zoom icebreaker for 10 to 40 coworkers. Instant QR join, workplace-safe AI image battles, and zero IT setup.',
    h1: 'The Effortless Office Holiday Party Game for 10 to 40 Coworkers',
    lead: 'Ditch awkward icebreakers and boring trivia slides. Run an unforgettable 15-minute live AI art showdown in the conference room or over Zoom—zero software installs and HR-safe moderation built in.',
    bullets: [
      ['⚡ Zero IT Friction', 'Runs 100% in Chrome, Safari, and Edge. Share your screen or show the QR code and your whole team is playing in 15 seconds.'],
      ['🏆 Corporate Event Pack ($149 One-Time)', '800 live AI images for up to 40 simultaneous players—active 14 days with instant Stripe receipt for expensing.'],
      ['📸 Custom Company Photo Mode', 'Upload your company mascot, office photo, or team logo as a surprise bonus round that gets the whole room cheering!'],
    ],
    faqs: [
      ['Does this work for remote or hybrid Zoom/Teams parties?', 'Yes! Just share the host screen on Zoom, Teams, or Google Meet—remote teammates scan the QR code or click the room link to play live.'],
      ['Is it safe for corporate and client events?', 'Yes. Automatic workplace-safe prompt filtering is enabled on every managed AI round.'],
      ['Can I expense the Corporate Event Pass?', 'Yes—Stripe automatically emails a clean itemized receipt right after one-time checkout (no recurring subscription).'],
    ],
  },
};

function renderPageHead({ title, description, pageUrl, ogImg, themeDark, ldJson }) {
  return `<head>
  <script async src="https://www.googletagmanager.com/gtm.js?id=GTM-KGPC59JN"></script>
  <script>
    window.dataLayer = window.dataLayer || [];
    function gtag(){dataLayer.push(arguments);}
    gtag('js', new Date());
    (function(){try{var s=(location.pathname||'/').replace(/^\\/+|\\/+$/g,'')||'home';if(!sessionStorage.getItem('pc_entry_slug'))sessionStorage.setItem('pc_entry_slug',s);if(!sessionStorage.getItem('pc_ev_landing')){sessionStorage.setItem('pc_ev_landing','1');var b=JSON.stringify({slug:sessionStorage.getItem('pc_entry_slug')||s,event:'landing'});if(navigator.sendBeacon)navigator.sendBeacon('/api/funnel/event',new Blob([b],{type:'application/json'}));}}catch(_){}})();
  </script>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(title)}</title>
  <meta name="description" content="${escapeHtml(description)}" />
  <meta name="robots" content="index, follow, max-image-preview:large" />
  <link rel="canonical" href="${pageUrl}" />
  <meta property="og:site_name" content="PromptClone" />
  <meta property="og:url" content="${pageUrl}" />
  <meta property="og:title" content="${escapeHtml(title)}" />
  <meta property="og:description" content="${escapeHtml(description)}" />
  <meta property="og:type" content="article" />
  <meta property="og:image" content="${ogImg}" />
  <meta property="og:image:width" content="1200" />
  <meta property="og:image:height" content="630" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${escapeHtml(title)}" />
  <meta name="twitter:description" content="${escapeHtml(description)}" />
  <meta name="twitter:image" content="${ogImg}" />
  <meta name="theme-color" content="${themeDark}" />
  <link rel="icon" type="image/svg+xml" href="/assets/favicon.svg?v=pc3" />
  <link rel="icon" type="image/png" sizes="32x32" href="/assets/favicon-32.png?v=pc3" />
  <script type="application/ld+json">${ldJson}</script>`;
}

export function renderGuidesHub(baseUrl, wantsMarkdown = false) {
  const pageUrl = `${baseUrl}/guides`;
  const allList = Object.values(ARTICLES);
  if (wantsMarkdown) {
    const md = [
      '# PromptClone Party & AI Workshop Guides',
      '',
      '> Practical playbooks for hosting zero-download browser party games, reverse-prompt AI battles, seasonal watch parties, and 15-minute team prompt-engineering workshops.',
      '',
      ...allList.map(a => `- [${a.cardTitle || a.title}](${baseUrl}${a.slug}) (${a.category} · ${a.readTime}) — ${a.description}`),
      '',
      `- Launch Free Trial Round: ${baseUrl}/?from=guides`,
    ].join('\n');
    return { contentType: 'text/markdown; charset=utf-8', body: md };
  }

  const ogImg = `${baseUrl}/assets/og-card-main.jpg?v=pc3`;
  const ldJson = JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: 'PromptClone Party & Team Game Guides',
    url: pageUrl,
    description: 'Hosting playbooks for reverse-prompt AI party games, Super Bowl & Valentine\'s nights, Jackbox browser alternatives, and 15-minute team AI workshops.',
    mainEntity: {
      '@type': 'ItemList',
      itemListElement: allList.map((a, idx) => ({
        '@type': 'ListItem',
        position: idx + 1,
        url: `${baseUrl}${a.slug}`,
        name: a.cardTitle || a.h1,
      })),
    },
  });

  const groups = ['Seasonal & Holiday Parties', 'AI & Browser Games', 'Office & AI Workshops'];
  const groupHtml = groups.map((cat) => {
    const items = allList.filter(a => a.category === cat);
    if (!items.length) return '';
    return `
      <section class="section">
        <h2 style="color:#141A3D;margin:0 0 12px;font-size:1.35rem;">${escapeHtml(cat)}</h2>
        <div class="grid-2">
          ${items.map(a => `
            <a href="${a.slug}" class="guide-card">
              <div class="meta-row">
                <span class="pill">${escapeHtml(a.readTime || '4 min read')}</span>
                <span class="meta-date">${escapeHtml(a.updatedAt || '2027-01-01')}</span>
              </div>
              <h3>${escapeHtml(a.cardTitle || a.h1)}</h3>
              <p>${escapeHtml(a.description)}</p>
              <span class="read-more">Read guide →</span>
            </a>
          `).join('')}
        </div>
      </section>
    `;
  }).join('');

  return {
    contentType: 'text/html; charset=utf-8',
    body: `<!DOCTYPE html>
<html lang="en">
${renderPageHead({
  title: 'Party Game & AI Workshop Guides - PromptClone',
  description: 'Host playbooks for browser party games on phones, reverse-prompt AI art battles, Super Bowl & Valentine\'s watch parties, and 15-minute team prompt-engineering workshops.',
  pageUrl,
  ogImg,
  themeDark: '#141A3D',
  ldJson,
})}
  <style>
    * { box-sizing: border-box; }
    body { margin: 0; font-family: system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif; background: #F5F7FB; color: #141C2E; line-height: 1.6; }
    .topbar { background: #0B102B; color: #fff; padding: 12px 18px; display: flex; justify-content: space-between; align-items: center; border-bottom: 2px solid #C9A227; }
    .topbar a { color: #F7DE8A; text-decoration: none; font-weight: 800; font-size: 1.05rem; }
    .wrap { max-width: 960px; margin: 0 auto; padding: 28px 16px 56px; }
    .hero { background: linear-gradient(135deg, #0B102B 0%, #141A3D 58%, #242F6E 100%); color: #fff; border-radius: 20px; padding: 30px 26px; border: 2px solid #C9A227; }
    .badge { display: inline-block; background: #7C3AED; color: #fff; font-size: 0.75rem; font-weight: 800; padding: 4px 11px; border-radius: 999px; letter-spacing: 0.03em; }
    h1 { margin: 10px 0 10px; font-size: clamp(1.7rem, 3.4vw, 2.35rem); line-height: 1.15; }
    .lead { color: rgba(255,255,255,0.88); font-size: 1.02rem; max-width: 68ch; margin: 0 0 18px; }
    .btn { display: inline-block; padding: 11px 19px; border-radius: 12px; font-weight: 800; text-decoration: none; font-size: 0.94rem; background: #7C3AED; color: #fff; }
    .section { margin-top: 30px; }
    .grid-2 { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px; }
    @media (max-width: 720px) { .grid-2 { grid-template-columns: 1fr; } }
    .guide-card { display: flex; flex-direction: column; background: #fff; border: 1.5px solid #D9E2EC; border-radius: 16px; padding: 20px; text-decoration: none; color: inherit; transition: border-color 0.15s, transform 0.15s; }
    .guide-card:hover { border-color: #7C3AED; transform: translateY(-2px); }
    .meta-row { display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px; font-size: 0.78rem; color: #64748B; }
    .pill { background: #F1F5F9; color: #141A3D; font-weight: 700; padding: 2px 9px; border-radius: 999px; }
    .guide-card h3 { margin: 0 0 8px; color: #141A3D; font-size: 1.12rem; line-height: 1.3; }
    .guide-card p { margin: 0 0 14px; color: #475569; font-size: 0.92rem; flex: 1; }
    .read-more { color: #7C3AED; font-weight: 800; font-size: 0.9rem; }
    footer { margin-top: 40px; padding-top: 16px; border-top: 1px solid #D9E2EC; font-size: 0.88rem; color: #475569; display: flex; flex-wrap: wrap; justify-content: space-between; gap: 10px; }
  </style>
</head>
<body>
  <nav class="topbar">
    <a href="/">✨ PromptClone</a>
    <a href="/?from=guides" style="background:#7C3AED;color:#fff;padding:7px 14px;border-radius:10px;font-size:0.86rem;">🚀 Play Free Trial →</a>
  </nav>
  <main class="wrap">
    <section class="hero">
      <span class="badge">📚 HOST PLAYBOOKS &amp; GAME GUIDES</span>
      <h1>Party Game &amp; AI Workshop Guides</h1>
      <p class="lead">Practical, no-fluff playbooks for hosting zero-download phone party games, seasonal watch parties, reverse-prompt AI battles, and 15-minute team prompt-engineering workshops.</p>
      <a class="btn" href="/?from=guides">🚀 Try 1 Free Round Now →</a>
    </section>

    ${groupHtml}

    <footer>
      <span>✨ PromptClone · Browser AI Reverse-Prompt Party Game (2–40 Players)</span>
      <span><a href="/" style="color:#141A3D;font-weight:700;text-decoration:none;">← Back to Game Lobby</a></span>
    </footer>
  </main>
</body>
</html>`
  };
}

export function renderSeoArticle(cleanPath, baseUrl, wantsMarkdown = false) {
  if (cleanPath === '/guides') {
    return renderGuidesHub(baseUrl, wantsMarkdown);
  }
  const cfg = ARTICLES[cleanPath];
  if (!cfg) return null;
  const pageUrl = `${baseUrl}${cfg.slug}`;
  const slugName = cfg.slug.replace(/^\/+/, '');
  const ctaHref = cfg.ctaHref || `/?from=${slugName}`;
  const ctaLabel = cfg.ctaLabel || '🚀 Play 1 Free Trial Round →';

  if (wantsMarkdown) {
    const bodySections = (cfg.sections || []).flatMap(sec => [
      `## ${sec.h2}`,
      '',
      ...(sec.paragraphs || []).flatMap(p => [p, '']),
      ...(sec.list || []).map(item => `- ${item}`),
      ...(sec.list ? [''] : []),
    ]);
    const md = [
      `# ${cfg.h1}`,
      '',
      `> ${cfg.lead}`,
      '',
      `- Play Free Trial: ${baseUrl}${ctaHref}`,
      `- Party Passes (from $12.99, one-time): ${baseUrl}/?open_pass=1&from=${slugName}`,
      `- All Guides: ${baseUrl}/guides`,
      `- Canonical URL: ${pageUrl}`,
      '',
      '## Highlights',
      ...cfg.bullets.map(([t, d]) => `- **${t}:** ${d}`),
      '',
      ...bodySections,
      '## One-Time Party Passes (No Subscriptions)',
      '- **Free Trial Round:** 1 free trial round included before buying.',
      '- **48-Hour Party Pass ($12.99):** 80 live AI images for 1–2 parties (up to 20 guests, active 48 hours).',
      '- **Season Party Pass ($29.99):** 250 live AI images across all 12 seasonal themes & 56 artworks (active 90 days).',
      '- **Corporate Event Pass ($149):** 800 live AI images for office parties & client mixers up to 40 guests (active 14 days, Stripe receipt included).',
      '- All Party Pass sales are final.',
      '',
      '## Frequently Asked Questions',
      ...cfg.faqs.flatMap(([q, a]) => [`### ${q}`, a, '']),
    ].join('\n');
    return { contentType: 'text/markdown; charset=utf-8', body: md };
  }

  const isEv = !!cfg.evergreen;
  const ogImg = cfg.heroImg
    ? `${baseUrl}${cfg.heroImg}`
    : (isEv ? `${baseUrl}/assets/og-card-main.jpg?v=pc3` : `${baseUrl}/assets/og-card.jpg?v=xmas3`);
  const themeDark = isEv ? '#141A3D' : '#0F3D29';
  const themeDeep = isEv ? '#0B102B' : '#0A2B1C';
  const themeMid = isEv ? '#242F6E' : '#155237';
  const themeAccent = isEv ? '#7C3AED' : '#C8102E';
  const brandMark = isEv ? '✨ PromptClone' : '🎄 PromptClone';
  const heroImgSrc = cfg.heroImg || (isEv ? '/assets/hero-party.jpg?v=p1' : '/assets/hero-xmas.jpg?v=xmas3');
  const heroImgAlt = cfg.heroAlt || (isEv
    ? 'Friends playing PromptClone party game on their phones under festive string lights'
    : 'Santa Claus riding his reindeer sleigh over a glowing Christmas tree and wrapped presents');
  const artCards = cfg.artCards || (isEv
    ? [
        ['/assets/nye-1.jpg', 'Disco Ball Astronaut DJ artwork', '🪩 Disco Ball Astronaut DJ'],
        ['/assets/val-1.jpg', 'Cupid Cat Cafe Barista artwork', '🐱 Cupid Cat Barista'],
        ['/assets/sum-1.jpg', 'Surfing Golden Taco Wave artwork', '🏄 Surfing Taco Retriever'],
      ]
    : [
        ['/assets/holiday-3.jpg', 'Cyberpunk Hover-Santa holiday artwork', '🎅 Cyberpunk Hover-Santa'],
        ['/assets/holiday-5.jpg', 'Claymation Penguin Tree Chaos holiday artwork', '🐧 Claymation Penguin Chaos'],
        ['/assets/holiday-1.jpg', 'Gingerbread Ski Resort holiday artwork', '🎿 Gingerbread Ski Resort'],
      ]);

  const ldJson = JSON.stringify({
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Article',
        headline: cfg.h1,
        description: cfg.description,
        image: ogImg,
        datePublished: cfg.publishedAt || '2026-12-30',
        dateModified: cfg.updatedAt || cfg.publishedAt || '2027-01-01',
        author: { '@type': 'Organization', name: 'PromptClone' },
        publisher: { '@type': 'Organization', name: 'PromptClone', url: `${baseUrl}/` },
        mainEntityOfPage: pageUrl,
      },
      {
        '@type': 'WebApplication',
        name: 'PromptClone',
        url: `${baseUrl}/`,
        image: ogImg,
        applicationCategory: 'GameApplication',
        operatingSystem: 'Any (Web Browser)',
        offers: { '@type': 'AggregateOffer', lowPrice: '12.99', highPrice: '149', priceCurrency: 'USD', offerCount: '3' },
      },
      {
        '@type': 'FAQPage',
        mainEntity: cfg.faqs.map(([q, a]) => ({
          '@type': 'Question',
          name: q,
          acceptedAnswer: { '@type': 'Answer', text: a },
        })),
      },
    ],
  });

  const editorialHtml = (cfg.sections || []).length
    ? `<article class="section card prose">
        ${cfg.sections.map(sec => `
          <h2>${escapeHtml(sec.h2)}</h2>
          ${(sec.paragraphs || []).map(p => `<p>${escapeHtml(p)}</p>`).join('')}
          ${(sec.list && sec.list.length) ? `<ul>${sec.list.map(li => `<li>${escapeHtml(li)}</li>`).join('')}</ul>` : ''}
        `).join('')}
      </article>`
    : '';

  const otherLinks = [
    `<a href="/guides" style="color:${themeDark};font-weight:700;text-decoration:none;">All Guides →</a>`,
    ...Object.values(ARTICLES)
      .filter(p => p.slug !== cfg.slug)
      .slice(0, 4)
      .map(p => `<a href="${p.slug}" style="color:${themeDark};font-weight:700;text-decoration:none;">${escapeHtml(p.cardTitle || p.title.split(' - ')[0])} →</a>`),
  ].join(' &nbsp;·&nbsp; ');

  return {
    contentType: 'text/html; charset=utf-8',
    body: `<!DOCTYPE html>
<html lang="en">
${renderPageHead({
  title: cfg.title,
  description: cfg.description,
  pageUrl,
  ogImg,
  themeDark,
  ldJson,
})}
  <style>
    * { box-sizing: border-box; }
    body { margin: 0; font-family: system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif; background: #F5F7FB; color: #141C2E; line-height: 1.62; }
    .topbar { background: ${themeDeep}; color: #fff; padding: 12px 18px; display: flex; justify-content: space-between; align-items: center; border-bottom: 2px solid #C9A227; gap: 12px; }
    .topbar a { color: #F7DE8A; text-decoration: none; font-weight: 800; font-size: 1.02rem; }
    .top-links { display: flex; align-items: center; gap: 14px; }
    .wrap { max-width: 960px; margin: 0 auto; padding: 24px 16px 52px; }
    .hero { background: linear-gradient(135deg, ${themeDeep} 0%, ${themeDark} 58%, ${themeMid} 100%); color: #fff; border-radius: 20px; padding: 28px 24px; border: 2px solid #C9A227; display: grid; grid-template-columns: 1.15fr 0.85fr; gap: 20px; align-items: center; }
    @media (max-width: 760px) { .hero { grid-template-columns: 1fr; } }
    .badge { display: inline-block; background: ${themeAccent}; color: #fff; font-size: 0.75rem; font-weight: 800; padding: 4px 11px; border-radius: 999px; letter-spacing: 0.03em; }
    .meta { margin: 8px 0 0; font-size: 0.82rem; color: rgba(247,222,138,0.88); font-weight: 600; }
    h1 { margin: 10px 0 10px; font-size: clamp(1.6rem, 3.2vw, 2.25rem); line-height: 1.15; color: #fff; }
    .lead { color: rgba(255,255,255,0.9); font-size: 1rem; margin: 0 0 18px; }
    .hero img { width: 100%; border-radius: 14px; border: 2px solid rgba(247,222,138,0.7); display: block; aspect-ratio: 16/9; object-fit: cover; }
    .ctas { display: flex; flex-wrap: wrap; gap: 10px; }
    .btn { display: inline-block; padding: 12px 20px; border-radius: 12px; font-weight: 800; text-decoration: none; font-size: 0.96rem; }
    .btn-red { background: ${themeAccent}; color: #fff; box-shadow: 0 6px 18px rgba(0,0,0,0.28); }
    .btn-ghost { background: rgba(255,255,255,0.14); color: #fff; border: 1.5px solid rgba(255,255,255,0.35); }
    .grid-3 { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 14px; margin-top: 22px; }
    @media (max-width: 720px) { .grid-3 { grid-template-columns: 1fr; } }
    .card { background: #fff; border: 1.5px solid #D9E2EC; border-radius: 16px; padding: 20px; }
    .card h2, .card h3 { margin: 0 0 8px; color: ${themeDark}; }
    .prose { padding: 26px 28px; }
    @media (max-width: 640px) { .prose { padding: 20px 18px; } }
    .prose h2 { margin: 24px 0 10px; font-size: 1.32rem; line-height: 1.25; color: ${themeDark}; }
    .prose h2:first-child { margin-top: 0; }
    .prose p { margin: 0 0 14px; color: #263348; font-size: 0.99rem; }
    .prose ul { margin: 0 0 16px; padding-left: 20px; color: #263348; }
    .prose li { margin-bottom: 10px; font-size: 0.96rem; }
    .art-card img { width: 100%; aspect-ratio: 4/3; object-fit: cover; border-radius: 10px; display: block; margin-bottom: 8px; }
    .section { margin-top: 26px; }
    .price-row { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; margin-top: 12px; }
    @media (max-width: 720px) { .price-row { grid-template-columns: 1fr; } }
    .price-card { background: #fff; border: 1.5px solid #D9E2EC; border-radius: 14px; padding: 16px; }
    .price-card.pop { border: 2px solid #C9A227; background: #FFFDF5; }
    .price { font-size: 1.65rem; font-weight: 900; color: ${themeDark}; margin: 4px 0; }
    .faq details { border-top: 1px solid #E1E8F0; padding: 10px 0; }
    .faq summary { cursor: pointer; font-weight: 800; color: ${themeDark}; }
    footer { margin-top: 32px; padding-top: 16px; border-top: 1px solid #D9E2EC; font-size: 0.88rem; color: #475569; display: flex; flex-wrap: wrap; justify-content: space-between; gap: 10px; }
  </style>
</head>
<body>
  <nav class="topbar">
    <a href="/">${brandMark}</a>
    <div class="top-links">
      <a href="/guides" style="font-size:0.88rem;color:rgba(255,255,255,0.88);font-weight:700;">Guides</a>
      <a href="${ctaHref}" style="background:${themeAccent};color:#fff;padding:7px 14px;border-radius:10px;font-size:0.86rem;">🚀 Play Free Trial →</a>
    </div>
  </nav>
  <main class="wrap">
    <section class="hero">
      <div>
        <span class="badge">${escapeHtml(cfg.badge)}</span>
        <div class="meta">${escapeHtml(cfg.category || 'Guide')} · ${escapeHtml(cfg.readTime || '4 min read')}</div>
        <h1>${escapeHtml(cfg.h1)}</h1>
        <p class="lead">${escapeHtml(cfg.lead)}</p>
        <div class="ctas">
          <a class="btn btn-red" href="${ctaHref}">${escapeHtml(ctaLabel)}</a>
          <a class="btn btn-ghost" href="/?open_pass=1&from=${encodeURIComponent(slugName)}">🎟️ View Party Passes ($12.99+)</a>
        </div>
      </div>
      <div>
        <img src="${heroImgSrc}" alt="${escapeHtml(heroImgAlt)}" />
      </div>
    </section>

    <section class="grid-3">
      ${cfg.bullets.map(([t, d]) => `<div class="card"><h3>${escapeHtml(t)}</h3><p style="margin:0;color:#3E5448;font-size:0.93rem;">${escapeHtml(d)}</p></div>`).join('')}
    </section>

    ${editorialHtml}

    <section class="section">
      <h2 style="color:${themeDark};margin:0 0 8px;">${isEv ? '✨ Inside the 56-Artwork Studio Pack' : '🎁 Inside the Holiday Studio Artwork Pack'}</h2>
      <p style="margin:0 0 12px;color:#475569;">Every round shows one studio target picture. Guests get 60 seconds on their phone to describe it—then AI generates every player's image and scores the closest match!</p>
      <div class="grid-3">
        ${artCards.map(([src, alt, label]) => `<div class="card art-card"><img src="${src}" alt="${escapeHtml(alt)}" loading="lazy" /><strong>${escapeHtml(label)}</strong></div>`).join('')}
      </div>
    </section>

    <section class="section">
      <h2 style="color:${themeDark};margin:0 0 6px;">🎟️ Simple One-Time Party Passes (No Subscriptions)</h2>
      <p style="margin:0;color:#475569;">Start with <strong>1 free trial round</strong> first. Only the host needs a pass—all guests join free. All Party Pass sales are final.</p>
      <div class="price-row">
        <div class="price-card">
          <strong>🎉 48-Hour Party Pass</strong>
          <div class="price">$12.99</div>
          <p style="margin:0;font-size:0.9rem;color:#475569;">80 live AI images · Ideal for 1–2 parties (up to 20 guests) · Active 48 hours.</p>
        </div>
        <div class="price-card pop">
          <strong>⭐ Season Party Pass (Best Value)</strong>
          <div class="price">$29.99</div>
          <p style="margin:0;font-size:0.9rem;color:#475569;">250 live AI images · All 12 seasonal themes &amp; 56 artworks · Active 90 days.</p>
        </div>
        <div class="price-card">
          <strong>🏢 Corporate Event Pass</strong>
          <div class="price">$149</div>
          <p style="margin:0;font-size:0.9rem;color:#475569;">800 live AI images · Office parties &amp; client mixers up to 40 guests · Stripe receipt included.</p>
        </div>
      </div>
    </section>

    <section class="section card faq">
      <h2 style="margin:0 0 8px;">❓ Frequently Asked Questions</h2>
      ${cfg.faqs.map(([q, a]) => `<details open><summary>${escapeHtml(q)}</summary><p style="margin:6px 0 2px;color:#475569;">${escapeHtml(a)}</p></details>`).join('')}
    </section>

    <footer>
      <span>${brandMark} · <a href="${ctaHref}" style="color:${themeDark};font-weight:700;text-decoration:none;">Start Playing Free →</a></span>
      <span>More guides: ${otherLinks}</span>
    </footer>
  </main>
</body>
</html>`
  };
}
