// Main Host Hub + Persistent Roster/Leaderboard + QR Room Modal + Dedicated Phone Controller Mode

const App = (() => {
  const esc = (s) => String(s ?? '')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/"/g, '&quot;');

  const STORAGE_PLAYERS = 'tg26_players_v1';
  const STORAGE_ROOM = 'tg26_room_v1';
  const STORAGE_ADMIN_PIN = 'tg26_admin_pin_v1';
  const STORAGE_THEME = 'pc26_theme_override_v1';

  const SEASONAL_THEMES = {
    nye: {
      id: 'nye',
      label: '🥂 New Year\'s Eve (Dec 26 – Jan 5)',
      emoji: '🥂',
      themeColor: '#1A1D4D',
      badge: '🥂 NEW YEAR\'S EVE EDITION',
      heroTitle: 'The AI New Year\'s Eve & Countdown Party Game',
      heroSub: 'Everyone scans a QR code on their phone (zero app download!), studies the same midnight party artwork, and races to describe it before the countdown hits zero. AI recreates every guest\'s picture live!',
      heroImg: 'assets/hero-nye.jpg?v=nye1',
      heroAlt: 'Glittering New Year\'s Eve disco ball dropping over city fireworks with clinking champagne flutes and gold confetti',
      pillLeft: '🥂 NYE Pack Live',
      defaultPack: 'nye',
      showcaseTitle: '🥂 Peek Inside the New Year\'s Eve Pack',
      footerTag: 'Zero-install New Year\'s Eve & party game',
      guestCta: '🥂 Want to Host PromptClone at Your NYE or Next Party?',
      showcase: [
        { img: 'assets/nye-1.jpg', alt: 'Disco Ball Astronaut DJ artwork', score: '🏆 93% Match', title: '🪩 Disco Ball Astronaut DJ', prompt: '"Astronaut in neon shutter shades spinning vinyl under a giant disco ball with champagne towers…"' },
        { img: 'assets/nye-2.jpg', alt: 'Tuxedo Corgi Champagne Toast artwork', score: '🏆 91% Match', title: '🐶 Tuxedo Corgi Toast', prompt: '"Oil painting of a corgi in a velvet tuxedo and tiny top hat raising champagne under fireworks…"' },
        { img: 'assets/nye-3.jpg', alt: 'Claymation Midnight Clock Chaos artwork', score: '🏆 89% Match', title: '🕰️ Midnight Clock Raccoons', prompt: '"Three claymation raccoons in sparkly party hats hanging off giant golden midnight clock hands…"' },
      ],
    },
    christmas: {
      id: 'christmas',
      label: '🎅 Christmas & Holiday (Dec 1 – Dec 25)',
      emoji: '🎄',
      themeColor: '#0F3D29',
      badge: '🎅 CHRISTMAS & HOLIDAY EDITION',
      heroTitle: 'The AI Christmas & Holiday Party Game',
      heroSub: 'Everyone scans a QR code on their phone (zero app download!), studies the same festive artwork, and races to describe it in their own words. AI recreates every guest\'s picture live and crowns the closest match!',
      heroImg: 'assets/hero-xmas.jpg?v=xmas3',
      heroAlt: 'Santa Claus riding his reindeer sleigh over a glowing Christmas tree and wrapped presents',
      pillLeft: '🎅 Holiday Pack Live',
      defaultPack: 'holiday',
      showcaseTitle: '🎁 Peek Inside the Holiday Pack',
      footerTag: 'Zero-install Christmas & holiday party game',
      guestCta: '🎄 Want to Host PromptClone at Your Christmas or Office Party?',
      showcase: [
        { img: 'assets/holiday-3.jpg', alt: 'Cyberpunk Hover-Santa Christmas party artwork', score: '🏆 92% Match', title: '🎅 Cyberpunk Hover-Santa', prompt: '"Neon Santa riding a glowing hover-sleigh over a snowy futuristic city at night…"' },
        { img: 'assets/holiday-5.jpg', alt: 'Claymation Penguin Tree Chaos holiday artwork', score: '🏆 88% Match', title: '🐧 Claymation Penguin Chaos', prompt: '"Stop-motion clay penguins tangled in twinkling Christmas lights by a leaning tree…"' },
        { img: 'assets/holiday-1.jpg', alt: 'Gingerbread Ski Resort holiday artwork', score: '🏆 90% Match', title: '🎿 Gingerbread Ski Resort', prompt: '"Candy-cane ski lift over a frosting mountain with gingerbread skiers and gumdrops…"' },
      ],
    },
    superbowl: {
      id: 'superbowl',
      label: '🏈 Big Game Watch Party (Feb Weekend)',
      emoji: '🏈',
      themeColor: '#166534',
      badge: '🏈 BIG GAME WATCH PARTY EDITION',
      heroTitle: 'The AI Big Game & Halftime Party Game',
      heroSub: 'Keep the whole living room hyped during commercials and halftime! Guests scan a QR code on their phone (zero app download) and race to clone hilarious studio art live.',
      heroImg: 'assets/hero-superbowl.jpg?v=sb1',
      heroAlt: 'Friends cheering at a Big Game living-room football watch party with nachos, wings, foam fingers, and stadium lights',
      pillLeft: '🏈 Halftime Ready',
      defaultPack: 'all',
      showcaseTitle: '🏈 Fan-Favorite Studio Artworks',
      footerTag: 'Zero-install watch-party & halftime game',
      guestCta: '🏈 Want to Host PromptClone at Your Next Watch Party?',
      showcase: [
        { img: 'assets/sum-3.jpg', alt: 'Backyard Grillmaster Bear artwork', score: '🏆 93% Match', title: '🐻 Tailgate Grillmaster Bear', prompt: '"Grizzly bear in a checkered apron and chef hat flipping towering cheeseburgers on a smoking grill…"' },
        { img: 'assets/nye-1.jpg', alt: 'Disco Ball Astronaut DJ artwork', score: '🏆 91% Match', title: '🪩 Halftime Astronaut DJ', prompt: '"Astronaut in neon shutter shades spinning vinyl under a giant disco ball and fireworks…"' },
        { img: 'assets/sum-1.jpg', alt: 'Surfing Golden Taco Wave artwork', score: '🏆 90% Match', title: '🌮 Surfing Golden Retriever', prompt: '"Golden retriever in teal sunglasses and Hawaiian shirt surfing a turquoise wave with tacos…"' },
      ],
    },
    valentines: {
      id: 'valentines',
      label: '💘 Valentine\'s & Galentine\'s (Feb 1 – Feb 16)',
      emoji: '💘',
      themeColor: '#BE185D',
      badge: '💘 VALENTINE\'S & GALENTINE\'S EDITION',
      heroTitle: 'The AI Valentine\'s & Date-Night Party Game',
      heroSub: 'Perfect for Galentine\'s nights, couples parties, and friend dinners! Everyone scans a QR code on their phone (zero app download) and races to recreate Valentine\'s studio artwork with AI.',
      heroImg: 'assets/hero-valentines.jpg?v=val1',
      heroAlt: 'Parisian rooftop Valentine\'s celebration with floating heart balloons, rose-gold lights, and friends toasting',
      pillLeft: '💘 Valentine\'s Pack Live',
      defaultPack: 'valentines',
      showcaseTitle: '💘 Peek Inside the Valentine\'s Pack',
      footerTag: 'Zero-install Valentine\'s & date-night party game',
      guestCta: '💘 Want to Host PromptClone at Your Valentine\'s or Next Party?',
      showcase: [
        { img: 'assets/val-1.jpg', alt: 'Cupid Cat Café Barista artwork', score: '🏆 94% Match', title: '🐱 Cupid Cat Barista', prompt: '"Watercolor ginger tabby cat with tiny pink angel wings pouring heart latte art at a Parisian café…"' },
        { img: 'assets/val-2.jpg', alt: 'Disco Heart Roller Rink artwork', score: '🏆 91% Match', title: '🐧 Disco Heart Penguins', prompt: '"Two penguins in sequined jumpsuits and heart sunglasses roller-skating under a giant ruby heart disco ball…"' },
        { img: 'assets/val-3.jpg', alt: 'Origami Love-Letter Balloon artwork', score: '🏆 90% Match', title: '🎈 Origami Love Balloon', prompt: '"3D paper-cut hot air balloon folded from pink love letters carrying two teddy bears sharing a strawberry…"' },
      ],
    },
    stpatricks: {
      id: 'stpatricks',
      label: '🍀 St. Patrick\'s Party (Mar 10 – Mar 20)',
      emoji: '🍀',
      themeColor: '#047857',
      badge: '🍀 ST. PATRICK\'S PARTY EDITION',
      heroTitle: 'The AI St. Patrick\'s & Pub-Night Party Game',
      heroSub: 'Turn any living room, pub table, or office mixer into a hilarious AI art showdown! Guests scan a QR code on their phone in 4 seconds — zero app download required.',
      heroImg: 'assets/hero-party.jpg?v=p1',
      heroAlt: 'Friends celebrating game night with confetti, string lights, and glowing party Polaroids',
      pillLeft: '🍀 Party Pack Live',
      defaultPack: 'all',
      showcaseTitle: '✨ Peek Inside the Studio Pack',
      footerTag: 'Zero-install St. Patrick\'s & party game',
      guestCta: '🍀 Want to Host PromptClone at Your Next Party?',
      showcase: null,
    },
    cincodemayo: {
      id: 'cincodemayo',
      label: '🌮 Cinco de Mayo Fiesta (May 1 – May 6)',
      emoji: '🌮',
      themeColor: '#006847',
      badge: '🌮 CINCO DE MAYO FIESTA EDITION',
      heroTitle: 'The AI Cinco de Mayo & Fiesta Party Game',
      heroSub: 'Spice up your courtyard fiesta, taco night, or office Cinco de Mayo celebration! Guests scan a QR code on their phone (zero app download) and battle to clone studio art with AI.',
      heroImg: 'assets/hero-cincodemayo.jpg?v=cdm1',
      heroAlt: 'Twilight Cinco de Mayo courtyard fiesta with colorful papel picado banners, marigolds, tacos, and toasting friends',
      pillLeft: '🌮 Fiesta Ready',
      defaultPack: 'all',
      showcaseTitle: '🌮 Fiesta Favorites Inside the Studio Pack',
      footerTag: 'Zero-install Cinco de Mayo & fiesta party game',
      guestCta: '🌮 Want to Host PromptClone at Your Fiesta or Next Party?',
      showcase: [
        { img: 'assets/sum-1.jpg', alt: 'Surfing Golden Taco Wave artwork', score: '🏆 93% Match', title: '🌮 Surfing Taco Retriever', prompt: '"Golden retriever in teal sunglasses surfing a turquoise ocean wave balancing a plate of three crunchy tacos…"' },
        { img: 'assets/hal-2.jpg', alt: 'Skeleton Mariachi Rooftop Jam artwork', score: '🏆 92% Match', title: '🎸 Rooftop Mariachi Band', prompt: '"Three cheerful sugar-skull skeletons in embroidered sombreros playing guitar, trumpet, and violin under marigolds…"' },
        { img: 'assets/sum-2.jpg', alt: 'Flamingo Pineapple Pool DJ artwork', score: '🏆 90% Match', title: '🦩 Pineapple Pool DJ', prompt: '"Pink flamingo in shutter shades spinning records inside a giant floating inflatable pineapple booth…"' },
      ],
    },
    spring: {
      id: 'spring',
      label: '🌸 Spring & Patio Party (Mar 21 – May 31)',
      emoji: '🌸',
      themeColor: '#0D9488',
      badge: '🌸 SPRING & PATIO EDITION',
      heroTitle: 'The AI Spring & Game-Night Party Game',
      heroSub: 'Built for patio hangouts, spring birthdays, showers, and office mixers! Everyone scans a QR code on their phone (zero app download) and races to clone studio artwork with AI.',
      heroImg: 'assets/hero-party.jpg?v=p1',
      heroAlt: 'Friends celebrating game night with confetti, string lights, and glowing party Polaroids',
      pillLeft: '🌸 56 Studio Artworks',
      defaultPack: 'all',
      showcaseTitle: '✨ Peek Inside the Studio Pack',
      footerTag: 'Zero-install spring & group party game',
      guestCta: '🌸 Want to Host PromptClone at Your Next Party?',
      showcase: null,
    },
    july4: {
      id: 'july4',
      label: '🎆 4th of July Celebration (Jul 1 – Jul 6)',
      emoji: '🎆',
      themeColor: '#1D4ED8',
      badge: '🎆 4TH OF JULY EDITION',
      heroTitle: 'The AI 4th of July & Fireworks Party Game',
      heroSub: 'Perfect while waiting for the fireworks or hanging out at a backyard cookout! Guests scan a QR code on their phone (zero app download) and compete for the closest AI clone.',
      heroImg: 'assets/hero-july4.jpg?v=j4_1',
      heroAlt: '4th of July waterfront deck celebration with red, white, blue, and gold fireworks and friends holding glowing sparklers',
      pillLeft: '🎆 Summer Pack Live',
      defaultPack: 'summer',
      showcaseTitle: '🎆 Peek Inside the Cookout & Summer Pack',
      footerTag: 'Zero-install 4th of July & cookout party game',
      guestCta: '🎆 Want to Host PromptClone at Your 4th of July Cookout?',
      showcase: [
        { img: 'assets/sum-3.jpg', alt: 'Backyard Grillmaster Bear artwork', score: '🏆 93% Match', title: '🐻 Backyard Grillmaster Bear', prompt: '"Storybook grizzly bear in a checkered apron and chef hat grilling towering cheeseburgers with watermelon and fireflies…"' },
        { img: 'assets/sum-4.jpg', alt: 'Ice-Cream Cone Lighthouse artwork', score: '🏆 91% Match', title: '🍦 Ice-Cream Cone Lighthouse', prompt: '"Isometric 3D diorama of a seaside lighthouse built like a triple-scoop waffle cone with sprinkles and a red sailboat…"' },
        { img: 'assets/sum-2.jpg', alt: 'Flamingo Pineapple Pool DJ artwork', score: '🏆 90% Match', title: '🦩 Pineapple Pool DJ', prompt: '"Pink flamingo in white shutter shades DJing inside a giant floating inflatable pineapple in a glowing pool…"' },
      ],
    },
    summer: {
      id: 'summer',
      label: '☀️ Summer & BBQ Bash (Jun 1 – Aug 31)',
      emoji: '☀️',
      themeColor: '#0891B2',
      badge: '☀️ SUMMER & BBQ EDITION',
      heroTitle: 'The AI Summer BBQ & Backyard Party Game',
      heroSub: 'Play anywhere — backyard BBQ, beach house, cabin weekend, or team offsite! No TV or app download required; everyone scans a QR on their phone and laughs at the Summer Pack AI reveals.',
      heroImg: 'assets/hero-summer.jpg?v=sum1',
      heroAlt: 'Golden-hour backyard summer BBQ and pool party with glowing string lights, flamingo float, grill, and laughing friends',
      pillLeft: '☀️ Summer Pack Live',
      defaultPack: 'summer',
      showcaseTitle: '☀️ Peek Inside the Summer & BBQ Pack',
      footerTag: 'Zero-install summer & backyard party game',
      guestCta: '☀️ Want to Host PromptClone at Your Summer Party?',
      showcase: [
        { img: 'assets/sum-1.jpg', alt: 'Surfing Golden Taco Wave artwork', score: '🏆 94% Match', title: '🏄 Surfing Taco Retriever', prompt: '"Retro surf-poster golden retriever in teal sunglasses and Hawaiian shirt riding a wave with three crunchy tacos…"' },
        { img: 'assets/sum-2.jpg', alt: 'Flamingo Pineapple Pool DJ artwork', score: '🏆 91% Match', title: '🦩 Pineapple Pool DJ', prompt: '"3D pink flamingo in shutter shades mixing records inside a giant floating inflatable pineapple in a backyard pool…"' },
        { img: 'assets/sum-3.jpg', alt: 'Backyard Grillmaster Bear artwork', score: '🏆 90% Match', title: '🐻 Backyard Grillmaster Bear', prompt: '"Friendly grizzly bear in a red checkered apron and chef hat flipping towering cheeseburgers with fireflies…"' },
      ],
    },
    halloween: {
      id: 'halloween',
      label: '🎃 Halloween Spooky Night (Oct 1 – Nov 2)',
      emoji: '🎃',
      themeColor: '#4C1D95',
      badge: '🎃 HALLOWEEN PARTY EDITION',
      heroTitle: 'The AI Halloween & Spooky Party Game',
      heroSub: 'Costume party, office Halloween mixer, or spooky game night! Guests scan a QR code on their phones (zero app download) and race to recreate our new Halloween Pack artworks with AI.',
      heroImg: 'assets/hero-halloween.jpg?v=hal1',
      heroAlt: 'Cozy-spooky Halloween porch party with glowing jack-o-lanterns, purple fairy lights, costumed friends, and full moon',
      pillLeft: '🎃 Halloween Pack Live',
      defaultPack: 'halloween',
      showcaseTitle: '🎃 Peek Inside the Halloween Pack',
      footerTag: 'Zero-install Halloween & costume party game',
      guestCta: '🎃 Want to Host PromptClone at Your Halloween Party?',
      showcase: [
        { img: 'assets/hal-1.jpg', alt: 'Witch Corgi Potion Brewery artwork', score: '🏆 94% Match', title: '🧙 Witch Corgi Cauldron', prompt: '"Fluffy corgi in a crooked starry purple witch hat and gold glasses stirring a glowing green candy-corn cauldron…"' },
        { img: 'assets/hal-2.jpg', alt: 'Skeleton Mariachi Rooftop Jam artwork', score: '🏆 92% Match', title: '💀 Rooftop Skeleton Mariachi', prompt: '"Three colorful sugar-skull skeletons in embroidered sombreros playing guitar, trumpet, and violin under a huge full moon…"' },
        { img: 'assets/hal-3.jpg', alt: 'Stained-Glass Ghost Train artwork', score: '🏆 90% Match', title: '🚂 Stained-Glass Ghost Train', prompt: '"Art Nouveau stained-glass mosaic of a friendly teal ghost conductor waving a lantern from a purple steam train…"' },
      ],
    },
    thanksgiving: {
      id: 'thanksgiving',
      label: '🦃 Thanksgiving & Friendsgiving (Nov 3 – Nov 30)',
      emoji: '🦃',
      themeColor: '#9A3412',
      badge: '🦃 THANKSGIVING & FRIENDSGIVING EDITION',
      heroTitle: 'The AI Thanksgiving & Friendsgiving Game',
      heroSub: 'Zero prep for after-dinner laughs from kids to grandparents! Everyone scans a QR code on their phone (no app download) and races to describe the same picture to AI.',
      heroImg: 'assets/hero-party.jpg?v=p1',
      heroAlt: 'Friends celebrating game night with confetti, string lights, and glowing party Polaroids',
      pillLeft: '🦃 Family-Safe Fun',
      defaultPack: 'all',
      showcaseTitle: '✨ Peek Inside the Studio Pack',
      footerTag: 'Zero-install Thanksgiving & family party game',
      guestCta: '🦃 Want to Host PromptClone at Your Holiday Party?',
      showcase: null,
    },
    party: {
      id: 'party',
      label: '🎉 Classic Game Night (Year-Round)',
      emoji: '🎉',
      themeColor: '#6D28D9',
      badge: '🎉 CLASSIC GAME NIGHT EDITION',
      heroTitle: 'The AI Reverse-Prompt Party Game on Phones',
      heroSub: 'Everyone scans a QR code on their phone (zero app download!), studies the same studio artwork, and races to describe it in their own words. AI recreates every guest\'s picture live!',
      heroImg: 'assets/hero-party.jpg?v=p1',
      heroAlt: 'Friends celebrating game night with confetti, string lights, and glowing party Polaroids',
      pillLeft: '🎉 56 Studio Artworks',
      defaultPack: 'all',
      showcaseTitle: '✨ Peek Inside the Studio Pack',
      footerTag: 'Zero-install AI party game for 2–40 phones',
      guestCta: '🎉 Want to Host PromptClone at Your Next Party?',
      showcase: [
        { img: 'assets/nye-1.jpg', alt: 'Disco Ball Astronaut DJ artwork', score: '🏆 93% Match', title: '🪩 Disco Ball Astronaut DJ', prompt: '"Astronaut in neon shutter shades spinning vinyl under a giant disco ball…"' },
        { img: 'assets/val-1.jpg', alt: 'Cupid Cat Café Barista artwork', score: '🏆 92% Match', title: '🐱 Cupid Cat Barista', prompt: '"Watercolor ginger cat with tiny pink angel wings pouring heart latte art at a Parisian café…"' },
        { img: 'assets/sum-1.jpg', alt: 'Surfing Golden Taco Wave artwork', score: '🏆 91% Match', title: '🏄 Surfing Taco Retriever', prompt: '"Retro surf-poster golden retriever in teal sunglasses riding a turquoise wave with three tacos…"' },
      ],
    },
  };

  function getSuperBowlSundayDay(year) {
    // 2nd Sunday of February for any year
    const feb1Dow = new Date(year, 1, 1).getDay();
    return 1 + ((7 - feb1Dow) % 7) + 7;
  }

  function getCalendarThemeId(now = new Date()) {
    const y = now.getFullYear();
    const m = now.getMonth() + 1; // 1–12
    const d = now.getDate();      // 1–31
    if ((m === 12 && d >= 26) || (m === 1 && d <= 5)) return 'nye';
    if (m === 12 && d <= 25) return 'christmas';
    if (m === 2) {
      const sbSun = getSuperBowlSundayDay(y);
      if (d >= sbSun - 2 && d <= sbSun) return 'superbowl';
      if (d <= 16) return 'valentines';
      return 'party';
    }
    if (m === 3 && d >= 10 && d <= 20) return 'stpatricks';
    if (m === 5 && d >= 1 && d <= 6) return 'cincodemayo';
    if ((m === 3 && d >= 21) || m === 4 || m === 5) return 'spring';
    if (m === 7 && d >= 1 && d <= 6) return 'july4';
    if (m >= 6 && m <= 8) return 'summer';
    if (m === 10 || (m === 11 && d <= 2)) return 'halloween';
    if (m === 11 && d >= 3) return 'thanksgiving';
    return 'party';
  }

  function getThemeOverride() {
    try {
      const q = new URLSearchParams(window.location.search).get('theme');
      if (q && SEASONAL_THEMES[q]) return q;
    } catch (_) {}
    try {
      const saved = localStorage.getItem(STORAGE_THEME);
      if (saved && SEASONAL_THEMES[saved]) return saved;
    } catch (_) {}
    return '';
  }

  function setThemeOverride(id) {
    try {
      if (id && SEASONAL_THEMES[id]) localStorage.setItem(STORAGE_THEME, id);
      else localStorage.removeItem(STORAGE_THEME);
    } catch (_) {}
    applyActiveTheme();
  }

  function getActiveTheme() {
    const ov = getThemeOverride();
    const id = (ov && SEASONAL_THEMES[ov]) ? ov : getCalendarThemeId();
    const base = SEASONAL_THEMES[id] || SEASONAL_THEMES.party;
    return {
      ...base,
      showcase: base.showcase || SEASONAL_THEMES.party.showcase,
      isAuto: !ov,
    };
  }

  function applyActiveTheme() {
    const theme = getActiveTheme();
    try {
      document.documentElement.dataset.theme = theme.id;
      const meta = document.querySelector('meta[name="theme-color"]');
      if (meta && theme.themeColor) meta.setAttribute('content', theme.themeColor);
      const brandEmoji = document.getElementById('brand-emoji');
      if (brandEmoji) brandEmoji.textContent = theme.emoji;
      // Dynamically keep the browser tab title matched to the active seasonal edition
      const tabSub = theme.heroTitle.replace(/^The AI\s+/i, 'AI ');
      document.title = /on phones/i.test(tabSub) ? `PromptClone - ${tabSub}` : `PromptClone - ${tabSub} on Phones`;
      // Dynamically update browser tab favicon to match the active seasonal theme (falls back to evergreen P-sparkle SVG)
      const favSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect x="2" y="2" width="60" height="60" rx="15" fill="${theme.themeColor || '#141A3D'}" stroke="#F5C451" stroke-width="3.5"/><text x="32" y="45" text-anchor="middle" font-size="36">${theme.emoji}</text></svg>`;
      const favHref = 'data:image/svg+xml,' + encodeURIComponent(favSvg);
      let favLink = document.getElementById('pc-favicon') || document.querySelector('link[rel="icon"][type="image/svg+xml"]');
      if (!favLink) {
        favLink = document.createElement('link');
        favLink.id = 'pc-favicon';
        favLink.rel = 'icon';
        favLink.type = 'image/svg+xml';
        document.head.appendChild(favLink);
      }
      favLink.href = favHref;
    } catch (_) {}
    return theme;
  }

  function trackEvent(eventName, params = {}) {
    try {
      const h = window.location.hostname;
      if (h !== 'promptclone.party' && h !== 'www.promptclone.party') return;
      if (typeof window.gtag === 'function') window.gtag('event', eventName, params);
    } catch (_) {}
  }

  function getAdminPin() {
    try {
      const saved = localStorage.getItem(STORAGE_ADMIN_PIN);
      if (saved && saved.trim()) return saved.trim();
    } catch (_) {}
    return '';
  }

  function setAdminPin(pin) {
    const clean = String(pin || '').trim();
    try {
      if (clean) localStorage.setItem(STORAGE_ADMIN_PIN, clean);
      else localStorage.removeItem(STORAGE_ADMIN_PIN);
    } catch (_) {}
  }

  let players = loadPlayers();
  let currentGameKey = null; // null = Hub
  let currentGame = null;
  let lastHostBroadcast = { game: null, phase: 'hub', payload: {} };
  let customShareBase = '';

  // Legacy starter names shipped in earlier builds — purged from saved rosters so real parties start clean.
  const LEGACY_DEMO = { p_1: 'maya', p_2: 'leo', p_3: 'mom', p_4: 'dad' };

  function loadPlayers() {
    try {
      const raw = localStorage.getItem(STORAGE_PLAYERS);
      if (raw) {
        const arr = JSON.parse(raw);
        if (Array.isArray(arr)) {
          return arr.filter(p => p && p.name && !(
            !p.remote && LEGACY_DEMO[p.id] && LEGACY_DEMO[p.id] === String(p.name).toLowerCase() && !(p.score > 0)
          ));
        }
      }
    } catch (_) {}
    return []; // Empty roster: guests appear automatically as they scan the QR code
  }

  function savePlayers() {
    try { localStorage.setItem(STORAGE_PLAYERS, JSON.stringify(players)); } catch (_) {}
  }

  function getPlayers() { return players; }

  function addPlayer({ id, name, ageGroup = 'adult', avatar, remote = false }) {
    const clean = String(name || '').trim();
    if (!clean) return null;
    // 1. Exact ID match always wins (same device re-announcing)
    let existing = id ? players.find(p => p.id === id) : null;
    // 2. Same name (case-insensitive) = same guest re-joining (e.g. reopened the link / new tab / site update).
    //    Rebind to the newest device ID and keep their score instead of creating a duplicate.
    if (!existing) {
      existing = players.find(p => p.name.toLowerCase() === clean.toLowerCase()) || null;
    }
    if (existing) {
      if (id && remote) existing.id = id;
      existing.name = clean;
      existing.ageGroup = ageGroup;
      if (avatar) existing.avatar = avatar;
      if (remote) existing.remote = true;
      savePlayers();
      updateTopbar();
      return existing;
    }
    const p = {
      id: id || ('p_' + Date.now() + '_' + Math.random().toString(36).slice(2, 5)),
      name: clean,
      ageGroup,
      avatar: avatar || GAME_DATA.avatars[players.length % GAME_DATA.avatars.length],
      score: 0,
      remote,
    };
    players.push(p);
    savePlayers();
    updateTopbar();
    return p;
  }

  function removePlayer(id) {
    players = players.filter(p => p.id !== id);
    savePlayers();
    updateTopbar();
  }

  function clearRoster() {
    players = [];
    savePlayers();
    updateTopbar();
    broadcastHostState(lastHostBroadcast.game, lastHostBroadcast.phase, lastHostBroadcast.payload);
  }

  function addScore(playerId, delta) {
    const p = players.find(x => x.id === playerId);
    if (!p) return;
    p.score = Math.max(0, (p.score || 0) + delta);
    savePlayers();
    updateTopbar();
  }

  function resetScores() {
    players.forEach(p => { p.score = 0; });
    savePlayers();
    updateTopbar();
    broadcastHostState(lastHostBroadcast.game, lastHostBroadcast.phase, lastHostBroadcast.payload);
    SoundFX.pop();
  }

  function resetPlayerScore(playerId) {
    const p = players.find(x => x.id === playerId);
    if (!p) return;
    p.score = 0;
    savePlayers();
    updateTopbar();
    broadcastHostState(lastHostBroadcast.game, lastHostBroadcast.phase, lastHostBroadcast.payload);
    SoundFX.pop();
  }

  function getStage() {
    return document.getElementById('stage');
  }

  let hostStateSeq = 0;

  function broadcastHostState(game, phase, payload = {}) {
    lastHostBroadcast = { game, phase, payload };
    RoomSync.send({
      type: 'HOST_STATE',
      stateSeq: ++hostStateSeq,
      game,
      phase,
      payload,
      leaderboard: players.map(p => ({ id: p.id, name: p.name, avatar: p.avatar, score: p.score })),
    });
  }

  function updateTopbar() {
    const leader = [...players].sort((a, b) => b.score - a.score)[0];
    const lbBtn = document.getElementById('btn-leaderboard');
    if (lbBtn && leader) {
      lbBtn.textContent = leader.score > 0 ? `🏆 ${leader.name} (${leader.score})` : `🏆 Scores`;
    }
    const qrBtn = document.getElementById('btn-qr');
    if (qrBtn) {
      const code = RoomSync.getRoomCode();
      qrBtn.textContent = `📱 QR · ${code}`;
    }
  }

  function isMidRound() {
    if (!currentGameKey) return false;
    const p = lastHostBroadcast.phase;
    return ['writing', 'collecting', 'pass_input', 'defend', 'prompt', 'guess', 'live', 'reveal', 'trivia', 'pitch', 'chain'].includes(p);
  }

  function updateGameNav() {
    const bar = document.getElementById('game-nav');
    if (!bar) return;
    if (!currentGameKey) {
      bar.style.display = 'none';
      bar.innerHTML = '';
      return;
    }
    const meta = GAMES_META.find(g => g.key === currentGameKey);
    bar.style.display = 'flex';
    bar.innerHTML = `
      <button class="btn btn-sm" id="btn-back-menu" style="gap:6px;padding:7px 13px;">
        <span style="font-size:1.1rem;line-height:1;">←</span>
        <span>Main Menu</span>
      </button>
      <div class="row" style="gap:6px;">
        <span class="xs muted" style="font-weight:700;">${meta ? `${meta.icon} ${esc(meta.title)}` : ''}</span>
        <button class="btn btn-sm" id="btn-this-rules">📖 Rules</button>
      </div>`;

    document.getElementById('btn-back-menu').onclick = () => {
      SoundFX.pop();
      requestReturnHome();
    };
    document.getElementById('btn-this-rules').onclick = () => {
      SoundFX.pop();
      openGameRulesModal(currentGameKey);
    };
  }

  function openGameRulesModal(key) {
    const g = GAMES_META.find(x => x.key === key);
    if (!g) { openGuideModal(); return; }
    const m = document.getElementById('modal-root');
    m.innerHTML = `
      <div class="modal-backdrop" id="modal-bg">
        <div class="modal stack" style="max-width:480px;">
          <div class="row-between">
            <h2>${g.icon} ${esc(g.title)} Rules</h2>
            <button class="btn btn-sm" id="modal-close">✕</button>
          </div>
          <div class="row">
            <span class="tag tag-gold">👥 ${esc(g.players)}</span>
            <span class="tag">⏱️ ${esc(g.time)}</span>
          </div>
          <div class="xs muted">📱 ${esc(g.devices)}</div>
          <ol class="small" style="margin:0;padding-left:18px;display:flex;flex-direction:column;gap:6px;">
            ${g.rules.map(r => `<li>${esc(r)}</li>`).join('')}
          </ol>
          <div class="row-between">
            <button class="btn btn-sm" id="rules-all">All Games Guide</button>
            <button class="btn btn-primary" id="rules-ok">Back to Game</button>
          </div>
        </div>
      </div>`;
    document.getElementById('modal-close').onclick = closeModal;
    document.getElementById('rules-ok').onclick = closeModal;
    document.getElementById('modal-bg').onclick = (e) => { if (e.target.id === 'modal-bg') closeModal(); };
    document.getElementById('rules-all').onclick = () => { closeModal(); openGuideModal(); };
  }

  function requestReturnHome(fromPopState = false) {
    if (!currentGameKey) return;
    if (isMidRound()) {
      if (fromPopState) {
        try { window.history.pushState({ view: 'game', key: currentGameKey }, '', `#${currentGameKey}`); } catch (_) {}
      }
      const m = document.getElementById('modal-root');
      m.innerHTML = `
        <div class="modal-backdrop" id="modal-bg">
          <div class="modal stack" style="max-width:410px;">
            <div class="row-between">
              <h2>← Leave Active Round?</h2>
              <button class="btn btn-sm" id="leave-stay-x">✕</button>
            </div>
            <p class="small muted" style="margin:0;">A round is currently in progress. Returning to the Main Menu will end this round, <strong>but all leaderboard scores stay saved!</strong></p>
            <div class="row">
              <button class="btn btn-primary" style="flex:1;" id="leave-stay">Keep Playing</button>
              <button class="btn" style="flex:1;" id="leave-go">← Main Menu</button>
            </div>
          </div>
        </div>`;
      document.getElementById('leave-stay-x').onclick = closeModal;
      document.getElementById('leave-stay').onclick = closeModal;
      document.getElementById('modal-bg').onclick = (e) => { if (e.target.id === 'modal-bg') closeModal(); };
      document.getElementById('leave-go').onclick = () => {
        closeModal();
        openGame(null, { skipPush: true });
      };
      return;
    }
    openGame(null, { skipPush: fromPopState });
  }

  function openGame(key, opts = {}) {
    if (key && key !== 'promptClone' && Games[key] && players.length === 0) {
      // Bonus mini-games are turn-based and need at least one player in the roster
      openQRModal();
      return;
    }
    if (currentGame && currentGame.cleanup) currentGame.cleanup();
    currentGameKey = key;
    if (!key) {
      currentGame = null;
      broadcastHostState(null, 'hub', {});
      updateGameNav();
      if (!opts.skipPush) {
        try { window.history.pushState({ view: 'hub' }, '', window.location.pathname + window.location.search); } catch (_) {}
      }
      renderHub();
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    const factory = Games[key];
    if (!factory) return;
    if (!opts.skipPush) {
      try { window.history.pushState({ view: 'game', key }, '', `#${key}`); } catch (_) {}
    }
    lastHostBroadcast = { game: key, phase: 'lobby', payload: {} };
    updateGameNav();
    currentGame = factory(publicApi);
    currentGame.render();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  const GAMES_META = [
    {
      key: 'promptClone',
      icon: '🔍',
      title: 'Prompt Clone!',
      tag: 'NEW · 3-MIN CHALLENGE',
      tagClass: 'tag-new',
      players: '2–12+ players',
      time: '3–5 min/round',
      devices: 'Best with phones (QR) or pass-and-play',
      desc: 'Everyone studies the same AI image and writes a prompt to recreate it. AI regenerates every player\'s image and grades resemblance %!',
      meta: '2–12+ players · 3–5 min · All Ages',
      rules: [
        'Host shows the Target AI Image (or uploads any custom photo) and starts the 1, 2, or 3-minute timer.',
        'Every player scans the QR code on their phone (or passes the Host device) to type an AI prompt describing every detail they see—subject, setting, props, colors, and art style.',
        'When time is up, tap "Generate Images & Grade All": the AI paints each player\'s prompt side-by-side with the original and awards 0–100% resemblance scores + points!',
      ],
    },
    {
      key: 'turkeyCourt',
      icon: '⚖️',
      title: 'Turkey Court',
      tag: 'AI JUDGE + TWISTS',
      tagClass: 'tag-gold',
      players: '2–12 players',
      time: '2–3 min/case',
      devices: '1 Host screen (+ optional phone jury)',
      desc: 'Defend yourself against hilarious Thanksgiving charges while the AI Judge slams live mid-speech OBJECTION plot twists!',
      meta: '2–12 players · 2–3 min · Improv',
      rules: [
        'Pick 2 defendants (or adult-kid teams) to face a funny Thanksgiving charge.',
        'Each side gets 25 seconds to argue out loud—halfway through, the AI Judge slams a surprise OBJECTION plot twist you must react to on the spot!',
        'Other players can vote or drop twists from their QR phones. The AI Judge scores Creativity, Logic, and Quick Recovery.',
      ],
    },
    {
      key: 'promptPanic',
      icon: '🎨',
      title: 'Prompt Panic!',
      tag: 'AI TABOO + BUZZER',
      tagClass: 'tag-kid',
      players: '3–10 players',
      time: '2–3 min/round',
      devices: 'Host screen + QR buzzers (or table buzzers)',
      desc: 'Taboo meets Pictionary! You have 35 seconds to get the AI to draw a secret phrase WITHOUT typing the banned words—then everyone races to buzz in as it unblurs!',
      meta: '3–10 players · 2–3 min · AI Taboo',
      rules: [
        'One player/team peeks at the secret phrase and its red 🚫 Banned Words (like "turkey", "skateboard", "sunset").',
        'You have 35 seconds to make the AI draw the scene WITHOUT typing any banned word—use synonyms, clues, or kid-friendly clue chips (e.g., "gobbler bird on a wooden board with wheels at golden dusk")!',
        'The AI image appears heavily blurred and slowly sharpens—everyone else races to BUZZ IN and guess the secret phrase! Faster guesses win bigger points.',
      ],
    },
    {
      key: 'gobbleBomb',
      icon: '💣',
      title: 'Pass the Gobble Bomb',
      tag: 'ONE-PHONE HOT POTATO',
      tagClass: 'tag-new',
      players: '3–12 players',
      time: '1–2 min/round',
      devices: '1 phone passed around the table',
      desc: 'Pass one phone around the table, shout a story sentence using the twist word, and pass before the hidden turkey fuse blows!',
      meta: '3–12 players · 1–2 min · 1 Phone',
      rules: [
        'Choose Chill, Chaos, or Lightning fuse speed and tap "Light the Turkey Fuse!" (nobody knows the exact timer!).',
        'Whoever holds the phone says the next sentence of the story using the flashing Twist Word (plus any surprise Modifier like Rhyme or Whisper!) and smashes PASS.',
        'When the Gobble Bomb explodes, everyone else scores +100 Survivor Points and the AI builds an illustrated Storybook of what you created!',
      ],
    },
    {
      key: 'spotTheBot',
      icon: '🤖',
      title: 'Spot the Bot',
      tag: 'DINNER TABLE EDITION',
      tagClass: 'tag-gold',
      players: '3–10 players',
      time: '3–4 min/round',
      devices: 'Best with phones (QR) or pass-and-play',
      desc: 'Everyone submits a witty answer and AI sneaks in fake ones. Race to slam "THAT\'S A BOT!"—or score points for fooling the table!',
      meta: '3–10 players · 3–4 min · Bluffing',
      rules: [
        'Read the dinner-table prompt aloud. Every player secretly submits a funny 1-sentence answer via their QR phone or pass-and-play.',
        'The AI mixes 1–2 convincing fake Bot answers into the shuffled pile and reveals them one by one.',
        'Race to slam "THAT\'S A BOT!" if you think it\'s AI! Fast correct catches score big; false alarms give the human author a +150 Fooler Bonus!',
      ],
    },
    {
      key: 'feastShowdown',
      icon: '🏆',
      title: 'Feast Showdown',
      tag: 'AGE-BALANCED QUIZ',
      tagClass: 'tag-kid',
      players: '2–12+ players',
      time: '2–5 min',
      devices: 'Host screen + QR buzzers (or table buzzers)',
      desc: '3 fast mini-modes: Lightning Buzz (auto-scaled Kid/Teen/Adult trivia), Absurd Dish Pitch Battle, and 5-second Rapid-Fire Chain!',
      meta: '2–12+ players · 2–5 min · Fair for Kids',
      rules: [
        'Lightning Buzz: Pick Kid, Teen, or Adult difficulty so everyone competes fairly—first to buzz in gets to answer (+200 pts).',
        'Pitch Battle: AI invents a wild fusion dish (like Pumpkin Pie Sushi)—20 seconds to pitch a commercial jingle, then vote for the funniest!',
        'Rapid-Fire Chain: 5 seconds per player around the table to shout an item in the category without repeating!',
      ],
    },
  ];

  function loadImgForCanvas(src) {
    return new Promise((resolve) => {
      if (!src) return resolve(null);
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = src;
    });
  }

  function drawCoverImg(ctx, img, x, y, w, h, radius = 16) {
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, radius);
    ctx.clip();
    if (img && img.width && img.height) {
      const scale = Math.max(w / img.width, h / img.height);
      const dw = img.width * scale;
      const dh = img.height * scale;
      ctx.drawImage(img, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
    } else {
      ctx.fillStyle = '#EFE4D2';
      ctx.fillRect(x, y, w, h);
    }
    ctx.restore();
    ctx.strokeStyle = 'rgba(217, 155, 38, 0.45)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, radius);
    ctx.stroke();
  }

  function wrapCanvasText(ctx, text, x, y, maxW, lineH, maxLines = 3) {
    const words = String(text || '').split(/\s+/);
    let line = '';
    let lines = 0;
    for (let i = 0; i < words.length; i++) {
      const test = line ? `${line} ${words[i]}` : words[i];
      if (ctx.measureText(test).width > maxW && line) {
        lines++;
        if (lines >= maxLines) {
          ctx.fillText(line.slice(0, -1) + '…', x, y);
          return y + lineH;
        }
        ctx.fillText(line, x, y);
        line = words[i];
        y += lineH;
      } else {
        line = test;
      }
    }
    if (line) ctx.fillText(line, x, y);
    return y + lineH;
  }

  // Generate a crisp 900x1350 viral Round Recap image (Target + Winner + Wildest Entry) for iMessage/IG/TikTok!
  async function shareRoundRecap({ title, targetSrc, winner, wild, totalPlayers }) {
    const W = 900, H = 1350;
    const c = document.createElement('canvas');
    c.width = W; c.height = H;
    const ctx = c.getContext('2d');

    // Dark festive card background matched to the active seasonal theme
    const activeTheme = getActiveTheme();
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, activeTheme.themeColor || '#141A3D');
    bg.addColorStop(1, '#070B1A');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Top brand header
    ctx.fillStyle = '#F5C451';
    ctx.font = '800 34px system-ui, -apple-system, sans-serif';
    ctx.fillText(`${activeTheme.emoji || '✨'} PROMPTCLONE`, 46, 72);
    ctx.fillStyle = '#B9D3C3';
    ctx.font = '600 22px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText('promptclone.party', W - 46, 70);
    ctx.textAlign = 'left';

    ctx.fillStyle = '#FFF7EC';
    ctx.font = '800 32px Georgia, serif';
    ctx.fillText(`🎯 ${title || 'Reverse-Prompt Showdown'} (${totalPlayers || 1} Players)`, 46, 122);

    // Load images concurrently
    const [tImg, wImg, xImg] = await Promise.all([
      loadImgForCanvas(targetSrc),
      loadImgForCanvas(winner?.imgSrc),
      loadImgForCanvas(wild?.imgSrc),
    ]);

    // Original Target Image (top big panel)
    drawCoverImg(ctx, tImg, 46, 146, W - 92, 390, 20);
    ctx.fillStyle = 'rgba(6, 24, 15, 0.8)';
    ctx.beginPath(); ctx.roundRect(62, 162, 230, 38, 19); ctx.fill();
    ctx.fillStyle = '#FFE082';
    ctx.font = '800 18px system-ui, sans-serif';
    ctx.fillText('ORIGINAL PICTURE', 82, 187);

    // Two side-by-side result panels (Winner vs Wildest/Runner-Up)
    const colW = wild ? 392 : (W - 92);
    const panelY = 564;
    if (winner) {
      ctx.fillStyle = '#123E2A';
      ctx.beginPath(); ctx.roundRect(46, panelY, colW, 630, 20); ctx.fill();
      ctx.strokeStyle = '#F5C451'; ctx.lineWidth = 3; ctx.stroke();

      ctx.fillStyle = '#F5C451';
      ctx.font = '800 22px system-ui, sans-serif';
      ctx.fillText(`👑 #1 WINNER · ${winner.score}%`, 66, panelY + 40);
      ctx.fillStyle = '#FFF7EC';
      ctx.font = '700 24px system-ui, sans-serif';
      ctx.fillText(`${winner.avatar || '✨'} ${String(winner.name || '').slice(0, 18)}`, 66, panelY + 74);

      drawCoverImg(ctx, wImg, 66, panelY + 94, colW - 40, 290, 14);
      ctx.fillStyle = '#D6E8DC';
      ctx.font = 'italic 20px system-ui, sans-serif';
      wrapCanvasText(ctx, `"${winner.prompt || ''}"`, 66, panelY + 420, colW - 40, 28, 6);
    }

    if (wild) {
      const rx = 46 + colW + 24;
      ctx.fillStyle = '#123E2A';
      ctx.beginPath(); ctx.roundRect(rx, panelY, colW, 630, 20); ctx.fill();
      ctx.strokeStyle = 'rgba(224, 33, 63, 0.75)'; ctx.lineWidth = 2; ctx.stroke();

      ctx.fillStyle = '#FF6B7F';
      ctx.font = '800 22px system-ui, sans-serif';
      ctx.fillText(`${wild.label || '😂 WILDEST'} · ${wild.score}%`, rx + 20, panelY + 40);
      ctx.fillStyle = '#FFF7EC';
      ctx.font = '700 24px system-ui, sans-serif';
      ctx.fillText(`${wild.avatar || '✨'} ${String(wild.name || '').slice(0, 18)}`, rx + 20, panelY + 74);

      drawCoverImg(ctx, xImg, rx + 20, panelY + 94, colW - 40, 290, 14);
      ctx.fillStyle = '#D6E8DC';
      ctx.font = 'italic 20px system-ui, sans-serif';
      wrapCanvasText(ctx, `"${wild.prompt || ''}"`, rx + 20, panelY + 420, colW - 40, 28, 6);
    }

    // Footer viral watermark CTA
    ctx.fillStyle = '#C8102E';
    ctx.beginPath(); ctx.roundRect(46, H - 122, W - 92, 82, 18); ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '800 26px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('🎉 Play Free at promptclone.party — Zero App Download!', W / 2, H - 72);
    ctx.textAlign = 'left';

    const blob = await new Promise(res => c.toBlob(res, 'image/png'));
    if (!blob) return;
    const file = new File([blob], `promptclone-recap-${Date.now()}.png`, { type: 'image/png' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      try {
        await navigator.share({
          title: `PromptClone Recap — ${title}`,
          text: `We played PromptClone! ${winner ? `${winner.name} won with ${winner.score}% Match!` : ''} Play free at promptclone.party`,
          files: [file],
        });
        return;
      } catch (_) {}
    }
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `promptclone-recap.png`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  }

  async function submitWaitlistEmail(email, name = '') {
    const clean = String(email || '').trim();
    if (!clean || !clean.includes('@')) return { ok: false, msg: 'Please enter a valid email address.' };
    try {
      const saved = JSON.parse(localStorage.getItem('pc26_waitlist') || '[]');
      saved.push({ email: clean, name, ts: Date.now() });
      localStorage.setItem('pc26_waitlist', JSON.stringify(saved));
    } catch (_) {}
    // Relay to Host laptop over RoomSync so tomorrow's GitHub Pages Host captures every client party lead too!
    try {
      if (typeof RoomSync !== 'undefined' && RoomSync.getRoomCode && RoomSync.getRoomCode()) {
        RoomSync.send({ type: 'WAITLIST_LEAD', email: clean, name });
      }
    } catch (_) {}
    // Also send to Cloudflare Worker /api/waitlist (saves subscriber + emails host link via Resend)
    try {
      const res = await fetch('/api/waitlist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: clean, name, source: window.location.hostname, roomCode: RoomSync.getRoomCode() }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        trackEvent('generate_lead', { source: 'guest_host_link', emailed: !!data.emailed });
        return {
          ok: true,
          msg: data.emailed
            ? '✅ Host link sent to your inbox! We\'ll also let you know when new party themes drop.'
            : '✅ Saved! We\'ll email you when new party themes drop — bookmark promptclone.party to host anytime.',
        };
      }
      if (data.error) return { ok: false, msg: data.error };
    } catch (_) {}
    return { ok: true, msg: '✅ Saved! Bookmark promptclone.party to host your own party anytime!' };
  }

  function renderHub() {
    const theme = applyActiveTheme();
    const totalArtworks = GAME_DATA.promptClone.challenges.length;
    const root = getStage();
    const sorted = [...players].sort((a, b) => b.score - a.score);
    const remoteCount = players.filter(p => p.remote).length;
    const heroGame = GAMES_META[0];
    const bonusGames = GAMES_META.slice(1);
    root.innerHTML = `
      <div class="stack fade-in">
        <div class="card-warm stack hero-xmas" style="padding:22px;">
          <div class="row-between" style="flex-wrap:wrap;gap:14px;">
            <div class="stack-sm" style="max-width:580px;">
              <div class="row" style="flex-wrap:wrap;gap:6px;">
                <span class="tag tag-new">${esc(theme.badge)}</span>
                <span class="tag tag-gold">✨ ${totalArtworks} Studio Artworks + Custom Photo Mode</span>
              </div>
              <h1 style="margin:2px 0 0;"><span class="hero-accent">PromptClone</span> — ${esc(theme.heroTitle)}</h1>
              <p class="hub-sub" style="margin:0;">${esc(theme.heroSub)}</p>
            </div>
            <div class="stack-sm" style="min-width:260px;width:100%;max-width:340px;">
              <div class="hero-scene-wrap">
                <img class="hero-scene-img" src="${esc(theme.heroImg)}" alt="${esc(theme.heroAlt)}" loading="eager" />
                <div class="hero-scene-caption">
                  <span class="hero-scene-pill">${esc(theme.pillLeft)}</span>
                  <span class="hero-scene-pill red">🎁 1 Free Trial Round</span>
                </div>
              </div>
              <button class="btn btn-primary btn-lg" data-open="promptClone">🚀 Play PromptClone →</button>
              <div class="row" style="gap:6px;">
                <button class="btn btn-sm" style="flex:1;" id="hub-open-qr">📱 Show QR Code</button>
                <button class="btn btn-sm" style="flex:1;" id="hub-open-guide">📖 How to Play</button>
              </div>
            </div>
          </div>
          <div class="grid-3">
            <div class="card" style="padding:11px;">
              <strong class="small">👥 2 to 20+ Players</strong>
              <p class="xs muted" style="margin:3px 0 0;">Built for house parties, holiday celebrations, office mixers &amp; families. Zero app install or login for guests!</p>
            </div>
            <div class="card" style="padding:11px;">
              <strong class="small">📱 Step 1: Open on Any Device</strong>
              <p class="xs muted" style="margin:3px 0 0;">Your phone is all you need to host! A TV or laptop is <strong>optional</strong>—just a bonus for big-screen viewing.</p>
            </div>
            <div class="card" style="padding:11px;">
              <strong class="small">📲 Step 2: Guests Scan QR</strong>
              <p class="xs muted" style="margin:3px 0 0;">Guests point their phone camera at the QR code, enter their name, and play live in 4 seconds!</p>
            </div>
          </div>
        </div>

        <div class="card stack-sm">
          <div class="row-between">
            <h3>🎉 Players in Room (${players.length}${remoteCount ? ` · ${remoteCount} on 📱` : ''})</h3>
            <div class="row">
              ${sorted[0]?.score > 0 ? `<button class="btn btn-sm" id="hub-reset-scores" style="color:var(--cranberry);border-color:var(--cranberry);">🔒 Reset Scores</button>` : (players.length ? `<span class="xs muted">Guests appear here automatically as they scan the QR!</span>` : '')}
              ${players.length ? `<button class="btn btn-sm" id="hub-new-party" title="Remove all players and start a fresh party">🧹 New Party</button>` : ''}
            </div>
          </div>
          <div class="roster-bar">
            ${players.length ? '' : `<span class="xs muted">No players yet — tap <strong>📱 Show QR Code</strong> so guests can join from their phones.</span>`}
            ${players.map(p => `
              <span class="player-chip">
                <span>${p.avatar}</span>
                <span>${esc(p.name)}</span>
                <span class="xs muted">(${p.ageGroup === 'kid' ? 'Kid' : p.ageGroup === 'teen' ? 'Teen' : 'Adult'})</span>
                ${p.remote ? '<span title="Connected via phone">📱</span>' : ''}
                ${p.score > 0 ? `<span class="pts">${p.score}</span>` : ''}
                <button class="rm" data-rm="${p.id}" title="Remove">×</button>
              </span>
            `).join('')}
          </div>
          <form class="row" id="add-player-form" style="margin-top:4px;">
            <input class="input" id="new-p-name" placeholder="Add pass-and-play guest name..." style="flex:1;min-width:170px;" maxlength="18" />
            <select class="select" id="new-p-age" style="width:auto;min-width:110px;">
              <option value="kid">🌱 Kid (under 13)</option>
              <option value="teen">⚡ Teen (13–17)</option>
              <option value="adult" selected>⭐ Adult (18+)</option>
            </select>
            <button type="submit" class="btn btn-primary">+ Add</button>
          </form>
        </div>

        ${sorted[0]?.score > 0 ? `
          <div class="card-warm row-between">
            <div>
              <strong>👑 Current Party Leader: ${sorted[0].avatar} ${esc(sorted[0].name)}</strong>
              <span class="muted small"> with ${sorted[0].score} pts</span>
            </div>
            <div class="row">
              <button class="btn btn-sm" id="hub-reset-scores-2">🔒 Reset Scores</button>
              <button class="btn btn-sm" id="hub-view-lb">Full Standings</button>
            </div>
          </div>
        ` : ''}

        <section class="card stack-sm" aria-label="Studio artwork preview">
          <div class="row-between" style="flex-wrap:wrap;gap:6px;">
            <div>
              <h3 style="margin:0;">${esc(theme.showcaseTitle)}</h3>
              <p class="xs muted" style="margin:2px 0 0;">Every round shows one studio target picture — guests race to describe it in 60 seconds and see whose clone lands closest!</p>
            </div>
            <span class="tag tag-gold">${totalArtworks} Artworks + Upload Any Photo</span>
          </div>
          <div class="showcase-grid">
            ${theme.showcase.map(card => `
              <article class="showcase-card">
                <div class="showcase-img-wrap">
                  <img src="${esc(card.img)}" alt="${esc(card.alt)}" loading="lazy" />
                  <span class="showcase-badge">${esc(card.score)}</span>
                </div>
                <div class="showcase-body">
                  <strong class="small">${esc(card.title)}</strong>
                  <div class="showcase-prompt">${esc(card.prompt)}</div>
                </div>
              </article>
            `).join('')}
          </div>
        </section>

        <section class="card stack-sm hub-faq" aria-label="Frequently Asked Questions">
          <h3 style="margin:0;">❓ Quick Party FAQ</h3>
          <details>
            <summary>Do guests need to download an app or create an account?</summary>
            <p>No! Guests scan the QR code with their normal phone camera, type their name, and play right in Safari or Chrome in under 5 seconds.</p>
          </details>
          <details>
            <summary>Do I need a TV or laptop to host?</summary>
            <p>No—a single phone is all you need to host and play! Connecting a laptop or TV is completely optional if you want everyone to see the side-by-side reveal on a big screen.</p>
          </details>
          <details>
            <summary>How many people can play at a party?</summary>
            <p>PromptClone works great for 2 to 20+ players (and up to 40 guests with the Corporate Event Pass). It is kid-safe with automatic family-friendly filtering.</p>
          </details>
          <details>
            <summary>How much does it cost?</summary>
            <p>You get 1 free trial round to test everything first. One-time Party Passes start at $12.99 (no subscription)—only the host needs a pass, and all guests play free.</p>
          </details>
        </section>

        <footer class="row-between" style="padding:8px 4px 16px;flex-wrap:wrap;gap:8px;opacity:0.92;">
          <div class="stack-sm" style="gap:3px;">
            <span class="xs muted">${esc(theme.emoji)} PromptClone · ${esc(theme.footerTag)}</span>
            <span class="xs muted" style="display:flex;flex-wrap:wrap;gap:8px;">
              <a href="/guides" style="color:var(--sage);text-decoration:none;font-weight:700;">Party &amp; Team Guides</a> ·
              <a href="/reverse-prompt-game" style="color:var(--sage);text-decoration:none;font-weight:700;">Reverse Prompt Game</a> ·
              <a href="/super-bowl-party-game" style="color:var(--sage);text-decoration:none;font-weight:700;">Super Bowl Party</a> ·
              <a href="/valentines-day-party-game" style="color:var(--sage);text-decoration:none;font-weight:700;">Valentine’s Party</a> ·
              <a href="/prompt-engineering-game-for-teams" style="color:var(--sage);text-decoration:none;font-weight:700;">AI Team Workshops</a> ·
              <a href="/jackbox-alternative" style="color:var(--sage);text-decoration:none;font-weight:700;">Jackbox Alternative</a>
            </span>
          </div>
          <div class="row" style="gap:6px;flex-wrap:wrap;">
            <button type="button" class="btn btn-sm" id="hub-open-support">💬 Help &amp; Support</button>
            <button type="button" class="btn btn-sm" id="hub-open-terms">📜 Terms &amp; Privacy</button>
            ${String(LiveAI.getPassToken() || '').startsWith('vip_') ? `<button type="button" class="btn btn-sm" id="hub-open-support-admin" style="border-color:var(--gold);color:var(--ink);">👑 Support Queue</button>` : ''}
          </div>
        </footer>
      </div>`;

    document.getElementById('hub-open-qr').onclick = openQRModal;
    document.getElementById('hub-open-guide').onclick = openGuideModal;
    const supBtn = document.getElementById('hub-open-support');
    if (supBtn) supBtn.onclick = () => { SoundFX.pop(); openSupportModal(false); };
    const termsBtn = document.getElementById('hub-open-terms');
    if (termsBtn) termsBtn.onclick = () => { SoundFX.pop(); openSupportModal(true); };
    const supAdminBtn = document.getElementById('hub-open-support-admin');
    if (supAdminBtn) supAdminBtn.onclick = () => { SoundFX.pop(); openSupportAdminModal('escalated'); };
    const lb = document.getElementById('hub-view-lb');
    if (lb) lb.onclick = openLeaderboardModal;
    const doHubReset = () => {
      requireAdminPin('Reset ALL player scores to 0', () => {
        resetScores();
        renderHub();
      });
    };
    const r1 = document.getElementById('hub-reset-scores');
    if (r1) r1.onclick = doHubReset;
    const r2 = document.getElementById('hub-reset-scores-2');
    if (r2) r2.onclick = doHubReset;
    const np = document.getElementById('hub-new-party');
    if (np) np.onclick = () => {
      requireAdminPin('Remove ALL players and start a fresh party', () => {
        clearRoster();
        SoundFX.pop();
        renderHub();
      });
    };

    root.querySelectorAll('[data-rm]').forEach(btn => {
      btn.onclick = () => { removePlayer(btn.dataset.rm); renderHub(); };
    });
    document.getElementById('add-player-form').onsubmit = (e) => {
      e.preventDefault();
      const inp = document.getElementById('new-p-name');
      const age = document.getElementById('new-p-age').value;
      if (!inp.value.trim()) return;
      addPlayer({ name: inp.value.trim(), ageGroup: age });
      SoundFX.pop();
      inp.value = '';
      renderHub();
    };
    root.querySelectorAll('[data-open]').forEach(card => {
      card.onclick = () => { SoundFX.pop(); openGame(card.dataset.open); };
    });
  }

  // ---- Modals (How to Play Guide, QR Code Room, Leaderboard, AI Settings) ----
  function closeModal() {
    const m = document.getElementById('modal-root');
    if (m) m.innerHTML = '';
  }

  function openGuideModal() {
    const m = document.getElementById('modal-root');
    m.innerHTML = `
      <div class="modal-backdrop" id="modal-bg">
        <div class="modal stack" style="max-width:620px;">
          <div class="row-between">
            <h2>📖 How to Play &amp; Setup Guide</h2>
            <button class="btn btn-sm" id="modal-close">✕</button>
          </div>

          <div class="card-warm stack-sm">
            <h3>👥 How Many People Can Play?</h3>
            <ul class="small" style="margin:0;padding-left:18px;display:flex;flex-direction:column;gap:4px;">
              <li><strong>Any group from 2 to 40 players</strong> (ages 6 to 99!).</li>
              <li><strong>Sweet spot:</strong> 3–12 individual players (or up to 40 with the Office / Client Event Pack).</li>
              <li><strong>Big group or mixed ages?</strong> Pair up as teams (1 phone per pair!)—kids' wild imagination + adults' typing speed is hilarious!</li>
            </ul>
          </div>

          <div class="card stack-sm">
            <h3>⚙️ 3-Step Setup (Zero App Downloads)</h3>
            <ol class="small" style="margin:0;padding-left:18px;display:flex;flex-direction:column;gap:5px;">
              <li><strong>Host from any device—your phone works!</strong> Open promptclone.party on your phone, tablet, or laptop. A TV is <strong>optional</strong>: nice for big-screen viewing, never required. Want to play too? Just add your own name in the roster.</li>
              <li><strong>Guests scan the QR code:</strong> Players appear automatically when they join from their phones. Tap <strong>×</strong> to remove someone, or <strong>🧹 New Party</strong> to clear the roster.</li>
              <li><strong>Try 1 free round, then unlock a Party Pass:</strong> Only the host pays—guests always join free with zero signup.</li>
            </ol>
          </div>

          <div class="card stack-sm">
            <h3>📱 How Guests Join (Scanning the QR Code)</h3>
            <ol class="small" style="margin:0;padding-left:18px;display:flex;flex-direction:column;gap:5px;">
              <li>On the Host screen, tap <strong>📱 QR</strong> in the top bar.</li>
              <li>Each guest opens their phone's normal <strong>Camera app</strong> (iPhone or Android) and points it at the QR code.</li>
              <li>Tap the link banner that pops up (works over home Wi-Fi <em>or</em> cellular 5G—no same-Wi-Fi needed!).</li>
              <li>Type your <strong>Name</strong>, choose your age group, pick an avatar, and tap <strong>🚀 Join the Party!</strong></li>
              <li><strong>Keep your browser tab open:</strong> When a round starts, the target picture and prompt box appear right on every player's phone—and everyone sees the ranked AI results gallery together!</li>
            </ol>
            <p class="xs muted" style="margin:4px 0 0;">💡 <strong>Playing with 1 phone only?</strong> Skip the QR code—add names in the roster box and pass the phone around using built-in privacy screens.</p>
          </div>

          <div class="stack-sm">
            <h3>🎲 How PromptClone Works</h3>
            ${GAMES_META.filter(g => g.key === 'promptClone').map(g => `
              <div class="card" style="padding:12px;">
                <div style="font-weight:700;display:flex;align-items:center;justify-content:space-between;gap:8px;">
                  <span>${g.icon} ${g.title}</span>
                  <span class="xs muted">${g.players} · ${g.time}</span>
                </div>
                <div class="xs muted" style="margin:6px 0;">📱 ${g.devices}</div>
                <ol class="small" style="margin:4px 0 0;padding-left:18px;display:flex;flex-direction:column;gap:4px;">
                  ${g.rules.map(r => `<li>${esc(r)}</li>`).join('')}
                </ol>
              </div>
            `).join('')}
          </div>

          <div class="row-between">
            <button class="btn" id="guide-open-qr">📱 Open QR Barcode</button>
            <button class="btn btn-primary" id="guide-done">Got It — Let's Play!</button>
          </div>
        </div>
      </div>`;

    document.getElementById('modal-close').onclick = closeModal;
    document.getElementById('guide-done').onclick = closeModal;
    document.getElementById('modal-bg').onclick = (e) => { if (e.target.id === 'modal-bg') closeModal(); };
    document.getElementById('guide-open-qr').onclick = () => { closeModal(); openQRModal(); };
  }

  function openQRModal() {
    const m = document.getElementById('modal-root');
    const code = RoomSync.getRoomCode();
    const joinUrl = RoomSync.getJoinUrl(customShareBase);
    const mode = RoomSync.getMode();
    const remotePlayers = players.filter(p => p.remote);
    const modeLabel = mode === 'lan'
      ? '🟢 Local Wi-Fi Server Active (Fastest!)'
      : mode === 'cloud'
      ? '🟢 Live Cloud Room Active (Works on Wi-Fi & 5G!)'
      : '🟡 Preview / Local Mode (Open the live GitHub Pages link for phones to scan)';

    let qrSvg = '';
    try { qrSvg = QR.toSVG(joinUrl, { fg: '#0F2A1D', bg: '#FFFFFF', quiet: 3 }); }
    catch (_) { qrSvg = '<p class="small">URL too long for QR</p>'; }

    m.innerHTML = `
      <div class="modal-backdrop" id="modal-bg">
        <div class="modal stack">
          <div class="row-between">
            <h2>📱 Scan QR Barcode to Join!</h2>
            <button class="btn btn-sm" id="modal-close">✕</button>
          </div>
          <div class="center stack-sm">
            <div class="qr-box">${qrSvg}</div>
            <div class="mono" style="font-size:1.5rem;font-weight:900;letter-spacing:0.14em;color:var(--pumpkin);">ROOM: ${esc(code)}</div>
            <div class="xs muted">${modeLabel}</div>
            ${remotePlayers.length
              ? `<div class="xs" style="color:var(--sage);font-weight:700;">✅ Joined on phones (${remotePlayers.length}): ${remotePlayers.map(p => `${p.avatar} ${esc(p.name)}`).join(', ')}</div>`
              : `<div class="xs muted">Waiting for phones to scan in… (2–12+ players supported!)</div>`}
          </div>

          <div class="card-warm stack-sm">
            <strong class="small">How Guests Join in 10 Seconds:</strong>
            <ol class="xs" style="margin:0;padding-left:18px;display:flex;flex-direction:column;gap:3px;">
              <li>Open your phone's <strong>Camera app</strong> (iPhone or Android).</li>
              <li>Point at the QR barcode above &amp; tap the pop-up link (no app download!).</li>
              <li>Type your name, pick <strong>Kid / Teen / Adult</strong>, and tap <strong>Join</strong>.</li>
            </ol>
          </div>

          <div class="row">
            <button class="btn btn-primary" style="flex:1;" id="qr-copy">📋 Copy Join Link</button>
            <button class="btn" id="qr-new-room">🔄 New Code</button>
          </div>

          <details class="xs muted">
            <summary style="cursor:pointer;font-weight:600;">Advanced: Direct URL, Custom Host, or Test Phone View</summary>
            <div class="stack-sm" style="margin-top:8px;">
              <div class="xs mono muted" style="word-break:break-all;background:var(--surface-alt);padding:6px 10px;border-radius:8px;">${esc(joinUrl)}</div>
              <div class="row">
                <input class="input" id="qr-custom-base" placeholder="Custom hosted URL (optional)" value="${esc(customShareBase)}" style="font-size:0.85rem;padding:8px 10px;" />
                <button class="btn btn-sm" id="qr-apply-base">Update QR</button>
              </div>
              <button class="btn btn-sm" id="qr-test-phone">📱 Preview Guest Phone Controller</button>
            </div>
          </details>
        </div>
      </div>`;

    document.getElementById('modal-close').onclick = closeModal;
    document.getElementById('modal-bg').onclick = (e) => { if (e.target.id === 'modal-bg') closeModal(); };
    document.getElementById('qr-copy').onclick = () => {
      if (navigator.clipboard) navigator.clipboard.writeText(joinUrl).catch(() => {});
      document.getElementById('qr-copy').textContent = '✅ Link Copied!';
      SoundFX.pop();
    };
    document.getElementById('qr-new-room').onclick = () => {
      const next = RoomSync.genCode(4);
      try { localStorage.setItem(STORAGE_ROOM, next); } catch (_) {}
      RoomSync.connect(next);
      updateTopbar();
      openQRModal();
    };
    document.getElementById('qr-apply-base').onclick = () => {
      customShareBase = document.getElementById('qr-custom-base').value.trim();
      openQRModal();
    };
    document.getElementById('qr-test-phone').onclick = () => {
      closeModal();
      openSimulatedPhoneModal();
    };
  }

  // Inline test drawer so user can immediately experience the Phone Controller even on 1 device!
  function openSimulatedPhoneModal() {
    const m = document.getElementById('modal-root');
    const code = RoomSync.getRoomCode();
    const p = players[0];
    m.innerHTML = `
      <div class="modal-backdrop" id="modal-bg">
        <div class="modal stack">
          <div class="row-between">
            <h3>📱 Guest Phone Controller Preview</h3>
            <button class="btn btn-sm" id="modal-close">✕</button>
          </div>
          <p class="xs muted" style="margin:0;">When family members scan the QR code, their phone shows live game controls for Room <strong>${esc(code)}</strong>:</p>
          <div class="card-warm stack-sm">
            <label class="xs"><strong>Acting as Player:</strong></label>
            <select class="select" id="sim-player">
              ${players.map(pl => `<option value="${pl.id}">${pl.avatar} ${esc(pl.name)}</option>`).join('')}
            </select>
          </div>
          <div id="sim-controls" class="stack"></div>
        </div>
      </div>`;

    document.getElementById('modal-close').onclick = closeModal;
    document.getElementById('modal-bg').onclick = (e) => { if (e.target.id === 'modal-bg') closeModal(); };

    const renderSim = () => {
      const pid = document.getElementById('sim-player').value;
      const box = document.getElementById('sim-controls');
      if (!pid) {
        box.innerHTML = `<p class="small muted" style="margin:0;">No players yet — scan the QR with a phone or add a pass-and-play name in the roster first.</p>`;
        return;
      }
      const { game, phase } = lastHostBroadcast;
      if (game === 'promptClone' && phase === 'writing') {
        box.innerHTML = `
          <textarea class="textarea" id="sim-txt" placeholder="Type your Prompt Clone guess from this guest phone..."></textarea>
          <button class="btn btn-primary btn-lg" id="sim-send">🔒 Submit to Host!</button>`;
        document.getElementById('sim-send').onclick = () => {
          const val = document.getElementById('sim-txt').value.trim();
          if (!val) return;
          if (currentGame && currentGame.onPhoneAction) currentGame.onPhoneAction({ playerId: pid, action: 'SUBMIT_CLONE_PROMPT', value: val });
          closeModal();
        };
      } else if (game === 'spotTheBot' && phase === 'submit') {
        box.innerHTML = `
          <textarea class="textarea" id="sim-txt" placeholder="Type your secret dinner-table answer..."></textarea>
          <button class="btn btn-primary btn-lg" id="sim-send">🔒 Lock In Answer!</button>`;
        document.getElementById('sim-send').onclick = () => {
          const val = document.getElementById('sim-txt').value.trim();
          if (!val) return;
          if (currentGame && currentGame.onPhoneAction) currentGame.onPhoneAction({ playerId: pid, action: 'SUBMIT_BOT_ANSWER', value: val });
          closeModal();
        };
      } else if (game === 'spotTheBot' && phase === 'reveal') {
        box.innerHTML = `<button class="controller-buzzer" id="sim-buzz">🤖 THAT'S A BOT!</button>`;
        document.getElementById('sim-buzz').onclick = () => {
          if (currentGame && currentGame.onPhoneAction) currentGame.onPhoneAction({ playerId: pid, action: 'SLAM_BOT', value: true });
          closeModal();
        };
      } else if ((game === 'promptPanic' && phase === 'guess') || (game === 'feastShowdown' && phase === 'trivia')) {
        box.innerHTML = `<button class="controller-buzzer" id="sim-buzz">🚨 BUZZ IN!</button>`;
        document.getElementById('sim-buzz').onclick = () => {
          if (currentGame && currentGame.onPhoneAction) currentGame.onPhoneAction({ playerId: pid, action: 'BUZZ', value: true });
          closeModal();
        };
      } else {
        box.innerHTML = `<p class="small muted center">Start a round in any game (like Prompt Clone, Spot the Bot, or Feast Showdown) and open this preview to send live guest actions!</p>`;
      }
    };
    document.getElementById('sim-player').onchange = renderSim;
    renderSim();
  }

  function requireAdminPin(actionLabel, onSuccess, onCancel) {
    const m = document.getElementById('modal-root');
    const currentPin = getAdminPin();
    m.innerHTML = currentPin ? `
      <div class="modal-backdrop" id="modal-bg">
        <div class="modal stack" style="max-width:400px;">
          <div class="row-between">
            <h2>🔒 Host Passcode</h2>
            <button class="btn btn-sm" id="pin-close">✕</button>
          </div>
          <p class="small muted" style="margin:0;">Enter your Host PIN to confirm: <strong>${esc(actionLabel)}</strong></p>
          <form class="stack" id="pin-form">
            <input type="password" inputmode="numeric" autocomplete="off" class="input mono center" id="pin-input" placeholder="••••" style="font-size:1.6rem;letter-spacing:0.35em;" maxlength="12" required />
            <div id="pin-err" class="xs center" style="color:var(--cranberry);font-weight:700;min-height:18px;"></div>
            <div class="row">
              <button type="button" class="btn" style="flex:1;" id="pin-cancel">Cancel</button>
              <button type="submit" class="btn btn-danger" style="flex:1;">🔓 Unlock &amp; Confirm</button>
            </div>
          </form>
        </div>
      </div>` : `
      <div class="modal-backdrop" id="modal-bg">
        <div class="modal stack" style="max-width:420px;">
          <div class="row-between">
            <h2>⚠️ Confirm Host Action</h2>
            <button class="btn btn-sm" id="pin-close">✕</button>
          </div>
          <p class="small muted" style="margin:0;">Are you sure you want to: <strong>${esc(actionLabel)}</strong>?</p>
          <form class="stack" id="pin-form">
            <div class="stack-sm">
              <label class="xs muted" for="pin-input"><strong>Optional:</strong> Set your own Host PIN to lock future resets (you can also set or change it anytime in ⚙️ Settings):</label>
              <input type="password" inputmode="numeric" autocomplete="off" class="input mono center" id="pin-input" placeholder="Leave blank or enter new PIN" style="font-size:1.1rem;letter-spacing:0.15em;" maxlength="12" />
            </div>
            <div id="pin-err" class="xs center" style="color:var(--cranberry);font-weight:700;min-height:14px;"></div>
            <div class="row">
              <button type="button" class="btn" style="flex:1;" id="pin-cancel">Cancel</button>
              <button type="submit" class="btn btn-danger" style="flex:1;">✅ Confirm</button>
            </div>
          </form>
        </div>
      </div>`;

    const inp = document.getElementById('pin-input');
    const err = document.getElementById('pin-err');
    if (currentPin) setTimeout(() => { try { inp.focus(); } catch (_) {} }, 30);

    const cancel = () => {
      closeModal();
      if (onCancel) onCancel();
    };
    document.getElementById('pin-close').onclick = cancel;
    document.getElementById('pin-cancel').onclick = cancel;
    document.getElementById('modal-bg').onclick = (e) => { if (e.target.id === 'modal-bg') cancel(); };

    document.getElementById('pin-form').onsubmit = (e) => {
      e.preventDefault();
      const entered = inp.value.trim();
      if (!currentPin) {
        if (entered) setAdminPin(entered);
        SoundFX.ding();
        closeModal();
        onSuccess();
        return;
      }
      if (entered === currentPin) {
        SoundFX.ding();
        closeModal();
        onSuccess();
      } else {
        SoundFX.wrong();
        err.textContent = '❌ Wrong passcode — nice try! 🔒';
        inp.value = '';
        inp.focus();
      }
    };
  }

  function openLeaderboardModal(justReset) {
    const showResetNotice = justReset === true;
    const m = document.getElementById('modal-root');
    const sorted = [...players].sort((a, b) => b.score - a.score);
    const anyScore = sorted.some(p => p.score > 0);
    m.innerHTML = `
      <div class="modal-backdrop" id="modal-bg">
        <div class="modal stack">
          <div class="row-between">
            <h2>🏆 Family Leaderboard</h2>
            <button class="btn btn-sm" id="modal-close">✕</button>
          </div>
          ${showResetNotice ? `<div class="card-warm small center" style="color:var(--sage);font-weight:700;">✅ All scores reset to 0 — ready for a fresh game!</div>` : ''}
          <div class="stack-sm">
            ${sorted.map((p, i) => `
              <div class="card-warm row-between" style="padding:12px 14px;">
                <div class="row">
                  <strong class="mono" style="width:26px;">${i === 0 && p.score > 0 ? '👑' : `#${i + 1}`}</strong>
                  <span style="font-size:1.35rem;">${p.avatar}</span>
                  <div>
                    <strong>${esc(p.name)}</strong>
                    <div class="xs muted">${p.ageGroup === 'kid' ? 'Kid' : p.ageGroup === 'teen' ? 'Teen' : 'Adult'}</div>
                  </div>
                </div>
                <div class="row" style="gap:8px;">
                  <strong class="mono" style="font-size:1.2rem;color:var(--pumpkin);">${p.score} pts</strong>
                  ${p.score > 0 ? `<button class="btn btn-sm" data-zero="${p.id}" title="Zero out ${esc(p.name)}'s score (PIN required)">🔒 0</button>` : ''}
                </div>
              </div>
            `).join('')}
          </div>
          <div class="row-between">
            <button class="btn btn-danger" id="lb-reset" ${!anyScore ? 'disabled' : ''}>🔒 Reset All Scores to 0</button>
            <button class="btn btn-primary" id="lb-done">Done</button>
          </div>
        </div>
      </div>`;

    document.getElementById('modal-close').onclick = closeModal;
    document.getElementById('lb-done').onclick = closeModal;
    document.getElementById('modal-bg').onclick = (e) => { if (e.target.id === 'modal-bg') closeModal(); };
    m.querySelectorAll('[data-zero]').forEach(btn => {
      btn.onclick = () => {
        const target = players.find(x => x.id === btn.dataset.zero);
        requireAdminPin(`Reset ${target ? target.name + "'s" : 'this'} score to 0`, () => {
          resetPlayerScore(btn.dataset.zero);
          openLeaderboardModal(false);
          if (!currentGameKey) renderHub();
        }, () => openLeaderboardModal(false));
      };
    });
    document.getElementById('lb-reset').onclick = () => {
      requireAdminPin('Reset ALL player scores to 0', () => {
        resetScores();
        openLeaderboardModal(true);
        if (!currentGameKey) renderHub();
      }, () => openLeaderboardModal(false));
    };
  }

  async function openPassModal(justActivated = null, opts = {}) {
    if (!justActivated) trackEvent('paywall_shown', { reason: opts?.reason || 'manual' });
    const m = document.getElementById('modal-root');
    const wInfo = RoomSync.getWorkerInfo ? RoomSync.getWorkerInfo() : null;
    const status = (await LiveAI.getPassStatus()) || {
      active: false,
      tier: 'free',
      creditsRemaining: wInfo?.freeLimit ?? 4,
      creditsTotal: wInfo?.freeLimit ?? 4,
      freeRemaining: wInfo?.freeLimit ?? 4,
      freeLimit: wInfo?.freeLimit ?? 4,
      trialUsed: false,
      stripeEnabled: !!wInfo?.stripeEnabled,
      managedAI: !!wInfo?.managedAI,
    };
    const stripeOn = !!status.stripeEnabled;
    const globalFull = !status.active && status.tier !== 'vip' && !!status.globalExhausted && !opts?.trialEnded;
    const trialEnded = !status.active && status.tier !== 'vip' && !globalFull && (!!opts?.trialEnded || !!status.trialUsed || status.freeRemaining === 0);
    const statusLine = status.tier === 'vip'
      ? `👑 <strong>VIP Host Pass Active</strong> · Unlimited Live AI Images &amp; 5-Axis Vision Judging!<br><span class="xs muted">⏳ No expiry — stays unlocked on this device &amp; browser until you tap “Remove VIP” below or change the VIP code in Cloudflare.</span>
         <div class="row" style="margin-top:6px;gap:6px;flex-wrap:wrap;">
           <button type="button" class="btn btn-sm" id="vip-support-admin" style="border-color:var(--gold);">👑 Support Queue</button>
           <button type="button" class="btn btn-sm" id="vip-remove">🚪 Remove VIP from this device</button>
         </div>`
      : status.active
        ? `🎟️ <strong>${status.tier === 'team' ? 'Office Event Pack' : status.tier === 'season' ? 'Season Party Pass' : 'Party Night Pass'} Active</strong> · <strong>${status.creditsRemaining}</strong> AI credits remaining!${status.expiresAt ? `<br><span class="xs muted">⏳ Valid until ${new Date(status.expiresAt).toLocaleString([], { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}</span>` : ''}
         <div style="margin-top:6px;"><button type="button" class="btn btn-sm" id="pass-copy-link">🔗 Copy my pass link (use on another device)</button></div>`
        : globalFull
          ? `🔥 <strong>Today's free trial spots are full!</strong> High party demand right now — pick a one-time Party Pass below for instant access (zero subscription, and all guests join free!).`
          : trialEnded
            ? `🎉 <strong>Free Trial Round Complete!</strong> Pick a one-time Party Pass below to continue playing — instant unlock, zero subscription, and all guests join free!`
            : `✨ <strong>1 Free Trial Round Included</strong> (up to ${status.freeLimit ?? 4} live AI images). Unlock a one-time Party Pass anytime for the whole party — play instantly in your browser!`;

    // Prices come from the worker (/api/info → tiers) so Stripe + UI never drift; local copy is a fallback.
    const fallbackTiers = [
      {
        key: 'night',
        badge: '🎉 TONIGHT',
        title: 'Party Night Pass',
        price: '$12.99',
        sub: 'One-time · 48 hours',
        perks: ['80 live AI images (~8 rounds for 10 guests)', '5-axis AI Vision judging + recap cards', 'Up to 20 guests on phones via QR'],
        featured: false,
      },
      {
        key: 'season',
        badge: '⭐ BEST VALUE',
        title: 'Season Party Pass',
        price: '$29.99',
        sub: 'One-time · 90 days',
        perks: ['250 live AI images for every gathering', 'All 12 seasonal themes &amp; parties covered', 'All 56 artworks + Custom Photo Mode'],
        featured: true,
      },
      {
        key: 'team',
        badge: '🏢 TEAMS &amp; CLIENTS',
        title: 'Office / Client Event Pack',
        price: '$149',
        sub: 'One-time · 14 days · receipt for expensing',
        perks: ['800 live AI images, up to 40 guests', 'Built for office parties &amp; client mixers', '1-tap Shareable Round Recap Cards'],
        featured: false,
      },
    ];
    const tiers = (Array.isArray(wInfo?.tiers) && wInfo.tiers.length ? wInfo.tiers : fallbackTiers)
      .map(t => ({ ...t, perks: Array.isArray(t.perks) ? t.perks : [] }));

    m.innerHTML = `
      <div class="modal-backdrop" id="modal-bg">
        <div class="modal stack" style="max-width:680px;">
          <div class="row-between">
            <h2 style="margin:0;">🎟️ PromptClone Party Passes</h2>
            <button class="btn btn-sm" id="modal-close">✕</button>
          </div>
          ${justActivated ? `
            <div class="card-warm" style="border:2px solid var(--sage);background:var(--sage-soft);color:var(--sage);font-weight:700;">
              ${status.tier === 'vip' ? '👑 VIP Host Pass unlocked on this device — enjoy the party!' : '🎉 Payment confirmed! Your Party Pass is active and ready to play!'}
            </div>
          ` : ''}
          <div class="card-warm small">${statusLine}</div>

          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(185px,1fr));gap:10px;">
            ${tiers.map(t => `
              <div class="card stack-sm" style="${t.featured ? 'border:2px solid var(--pumpkin);box-shadow:0 8px 24px rgba(200,85,37,0.14);' : ''}">
                <span class="tag ${t.featured ? 'tag-new' : 'tag-gold'}" style="align-self:flex-start;">${t.badge}</span>
                <strong style="font-size:1.02rem;">${t.title}</strong>
                <div style="font-size:1.65rem;font-weight:900;color:var(--ink);line-height:1.1;">${t.price}</div>
                <div class="xs muted">${t.sub}</div>
                <ul class="xs" style="margin:4px 0;padding-left:16px;line-height:1.45;">
                  ${t.perks.map(p => `<li>${p}</li>`).join('')}
                </ul>
                <button class="btn ${t.featured ? 'btn-primary' : ''} btn-sm" data-buy-tier="${t.key}" style="margin-top:auto;width:100%;" ${stripeOn ? '' : 'disabled'}>
                  ${stripeOn ? `💳 Unlock ${t.price}` : '🔒 Checkout Opening Soon'}
                </button>
              </div>
            `).join('')}
          </div>
          <div id="pass-err" class="xs" style="color:var(--cranberry);font-weight:700;min-height:14px;"></div>

          <details style="background:var(--surface-alt);border:1px solid var(--border);border-radius:10px;padding:10px 12px;">
            <summary class="xs" style="cursor:pointer;font-weight:700;">👑 Have a Host VIP / Promo Code?</summary>
            <form class="row" id="vip-form" style="margin-top:8px;gap:6px;">
              <input type="password" class="input" id="vip-code-in" placeholder="Enter Host VIP code..." style="flex:1;padding:7px 10px;font-size:0.86rem;" required />
              <button type="submit" class="btn btn-primary btn-sm">Unlock VIP</button>
            </form>
            <div id="vip-msg" class="xs muted" style="margin-top:6px;"></div>
          </details>
          <p class="xs muted center" style="margin:0;">
            Instant activation via Apple Pay, Google Pay, or Card · Powered by Stripe · 100% browser-based<br>
            <button type="button" id="pass-open-support" style="background:none;border:none;color:var(--sage);font-weight:700;cursor:pointer;text-decoration:underline;padding:4px 0;font-size:inherit;">💬 Have a question or need help? Contact Support →</button>
          </p>
        </div>
      </div>`;

    document.getElementById('modal-close').onclick = closeModal;
    const passSupport = document.getElementById('pass-open-support');
    if (passSupport) passSupport.onclick = () => { SoundFX.pop(); openSupportModal(false); };
    const passCopy = document.getElementById('pass-copy-link');
    if (passCopy) passCopy.onclick = async () => {
      const link = `${window.location.origin}/?pass=${encodeURIComponent(LiveAI.getPassToken())}`;
      try { await navigator.clipboard.writeText(link); passCopy.textContent = '✅ Copied! Keep it private — it unlocks your pass'; }
      catch (_) { prompt('Copy your private pass link:', link); }
    };
    const vipSupAdmin = document.getElementById('vip-support-admin');
    if (vipSupAdmin) vipSupAdmin.onclick = () => { SoundFX.pop(); openSupportAdminModal('escalated'); };
    const vipRemove = document.getElementById('vip-remove');
    if (vipRemove) vipRemove.onclick = async () => {
      if (!confirm('Remove the VIP Host Pass from this device? You can re-enter the code anytime.')) return;
      LiveAI.setPassToken('');
      SoundFX.pop();
      await refreshPassPill();
      if (!currentGameKey) renderHub();
      openPassModal();
    };
    document.getElementById('modal-bg').onclick = (e) => { if (e.target.id === 'modal-bg') closeModal(); };
    m.querySelectorAll('[data-buy-tier]').forEach(btn => {
      btn.onclick = async () => {
        SoundFX.pop();
        const tierKey = btn.dataset.buyTier;
        const tierObj = tiers.find(t => t.key === tierKey);
        const val = tierObj ? Number(String(tierObj.price || '').replace(/[^0-9.]/g, '')) || 0 : 0;
        trackEvent('begin_checkout', { currency: 'USD', value: val, tier: tierKey });
        const orig = btn.textContent;
        btn.disabled = true;
        btn.textContent = '⏳ Opening Checkout…';
        const res = await LiveAI.startCheckout(tierKey);
        if (!res.ok) {
          btn.disabled = false;
          btn.textContent = orig;
          const err = document.getElementById('pass-err');
          if (err) err.textContent = `⚠️ ${res.error}`;
        }
      };
    });
    const vipForm = document.getElementById('vip-form');
    if (vipForm) {
      vipForm.onsubmit = async (e) => {
        e.preventDefault();
        const codeIn = document.getElementById('vip-code-in');
        const msgEl = document.getElementById('vip-msg');
        const res = await LiveAI.redeemVipCode(codeIn?.value || '');
        if (res.ok) {
          SoundFX.fanfare();
          refreshPassPill();
          if (!currentGameKey) renderHub();
          openPassModal(res.pass);
        } else {
          SoundFX.wrong();
          if (msgEl) { msgEl.style.color = 'var(--cranberry)'; msgEl.textContent = `❌ ${res.error}`; }
        }
      };
    }
  }

  async function refreshPassPill() {
    const pill = document.getElementById('btn-pass');
    if (!pill) return;
    const st = await LiveAI.getPassStatus();
    if (!st) return;
    if (st.tier === 'vip') pill.textContent = '👑 VIP Pass';
    else if (st.active) pill.textContent = `🎟️ ${st.creditsRemaining} Credits`;
    else if (st.globalExhausted) pill.textContent = '🔥 Get Party Pass';
    else if (st.trialUsed || st.freeRemaining === 0) pill.textContent = '🔒 Unlock Pass';
    else pill.textContent = '🎟️ 1 Free Trial';
  }

  function openSupportModal(expandPolicies = false) {
    const m = document.getElementById('modal-root');
    let ticketId = '';
    const thread = [];
    let escalated = false;
    let escalatedSaved = false;
    let savedContact = '';

    const starters = [
      'How do guests join without downloading an app?',
      'How do I move my Party Pass to another device?',
      'I have a question about my payment or receipt',
      'Planning an office party for 40+ guests',
    ];

    function renderSupport() {
      m.innerHTML = `
        <div class="modal-backdrop" id="modal-bg">
          <div class="modal stack" style="max-width:580px;">
            <div class="row-between" style="flex-wrap:nowrap;align-items:flex-start;">
              <div>
                <h2 style="margin:0;">💬 PromptClone Support</h2>
                <div class="xs muted">We're here to help 24/7 — ask a question anytime and our team will take care of you.</div>
              </div>
              <button class="btn btn-sm" id="modal-close" style="flex:0 0 auto;">✕</button>
            </div>

            ${!thread.length ? `
              <div class="stack-sm">
                <div class="xs muted" style="font-weight:700;">Popular questions:</div>
                <div class="row" style="flex-wrap:wrap;gap:6px;">
                  ${starters.map((q, i) => `<button type="button" class="btn btn-sm" data-starter="${i}" style="font-size:0.78rem;">${esc(q)}</button>`).join('')}
                </div>
              </div>
            ` : `
              <div id="sup-thread" class="stack-sm" style="max-height:260px;overflow-y:auto;padding:4px 2px;">
                ${thread.map(msg => `
                  <div style="padding:10px 12px;border-radius:12px;font-size:0.88rem;line-height:1.45;${msg.role === 'user'
                    ? 'background:var(--pine-800);color:#fff;align-self:flex-end;max-width:88%;'
                    : 'background:var(--surface-alt);border:1px solid var(--border);color:var(--ink);align-self:flex-start;max-width:94%;'}">
                    <div class="xs" style="opacity:0.7;margin-bottom:2px;font-weight:700;">${msg.role === 'user' ? 'You' : '✨ PromptClone Support'}</div>
                    <div>${esc(msg.text).replace(/\n/g, '<br>')}</div>
                  </div>
                `).join('')}
              </div>
            `}

            <form class="row" id="sup-ask-form" style="gap:6px;">
              <input class="input" id="sup-input" placeholder="Ask a question or tell us how we can help..." style="flex:1;padding:9px 12px;font-size:0.9rem;" maxlength="900" required />
              <button type="submit" class="btn btn-primary btn-sm" id="sup-send">Send</button>
            </form>
            <div id="sup-status" class="xs muted" style="min-height:16px;">
              ${ticketId ? (escalated
                ? `📩 <strong>Ticket ${esc(ticketId)}</strong> has been sent to our team for follow-up.`
                : `✅ Ticket <strong>${esc(ticketId)}</strong> · <button type="button" id="sup-want-human" style="background:none;border:none;color:var(--pumpkin);font-weight:700;cursor:pointer;text-decoration:underline;padding:0;font-size:inherit;">Need more help from our team?</button>`)
                : ''}
            </div>

            ${escalated ? `
              <div class="card-warm stack-sm" id="sup-esc-box" style="border:2px solid var(--gold);">
                ${escalatedSaved
                  ? `<div class="small" style="color:var(--sage);font-weight:800;line-height:1.45;">✅ Request Sent! Ticket <strong>${esc(ticketId)}</strong> is now in our team's queue.<br><span class="xs muted" style="font-weight:500;">We'll reach out to <strong>${esc(savedContact)}</strong> shortly.</span></div>`
                  : `<div class="small" style="color:var(--ink);"><strong>Ticket ${esc(ticketId || 'New Request')} — Request Team Follow-Up</strong><br><span class="xs muted">Enter your email or phone below, then tap the red button to submit.</span></div>
                     <form class="stack-sm" id="sup-esc-form" novalidate>
                       <input class="input" id="sup-contact" placeholder="Your email or phone number (required)..." value="${esc(savedContact)}" style="padding:9px 11px;font-size:0.88rem;" />
                       <input class="input" id="sup-note" placeholder="Optional extra details (e.g., checkout email or room code)..." style="padding:9px 11px;font-size:0.88rem;" />
                       <div id="sup-esc-err" class="xs" style="color:var(--cranberry);font-weight:700;min-height:0;"></div>
                       <button type="submit" class="btn btn-primary" style="width:100%;">📩 Submit Follow-Up Request →</button>
                     </form>`}
              </div>
            ` : ''}

            <details ${expandPolicies ? 'open' : ''} style="background:var(--surface-alt);border:1px solid var(--border);border-radius:10px;padding:10px 12px;">
              <summary class="xs" style="cursor:pointer;font-weight:800;">📜 Terms of Service, Privacy &amp; Purchase Policy</summary>
              <div class="xs muted stack-sm" style="margin-top:8px;line-height:1.5;">
                <div><strong>Purchase Policy (All Sales Final):</strong> Every host gets a free trial round to try PromptClone before buying. Because Party Passes unlock instant digital access right away, all Party Pass purchases are one-time (no subscriptions) and <strong>non-refundable</strong>.</div>
                <div><strong>Privacy:</strong> Guests never create accounts. Game prompts are used solely to generate and score live round artwork; payments are processed securely by Stripe (PromptClone never sees or stores card numbers). Support messages are saved in our help desk so our team can assist you.</div>
                <div><strong>Acceptable Use:</strong> PromptClone is designed for all-ages family, friend, and workplace parties. Built-in moderation blocks NSFW/abusive prompts.</div>
              </div>
            </details>
          </div>
        </div>`;

      document.getElementById('modal-close').onclick = closeModal;
      document.getElementById('modal-bg').onclick = (e) => { if (e.target.id === 'modal-bg') closeModal(); };

      const thEl = document.getElementById('sup-thread');
      if (thEl) thEl.scrollTop = thEl.scrollHeight;
      const escBox = document.getElementById('sup-esc-box');
      if (escBox && escalated) {
        try { escBox.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); } catch (_) {}
      }

      const sendQuestion = async (text) => {
        const clean = String(text || '').trim();
        if (!clean) return;
        thread.push({ role: 'user', text: clean });
        renderSupport();
        const sendBtn = document.getElementById('sup-send');
        const stEl = document.getElementById('sup-status');
        if (sendBtn) { sendBtn.disabled = true; sendBtn.textContent = '⏳'; }
        if (stEl) stEl.textContent = '⏳ Looking into your question…';
        try {
          const res = await fetch('/api/support/ask', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              ticketId: ticketId || undefined,
              message: clean,
              passToken: LiveAI.getPassToken(),
              roomCode: RoomSync.getRoomCode ? RoomSync.getRoomCode() : '',
            }),
          });
          const j = await res.json().catch(() => ({}));
          if (res.ok && j.ok) {
            ticketId = j.ticketId || ticketId;
            thread.push({ role: 'ai', text: j.answer });
            if (j.needsEscalation) escalated = true;
          } else {
            thread.push({ role: 'ai', text: j.error || 'Support chat is available live on promptclone.party.' });
          }
        } catch (_) {
          thread.push({ role: 'ai', text: 'Could not reach support right now — please check your connection and try again.' });
        }
        renderSupport();
      };

      m.querySelectorAll('[data-starter]').forEach(btn => {
        btn.onclick = () => { SoundFX.pop(); sendQuestion(starters[Number(btn.dataset.starter)]); };
      });

      const askForm = document.getElementById('sup-ask-form');
      if (askForm) {
        askForm.onsubmit = (e) => {
          e.preventDefault();
          const inp = document.getElementById('sup-input');
          sendQuestion(inp?.value || '');
        };
      }

      const wantHuman = document.getElementById('sup-want-human');
      if (wantHuman) {
        wantHuman.onclick = () => {
          escalated = true;
          renderSupport();
          const cIn = document.getElementById('sup-contact');
          if (cIn) setTimeout(() => cIn.focus(), 60);
        };
      }

      const escForm = document.getElementById('sup-esc-form');
      if (escForm) {
        escForm.onsubmit = async (e) => {
          e.preventDefault();
          const contact = document.getElementById('sup-contact')?.value.trim() || '';
          const note = document.getElementById('sup-note')?.value.trim() || '';
          const errEl = document.getElementById('sup-esc-err');
          if (!contact) {
            if (errEl) errEl.textContent = '⚠️ Please enter your email or phone number so we can get back to you.';
            document.getElementById('sup-contact')?.focus();
            SoundFX.wrong();
            return;
          }
          if (errEl) errEl.textContent = '';
          const btn = escForm.querySelector('button[type="submit"]');
          if (btn) { btn.disabled = true; btn.textContent = '⏳ Sending to Our Team…'; }
            let res, j = {};
          try {
            res = await fetch('/api/support/escalate', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                ticketId: ticketId || undefined,
                contact,
                note,
                roomCode: RoomSync.getRoomCode ? RoomSync.getRoomCode() : '',
              }),
            });
            j = await res.json().catch(() => ({}));
          } catch (_) {
            if (btn) { btn.disabled = false; btn.textContent = '📩 Submit Follow-Up Request →'; }
            if (errEl) errEl.textContent = '❌ Network error — please check your connection and tap Submit again.';
            return;
          }
          if (res.ok && j.ok) {
            ticketId = j.ticketId || ticketId;
            savedContact = contact;
            escalatedSaved = true;
            trackEvent('support_escalated', { ticket_id: ticketId });
            try { SoundFX.ding(); } catch (_) {}
            renderSupport();
          } else {
            if (btn) { btn.disabled = false; btn.textContent = '📩 Submit Follow-Up Request →'; }
            if (errEl) errEl.textContent = `❌ ${j.error || 'Could not send request. Please try again.'}`;
          }
        };
      }
    }

    renderSupport();
  }

  async function openSupportAdminModal(filter = 'escalated') {
    const m = document.getElementById('modal-root');
    const tok = LiveAI.getPassToken();
    m.innerHTML = `
      <div class="modal-backdrop" id="modal-bg">
        <div class="modal stack" style="max-width:680px;">
          <div class="row-between">
            <h2 style="margin:0;">👑 Support Queue</h2>
            <button class="btn btn-sm" id="modal-close">✕</button>
          </div>
          <div class="muted small">⏳ Loading support database…</div>
        </div>
      </div>`;
    document.getElementById('modal-close').onclick = closeModal;
    document.getElementById('modal-bg').onclick = (e) => { if (e.target.id === 'modal-bg') closeModal(); };

    let data = null;
    try {
      const res = await fetch(`/api/support/tickets?status=${encodeURIComponent(filter)}`, {
        headers: { 'X-Pass-Token': tok },
        cache: 'no-store',
      });
      if (res.ok) data = await res.json();
      else data = { error: res.status === 401 ? 'VIP Host Pass required to view the support queue.' : `HTTP ${res.status}` };
    } catch (_) {
      data = { error: 'Support database unavailable on local static preview.' };
    }

    const c = data?.counts || { escalated: 0, resolved_by_ai: 0, closed: 0, total: 0 };
    const tickets = data?.tickets || [];
    const aiRate = c.total ? Math.round((c.resolved_by_ai / c.total) * 100) : 0;

    m.innerHTML = `
      <div class="modal-backdrop" id="modal-bg">
        <div class="modal stack" style="max-width:680px;">
          <div class="row-between" style="flex-wrap:nowrap;align-items:flex-start;">
            <div>
              <h2 style="margin:0;">👑 Support Queue</h2>
              <div class="xs muted">AI auto-resolved <strong>${c.resolved_by_ai}/${c.total}</strong> (${aiRate}%) · <strong>${c.escalated}</strong> waiting on you</div>
            </div>
            <button class="btn btn-sm" id="modal-close" style="flex:0 0 auto;">✕</button>
          </div>

          <div class="row" style="gap:6px;flex-wrap:wrap;">
            ${[
              ['escalated', `🚨 Escalated (${c.escalated})`],
              ['resolved_by_ai', `🤖 AI Resolved (${c.resolved_by_ai})`],
              ['closed', `✅ Closed (${c.closed})`],
              ['all', `📋 All (${c.total})`],
            ].map(([k, label]) => `
              <button type="button" class="btn btn-sm ${filter === k ? 'btn-primary' : ''}" data-sfilter="${k}">${label}</button>
            `).join('')}
          </div>

          ${data?.error ? `<div class="card-warm small" style="color:var(--cranberry);">⚠️ ${esc(data.error)}</div>` : ''}

          ${!data?.error && !tickets.length ? `
            <div class="card center muted small" style="padding:24px;">
              ${filter === 'escalated' ? '🎉 Inbox zero! No escalated tickets need your attention.' : 'No tickets in this view yet.'}
            </div>
          ` : `
            <div class="stack-sm">
              ${tickets.map(t => `
                <div class="card stack-sm" style="padding:12px;border-left:4px solid ${t.status === 'escalated' ? 'var(--cranberry)' : t.status === 'closed' ? 'var(--sage)' : 'var(--gold)'};">
                  <div class="row-between" style="flex-wrap:wrap;gap:6px;">
                    <div class="row" style="gap:6px;flex-wrap:wrap;">
                      <strong>${esc(t.id)}</strong>
                      <span class="tag ${t.priority === 'high' ? 'tag-new' : 'tag-gold'}">${esc(t.category)} · ${esc(t.priority)}</span>
                      <span class="xs muted">${new Date(t.updatedAt || t.createdAt).toLocaleString([], { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}</span>
                    </div>
                    ${t.status === 'escalated'
                      ? `<button type="button" class="btn btn-primary btn-sm" data-tclose="${esc(t.id)}">✅ Mark Resolved</button>`
                      : t.status === 'closed'
                        ? `<button type="button" class="btn btn-sm" data-treopen="${esc(t.id)}">↩️ Reopen</button>`
                        : `<span class="xs" style="color:var(--sage);font-weight:700;">🤖 Handled by AI</span>`}
                  </div>
                  <div class="small"><strong>${esc(t.aiSummary || '')}</strong></div>
                  ${t.escalationReason ? `<div class="xs" style="color:var(--cranberry);">🚨 ${esc(t.escalationReason)}</div>` : ''}
                  <div class="xs muted">
                    Contact: <strong>${esc(t.contact || 'none provided')}</strong> · Pass: ${esc(t.context?.tier || 'free')} (${t.context?.creditsRemaining ?? '?'} cr)
                  </div>
                  <details style="margin-top:2px;">
                    <summary class="xs" style="cursor:pointer;font-weight:700;">View full transcript (${(t.messages || []).length} messages)</summary>
                    <div class="stack-sm" style="margin-top:6px;padding:8px;background:var(--surface-alt);border-radius:8px;">
                      ${(t.messages || []).map(msg => `
                        <div class="xs"><strong>${msg.role === 'ai' ? '🤖 AI' : '👤 User'}:</strong> ${esc(msg.text)}</div>
                      `).join('')}
                    </div>
                  </details>
                </div>
              `).join('')}
            </div>
          `}

          <details style="background:var(--surface-alt);border:1px solid var(--border);border-radius:10px;padding:10px 12px;">
            <summary class="xs" style="cursor:pointer;font-weight:800;">🚫 Revoke a Refunded Pass (by Email, Session ID, or Token)</summary>
            <form class="row" id="sup-revoke-form" style="margin-top:8px;gap:6px;">
              <input class="input" id="sup-revoke-in" placeholder="buyer@email.com or cs_... or pass_..." required style="flex:1;padding:7px 10px;font-size:0.85rem;" />
              <button type="submit" class="btn btn-sm" style="color:var(--cranberry);border-color:var(--cranberry);">Revoke Pass</button>
            </form>
            <div id="sup-revoke-msg" class="xs muted" style="margin-top:6px;"></div>
          </details>

          <details style="background:var(--surface-alt);border:1px solid var(--border);border-radius:10px;padding:10px 12px;">
            <summary class="xs" style="cursor:pointer;font-weight:800;">📧 Theme &amp; Host Email Subscribers (Export List)</summary>
            <div class="row" style="margin-top:8px;gap:8px;flex-wrap:wrap;align-items:center;">
              <button type="button" class="btn btn-sm btn-primary" id="sup-export-csv">⬇️ Download Subscribers CSV</button>
              <span id="sup-export-msg" class="xs muted">All emails collected for future theme drops.</span>
            </div>
          </details>
        </div>
      </div>`;

    document.getElementById('modal-close').onclick = closeModal;
    document.getElementById('modal-bg').onclick = (e) => { if (e.target.id === 'modal-bg') closeModal(); };
    const csvBtn = document.getElementById('sup-export-csv');
    if (csvBtn) {
      csvBtn.onclick = async () => {
        const msg = document.getElementById('sup-export-msg');
        if (msg) msg.textContent = '⏳ Loading subscribers…';
        try {
          const r = await fetch('/api/waitlist/export?format=csv', { headers: { 'X-Pass-Token': tok } });
          if (!r.ok) throw new Error('Could not export');
          const csv = await r.text();
          const rows = Math.max(0, csv.trim().split('\n').length - 1);
          const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
          const u = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = u;
          a.download = `promptclone-subscribers-${new Date().toISOString().slice(0, 10)}.csv`;
          document.body.appendChild(a);
          a.click();
          a.remove();
          setTimeout(() => URL.revokeObjectURL(u), 3000);
          if (msg) msg.textContent = `✅ Downloaded ${rows} unique subscriber(s).`;
        } catch (err) {
          if (msg) msg.textContent = `❌ ${err.message || 'Export failed'}`;
        }
      };
    }
    const revForm = document.getElementById('sup-revoke-form');
    if (revForm) {
      revForm.onsubmit = async (e) => {
        e.preventDefault();
        const q = document.getElementById('sup-revoke-in')?.value.trim();
        const msg = document.getElementById('sup-revoke-msg');
        if (!q) return;
        const res = await fetch('/api/support/revoke-pass', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'X-Pass-Token': tok },
          body: JSON.stringify({ query: q }),
        });
        const j = await res.json().catch(() => ({}));
        if (msg) {
          msg.style.color = res.ok && j.revoked > 0 ? 'var(--sage)' : 'var(--cranberry)';
          msg.textContent = res.ok
            ? (j.revoked > 0 ? `✅ Revoked ${j.revoked} pass(es) matching "${q}".` : `No active pass found for "${q}".`)
            : `❌ ${j.error || 'Failed'}`;
        }
      };
    }
    m.querySelectorAll('[data-sfilter]').forEach(btn => {
      btn.onclick = () => openSupportAdminModal(btn.dataset.sfilter);
    });
    const updateTicket = async (id, status) => {
      await fetch('/api/support/tickets/update', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Pass-Token': tok },
        body: JSON.stringify({ ticketId: id, status }),
      });
      SoundFX.pop();
      openSupportAdminModal(filter);
    };
    m.querySelectorAll('[data-tclose]').forEach(btn => { btn.onclick = () => updateTicket(btn.dataset.tclose, 'closed'); });
    m.querySelectorAll('[data-treopen]').forEach(btn => { btn.onclick = () => updateTicket(btn.dataset.treopen, 'escalated'); });
  }

  function openSettingsModal() {
    const m = document.getElementById('modal-root');
    const cfg = LiveAI.loadSettings();
    const hasPin = !!getAdminPin();
    const pinBlockHtml = `
      <div class="card stack-sm">
        <div class="row-between">
          <strong class="small">🔒 Host Passcode ${hasPin ? '(Active)' : '(Optional)'}</strong>
          ${hasPin ? `<button type="button" class="btn btn-sm" id="pin-clear" style="color:var(--cranberry);border-color:var(--cranberry);">🔓 Remove PIN</button>` : ''}
        </div>
        <p class="xs muted" style="margin:0;">Protects score resets and starting a new party so guests can't accidentally clear the scoreboard.</p>
        ${hasPin ? `
          <div class="grid-2">
            <input type="password" inputmode="numeric" class="input" id="pin-cur" placeholder="Current PIN" maxlength="12" />
            <input type="password" inputmode="numeric" class="input" id="pin-new" placeholder="New PIN (e.g. 4 digits)" maxlength="12" />
          </div>
          <div id="pin-save-msg" class="xs muted">Enter your current PIN to change or remove it.</div>
        ` : `
          <input type="password" inputmode="numeric" class="input" id="pin-new" placeholder="Choose your own PIN (e.g. 4 digits)" maxlength="12" />
          <div id="pin-save-msg" class="xs muted">No PIN set yet — choose any PIN you like, or leave blank.</div>
        `}
      </div>`;

    function applyPinSave() {
      const curEl = document.getElementById('pin-cur');
      const newPin = (document.getElementById('pin-new')?.value || '').trim();
      const msgEl = document.getElementById('pin-save-msg');
      if (!newPin) return true;
      if (hasPin) {
        const curPin = (curEl?.value || '').trim();
        if (curPin !== getAdminPin()) {
          SoundFX.wrong();
          if (msgEl) { msgEl.style.color = 'var(--cranberry)'; msgEl.textContent = '❌ Current PIN is incorrect — passcode not changed.'; }
          return false;
        }
      }
      setAdminPin(newPin);
      return true;
    }

    function wirePinClear() {
      const clr = document.getElementById('pin-clear');
      if (!clr) return;
      clr.onclick = () => {
        const curPin = (document.getElementById('pin-cur')?.value || '').trim();
        const msgEl = document.getElementById('pin-save-msg');
        if (curPin !== getAdminPin()) {
          SoundFX.wrong();
          if (msgEl) { msgEl.style.color = 'var(--cranberry)'; msgEl.textContent = '❌ Enter your Current PIN above first to remove it.'; }
          return;
        }
        setAdminPin('');
        SoundFX.pop();
        openSettingsModal();
      };
    }

    const curOv = (() => { try { return localStorage.getItem(STORAGE_THEME) || ''; } catch (_) { return ''; } })();
    const calTheme = SEASONAL_THEMES[getCalendarThemeId()] || SEASONAL_THEMES.party;
    const themeBlockHtml = `
      <div class="card stack-sm">
        <strong class="small">🎨 Party Theme (Auto Calendar)</strong>
        <p class="xs muted" style="margin:0;">Automatically switches across all 12 seasonal themes (NYE → Big Game → Valentine's → St. Patrick's → Cinco de Mayo → 4th of July → Summer → Halloween → Thanksgiving → Christmas). Or pick any theme manually:</p>
        <select class="select" id="set-theme-sel">
          <option value="" ${!curOv ? 'selected' : ''}>🗓️ Auto by Calendar (Today: ${esc(calTheme.label)})</option>
          ${Object.values(SEASONAL_THEMES).map(t => `<option value="${t.id}" ${curOv === t.id ? 'selected' : ''}>${esc(t.label)}</option>`).join('')}
        </select>
      </div>`;

    function wireThemePicker() {
      const sel = document.getElementById('set-theme-sel');
      if (!sel) return;
      sel.onchange = () => {
        setThemeOverride(sel.value);
        SoundFX.pop();
        if (!currentGameKey) renderHub();
      };
    }

    // On managed cloud (promptclone.party), never show API key setup to end-users — show clean Host Settings only.
    if (LiveAI.isManagedCloudAI()) {
      m.innerHTML = `
        <div class="modal-backdrop" id="modal-bg">
          <div class="modal stack">
            <div class="row-between">
              <h2 style="margin:0;">⚙️ Host Settings</h2>
              <button class="btn btn-sm" id="modal-close">✕</button>
            </div>

            ${themeBlockHtml}
            ${pinBlockHtml}

            <div class="row" style="gap:8px;flex-wrap:wrap;">
              <button type="button" class="btn btn-sm" id="set-open-pass">🎟️ Manage Party Pass</button>
              <button type="button" class="btn btn-sm" id="set-open-support">💬 Help &amp; Support</button>
            </div>

            <button class="btn btn-primary btn-lg" id="ai-save">Save Settings</button>
          </div>
        </div>`;

      document.getElementById('modal-close').onclick = closeModal;
      document.getElementById('modal-bg').onclick = (e) => { if (e.target.id === 'modal-bg') closeModal(); };
      document.getElementById('set-open-pass').onclick = () => { SoundFX.pop(); openPassModal(); };
      document.getElementById('set-open-support').onclick = () => { SoundFX.pop(); openSupportModal(false); };
      wireThemePicker();
      wirePinClear();
      document.getElementById('ai-save').onclick = () => {
        if (!applyPinSave()) return;
        SoundFX.ding();
        closeModal();
      };
      return;
    }

    m.innerHTML = `
      <div class="modal-backdrop" id="modal-bg">
        <div class="modal stack">
          <div class="row-between">
            <h2>⚙️ Host &amp; AI Settings</h2>
            <button class="btn btn-sm" id="modal-close">✕</button>
          </div>
          <p class="small muted" style="margin:0;">Connect a <strong>Google Nano Banana (Gemini)</strong> or OpenAI key on this Host device so <strong>every participant's prompt generates a studio-quality AI image</strong> (plus Gemini Vision grades true visual resemblance!).</p>

          <div class="stack-sm">
            <label class="small"><strong>AI Image &amp; Judge Provider</strong></label>
            <select class="select" id="ai-provider">
              <option value="gemini" ${cfg.provider === 'gemini' ? 'selected' : ''}>🍌 Google Nano Banana (Gemini Image Gen + Vision Judge)</option>
              <option value="openai" ${cfg.provider === 'openai' ? 'selected' : ''}>🤖 OpenAI (DALL-E 3 Images + GPT-4o-mini Judge)</option>
              <option value="builtin" ${cfg.provider === 'builtin' ? 'selected' : ''}>⚡ Built-In Instant Artist (No Key Needed · Cartoon Mode)</option>
            </select>
          </div>

          <div class="stack-sm" id="banana-model-wrap" style="${cfg.provider === 'gemini' ? '' : 'display:none;'}">
            <label class="small"><strong>Google Nano Banana Model</strong></label>
            <select class="select" id="ai-banana-model">
              ${LiveAI.BANANA_MODELS.map(m => `<option value="${m.id}" ${cfg.bananaModel === m.id ? 'selected' : ''}>${esc(m.label)}</option>`).join('')}
            </select>
          </div>

          <div class="stack-sm">
            <div class="row-between">
              <label class="small"><strong>API Key (stored only in your browser)</strong></label>
              <a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener" class="xs" style="color:var(--pumpkin);font-weight:700;">Get Gemini Key →</a>
            </div>
            <input type="password" class="input" id="ai-key" placeholder="Paste Google AI Studio (AIza...) or OpenAI key..." value="${esc(cfg.apiKey)}" />
          </div>

          <div class="card-warm stack-sm">
            <div class="row-between">
              <strong class="xs">Verify Your Key Before Starting:</strong>
              <button type="button" class="btn btn-sm" id="btn-test-banana">🍌 Test Nano Banana</button>
            </div>
            <div id="banana-test-out" class="xs muted">Tap Test to generate a sample Nano Banana image right here!</div>
          </div>

          <details class="xs muted">
            <summary style="cursor:pointer;font-weight:600;">Optional: Pollinations.ai Settings</summary>
            <div class="stack-sm" style="margin-top:8px;">
              <input type="password" class="input" id="ai-poll-key" placeholder="Optional Pollinations API key..." value="${esc(cfg.pollinationsKey || '')}" style="font-size:0.85rem;padding:8px 10px;" />
              <label class="row" style="cursor:pointer;">
                <input type="checkbox" id="ai-live-imgs" ${cfg.liveImages ? 'checked' : ''} />
                <span>Try free Pollinations.ai (rate-limited to 1 / 45s per Wi-Fi)</span>
              </label>
            </div>
          </details>

          ${themeBlockHtml}
          ${pinBlockHtml}

          <button class="btn btn-primary btn-lg" id="ai-save">Save Settings</button>
        </div>
      </div>`;

    const provSel = document.getElementById('ai-provider');
    const bWrap = document.getElementById('banana-model-wrap');
    provSel.onchange = () => { bWrap.style.display = provSel.value === 'gemini' ? '' : 'none'; };
    wireThemePicker();

    document.getElementById('btn-test-banana').onclick = async () => {
      const key = document.getElementById('ai-key').value.trim();
      const model = document.getElementById('ai-banana-model').value;
      const out = document.getElementById('banana-test-out');
      if (!key) {
        out.style.color = 'var(--cranberry)';
        out.textContent = '❌ Paste your Google AI Studio API key above first!';
        return;
      }
      out.style.color = 'var(--ink-muted)';
      out.textContent = '🍌 Generating test image with Google Nano Banana...';
      const r = await LiveAI.testBananaKey(key, model);
      if (r.ok) {
        SoundFX.ding();
        out.style.color = 'var(--sage)';
        out.innerHTML = `✅ <strong>Working!</strong> Generated with <code>${esc(r.model)}</code>:<div class="art-frame" style="margin-top:8px;max-width:220px;"><img src="${r.dataUrl}" alt="Nano Banana test" /></div>`;
      } else {
        SoundFX.wrong();
        out.style.color = 'var(--cranberry)';
        out.textContent = `❌ Failed: ${r.error}. (Note: Nano Banana API requires billing enabled on your Google AI Studio key.)`;
      }
    };

    document.getElementById('modal-close').onclick = closeModal;
    document.getElementById('modal-bg').onclick = (e) => { if (e.target.id === 'modal-bg') closeModal(); };
    wirePinClear();
    document.getElementById('ai-save').onclick = () => {
      if (!applyPinSave()) return;
      LiveAI.saveSettings({
        provider: document.getElementById('ai-provider').value,
        apiKey: document.getElementById('ai-key').value.trim(),
        bananaModel: document.getElementById('ai-banana-model').value,
        pollinationsKey: document.getElementById('ai-poll-key').value.trim(),
        liveImages: document.getElementById('ai-live-imgs').checked,
      });
      SoundFX.ding();
      closeModal();
      if (currentGame && currentGame.render) currentGame.render();
    };
  }

  // =========================================================================
  // DEDICATED PHONE CONTROLLER MODE (?room=XXXX&join=1)
  // =========================================================================
  function runPhoneController(roomCode) {
    const ME_KEY = `tg26_me_${roomCode}`;
    let me = null;
    try {
      // localStorage survives closing the tab, re-scanning the QR and site updates (sessionStorage did not → duplicate joins)
      const saved = localStorage.getItem(ME_KEY) || sessionStorage.getItem(ME_KEY);
      if (saved) me = JSON.parse(saved);
      if (me && !(me.id && me.name)) me = null;
    } catch (_) {}
    let hostState = { game: null, phase: 'hub', payload: {}, leaderboard: [] };
    let submittedKey = '';
    let mySubmittedClonePrompt = '';
    let editingLockedClone = false;
    let shortLockWarn = false;
    let lastViewKey = '';
    let activeCloneRound = '';
    let cloneDraft = '';
    let lastSyncedDraft = '';
    let draftSyncTimer = null;
    let pendingCloneSub = null; // { roundKey, text, autoCollected, tries, isUpdate } — retried until Host confirms!
    let submitRetryTimer = null;
    let deadlineTimer = null;
    let deadlineRoundKey = '';
    let localDeadlineTs = 0;
    let phoneCountdownTimer = null;
    let phoneWarned30 = false;
    let phoneWarned15 = false;
    let phoneLastBeepSec = 11;
    let phoneBuzzedZero = false;
    let activeBotRound = '';
    let botDraft = '';
    let cachedTargetKey = '';
    let cachedTargetDataUrl = '';
    const receivedImages = {}; // imgKey -> dataUrl
    const cloneResultsByRound = {}; // roundId -> Map<playerId, resultItem>
    const localGenCache = {}; // prompt -> dataUrl

    function saveDraftToSession(roundKey, draftText, submittedText) {
      if (!roundKey) return;
      try {
        sessionStorage.setItem(`tg26_cd_${roomCode}_${roundKey}`, JSON.stringify({
          d: draftText || '',
          s: submittedText || '',
        }));
      } catch (_) {}
    }

    function loadDraftFromSession(roundKey) {
      if (!roundKey) return { d: '', s: '' };
      try {
        const raw = sessionStorage.getItem(`tg26_cd_${roomCode}_${roundKey}`);
        if (raw) return JSON.parse(raw);
      } catch (_) {}
      return { d: '', s: '' };
    }

    function fmtPhoneTime(sec) {
      const s = Math.max(0, Math.ceil(sec));
      const m = Math.floor(s / 60);
      const r = s % 60;
      return `${m}:${r < 10 ? '0' : ''}${r}`;
    }

    function phoneCountdownMeta(sec, total) {
      const s = Math.max(0, Math.ceil(sec));
      const pct = Math.max(0, Math.min(100, Math.round((s / Math.max(1, total)) * 100)));
      if (s <= 15) {
        return { cls: 'urgent', pct, msg: s <= 5 ? '🚨 TIME UP! Auto-submitting!' : '🚨 HURRY! <15s — auto-submits at 0:00!' };
      }
      if (s <= 30) {
        return { cls: 'warn', pct, msg: '⚠️ 30 SECONDS LEFT! Finish your prompt!' };
      }
      return { cls: '', pct, msg: '⏱️ Time Remaining' };
    }

    function renderPhoneCountdownBanner(payload) {
      const total = Number(payload.durationSec) || 180;
      const dl = localDeadlineTs || Number(payload.deadlineTs) || 0;
      const secLeft = dl
        ? Math.max(0, (dl - Date.now()) / 1000)
        : (Number(payload.timeLeft) || total);
      const m = phoneCountdownMeta(secLeft, total);
      return `
        <div class="countdown-banner ${m.cls}" id="p-cd-banner">
          <div class="cd-top">
            <span class="cd-msg" id="p-cd-msg">${m.msg}</span>
            <span class="cd-time" id="p-cd-time">${fmtPhoneTime(secLeft)}</span>
          </div>
          <div class="cd-track"><div class="cd-fill" id="p-cd-fill" style="width:${m.pct}%;"></div></div>
        </div>`;
    }

    function stopPhoneCountdown() {
      if (phoneCountdownTimer) { clearInterval(phoneCountdownTimer); phoneCountdownTimer = null; }
    }

    function syncPhoneCountdown(payload) {
      stopPhoneCountdown();
      const deadline = localDeadlineTs || Number(payload?.deadlineTs) || 0;
      if (!deadline) return;
      const total = Number(payload?.durationSec) || 180;
      const tick = () => {
        const sec = Math.max(0, (deadline - Date.now()) / 1000);
        const sCeil = Math.ceil(sec);
        if (sCeil <= 30 && sCeil > 15 && !phoneWarned30) {
          phoneWarned30 = true;
          SoundFX.warn30();
        }
        if (sCeil <= 15 && sCeil > 10 && !phoneWarned15) {
          phoneWarned15 = true;
          SoundFX.warn15();
        }
        if (sCeil <= 10 && sCeil >= 1 && sCeil < phoneLastBeepSec) {
          phoneLastBeepSec = sCeil;
          SoundFX.countdownBeep(sCeil);
        }
        if (sec <= 0 && !phoneBuzzedZero) {
          phoneBuzzedZero = true;
          SoundFX.buzzer();
        }
        const m = phoneCountdownMeta(sec, total);
        const banner = document.getElementById('p-cd-banner');
        const tEl = document.getElementById('p-cd-time');
        const msgEl = document.getElementById('p-cd-msg');
        const fillEl = document.getElementById('p-cd-fill');
        if (tEl) tEl.textContent = fmtPhoneTime(sec);
        if (msgEl) msgEl.textContent = m.msg;
        if (fillEl) fillEl.style.width = `${m.pct}%`;
        if (banner) {
          banner.classList.toggle('warn', m.cls === 'warn');
          banner.classList.toggle('urgent', m.cls === 'urgent');
        }
        if (sec <= 0) stopPhoneCountdown();
      };
      tick();
      phoneCountdownTimer = setInterval(tick, 250);
    }

    function clearDraftSync() {
      if (draftSyncTimer) { clearTimeout(draftSyncTimer); draftSyncTimer = null; }
    }

    function clearSubmitRetry() {
      if (submitRetryTimer) { clearInterval(submitRetryTimer); submitRetryTimer = null; }
      pendingCloneSub = null;
    }

    function clearDeadlineWatchdog() {
      if (deadlineTimer) { clearTimeout(deadlineTimer); deadlineTimer = null; }
      deadlineRoundKey = '';
    }

    function scheduleCloneDraftSync(val) {
      clearDraftSync();
      if (!me) return;
      const clean = String(val || '').trim();
      saveDraftToSession(activeCloneRound, val, mySubmittedClonePrompt);
      if (!clean || clean === lastSyncedDraft) return;
      // Save draft to retained per-player topic every ~3s so even a dead battery/dropped phone is never lost!
      const waitMs = 2600 + Math.floor(Math.random() * 1200);
      draftSyncTimer = setTimeout(() => {
        draftSyncTimer = null;
        if (hostState.game === 'promptClone' && hostState.phase === 'writing' && (!pendingCloneSub || editingLockedClone)) {
          const cur = (document.getElementById('p-clone-in')?.value ?? cloneDraft).trim();
          if (cur && cur !== lastSyncedDraft) {
            lastSyncedDraft = cur;
            RoomSync.send({
              type: 'ACTION',
              roundId: hostState.payload?.roundId || null,
              playerId: me.id,
              playerName: me.name,
              avatar: me.avatar,
              ageGroup: me.ageGroup,
              action: 'CLONE_DRAFT',
              value: cur,
            });
          }
        }
      }, waitMs);
    }

    function sendCloneSubmissionNow(text, autoCollected = false) {
      if (!me || !text) return;
      RoomSync.send({
        type: 'ACTION',
        roundId: hostState.payload?.roundId || null,
        playerId: me.id,
        playerName: me.name,
        avatar: me.avatar,
        ageGroup: me.ageGroup,
        action: 'SUBMIT_CLONE_PROMPT',
        value: text,
        autoCollected: !!autoCollected,
      });
    }

    // Unbreakable submission: sends immediately, auto-recovers zombie mobile WebSockets via reconnectNow(),
    // and retries every 2.5s until Host confirms me.id in submittedIds (or me.id appears in results)!
    function lockInClonePromptGuaranteed(roundKey, text, autoCollected = false) {
      const clean = String(text || '').trim();
      if (!clean || !me) return;
      clearDraftSync();
      clearDeadlineWatchdog();
      editingLockedClone = false;
      shortLockWarn = false;
      submittedKey = roundKey;
      mySubmittedClonePrompt = clean;
      cloneDraft = clean; // Keep copy in memory + sessionStorage so it can NEVER be lost!
      saveDraftToSession(roundKey, clean, clean);
      const alreadyConfirmedBefore = hostState.game === 'promptClone' && Array.isArray(hostState.payload?.submittedIds) && hostState.payload.submittedIds.includes(me.id);
      pendingCloneSub = { roundKey, text: clean, autoCollected: !!autoCollected, tries: 0, isUpdate: alreadyConfirmedBefore };
      sendCloneSubmissionNow(clean, autoCollected);

      if (submitRetryTimer) clearInterval(submitRetryTimer);
      submitRetryTimer = setInterval(() => {
        if (!pendingCloneSub || !me) { clearSubmitRetry(); return; }
        const st = hostState;
        const confirmed = st.game === 'promptClone' && Array.isArray(st.payload?.submittedIds) && st.payload.submittedIds.includes(me.id);
        const inResults = st.game === 'promptClone' && st.phase === 'results' && normalizeResults(st.payload || {}).some(r => r.playerId === me.id);
        // Stop only when Host confirms receipt (or appears in results, or Host left the round).
        const done = inResults || st.game !== 'promptClone' || st.phase === 'lobby' ||
          (confirmed && (!pendingCloneSub.isUpdate || pendingCloneSub.tries >= 2));
        if (done) {
          clearSubmitRetry();
          return;
        }
        pendingCloneSub.tries++;
        // Every 2nd unconfirmed retry (~5s), force-reopen WebSocket to kill silent zombie mobile TCP sockets!
        if (pendingCloneSub.tries % 2 === 0 && RoomSync.reconnectNow) {
          RoomSync.reconnectNow();
          setTimeout(() => {
            if (pendingCloneSub) sendCloneSubmissionNow(pendingCloneSub.text, pendingCloneSub.autoCollected);
          }, 900);
        } else {
          sendCloneSubmissionNow(pendingCloneSub.text, pendingCloneSub.autoCollected);
        }
      }, 2500);
    }

    function getLocalArt(prompt) {
      const k = prompt || 'turkey';
      if (!localGenCache[k]) localGenCache[k] = AIArt.renderDataURL(k, 440, 300).dataUrl;
      return localGenCache[k];
    }

    const winnerAnalysisByRound = {};

    function unpackCompactResult(r) {
      return {
        rank: r.rk,
        playerId: r.id,
        playerName: r.n,
        avatar: r.av || '✨',
        prompt: r.p || '',
        score: r.s,
        pointsAwarded: r.pts,
        basePts: typeof r.bp === 'number' ? r.bp : Math.round((r.s || 0) * 2),
        bonusPts: typeof r.bn === 'number' ? r.bn : Math.max(0, (r.pts || 0) - Math.round((r.s || 0) * 2)),
        scoringMode: r.sm || 'checklist',
        primaryScore: typeof r.ps === 'number' ? r.ps : null,
        lexicalPct: typeof r.lx === 'number' ? r.lx : null,
        gapToFirst: typeof r.g1 === 'number' ? r.g1 : null,
        marginOrGap: typeof r.gu === 'number' ? r.gu : null,
        aboveName: r.an || '',
        tieBreakNote: r.tb || '',
        axes: Array.isArray(r.ax) ? r.ax : [],
        comment: r.c || '',
        imgSource: r.src || 'builtin',
        imgUrl: r.url || null,
        imgKey: r.k || null,
        autoCollected: !!r.auto,
        breakdown: Array.isArray(r.bd) ? r.bd : [],
      };
    }

    function renderAxesGridHtml(axes) {
      if (!Array.isArray(axes) || !axes.length) return '';
      return `
        <div class="axis-grid">
          ${axes.map(a => {
            const pct = Math.max(0, Math.min(100, Math.round((a.s / Math.max(1, a.m)) * 100)));
            const color = pct >= 75 ? 'var(--sage)' : pct >= 45 ? 'var(--gold)' : 'var(--cranberry)';
            return `
              <div class="axis-row">
                <div class="axis-head">
                  <span>${esc(a.k)}</span>
                  <span class="mono" style="color:${color};">${a.s}/${a.m} pts (${pct}%)</span>
                </div>
                <div class="axis-track"><div class="axis-fill" style="width:${pct}%;background:${color};"></div></div>
                ${a.n ? `<div class="axis-note">${esc(a.n)}</div>` : ''}
              </div>`;
          }).join('')}
        </div>`;
    }

    function normalizeResults(payload) {
      const merged = new Map();
      // 1. Atomic compact results embedded directly inside HOST_STATE
      if (Array.isArray(payload.results)) {
        for (const r of payload.results) {
          merged.set(r.id, unpackCompactResult(r));
        }
      }
      // 2. Merge any optional per-item CLONE_RESULT_ITEM / CLONE_RESULTS_BATCH / CLONE_RESULTS_FULL messages
      const byRound = cloneResultsByRound[payload.roundId];
      if (byRound) {
        for (const [pid, item] of byRound.entries()) {
          merged.set(pid, { ...(merged.get(pid) || {}), ...item });
        }
      }
      return Array.from(merged.values()).sort((a, b) => a.rank - b.rank);
    }

    function getPhoneCloneImageHtml(payload) {
      const targetImgKey = payload.roundId ? `target_${payload.roundId}` : '';
      if (targetImgKey && receivedImages[targetImgKey]) {
        return `<div class="art-frame"><img src="${receivedImages[targetImgKey]}" alt="Target Image" /></div>`;
      }
      const ch = GAME_DATA.promptClone.challenges.find(
        c => (payload.challengeId && c.id === payload.challengeId) || (payload.title && c.title === payload.title)
      );
      let fallback = '';
      if (ch) {
        if (cachedTargetKey !== ch.id) {
          cachedTargetKey = ch.id;
          cachedTargetDataUrl = AIArt.renderDataURL(ch.secretPrompt, 440, 300).dataUrl;
        }
        fallback = cachedTargetDataUrl;
      }
      const asset = payload.asset || ch?.asset || null;
      if (asset) {
        return `<div class="art-frame"><img src="${asset}" ${fallback ? `onerror="this.src='${fallback}'"` : ''} alt="Target Image" /></div>`;
      }
      if (fallback) {
        return `<div class="art-frame"><img src="${fallback}" alt="Target Image" /></div>`;
      }
      if (payload.hasCustomTarget) {
        return `<div class="art-frame center xs muted" style="min-height:160px;display:flex;align-items:center;justify-content:center;padding:18px;">📸 Loading custom party photo…</div>`;
      }
      return '';
    }

    function formatStandingText(r, rankIdx, allItems, totalCount) {
      const total = Math.max(totalCount || 0, allItems.length || 1);
      const leader = allItems[0];
      const above = rankIdx > 0 ? allItems[rankIdx - 1] : null;
      const runnerUp = allItems[1] || null;
      if (rankIdx === 0) {
        const margin = typeof r.marginOrGap === 'number' && r.marginOrGap > 0
          ? r.marginOrGap
          : (runnerUp ? Math.max(0, r.score - runnerUp.score) : 0);
        const runnerName = r.aboveName || runnerUp?.playerName || '';
        if (total <= 1) return `🥇 1st of 1`;
        if (margin === 0 && runnerName) return `🥇 1st of ${total} · Tied with #2 (${esc(runnerName)}) — won tie-breaker!`;
        return `🥇 1st of ${total}${runnerName ? ` · Ahead of #2 (${esc(runnerName)}) by +${margin}%` : ''}`;
      }
      const gap1 = typeof r.gapToFirst === 'number' ? r.gapToFirst : (leader ? Math.max(0, leader.score - r.score) : 0);
      const gapUp = typeof r.marginOrGap === 'number' ? r.marginOrGap : (above ? Math.max(0, above.score - r.score) : gap1);
      const aboveName = r.aboveName || above?.playerName || '';
      const medal = rankIdx === 1 ? '🥈 ' : rankIdx === 2 ? '🥉 ' : '';
      const parts = [`${medal}#${rankIdx + 1} of ${total}`];
      if (rankIdx === 1) {
        parts.push(gap1 === 0 ? `Tied on Match % with #1` : `${gap1}% behind #1${leader ? ` (${esc(leader.playerName)})` : ''}`);
      } else {
        parts.push(gapUp === 0 ? `Tied on Match % with #${rankIdx}${aboveName ? ` (${esc(aboveName)})` : ''}` : `${gapUp}% behind #${rankIdx}${aboveName ? ` (${esc(aboveName)})` : ''}`);
        if (gap1 > gapUp) parts.push(`${gap1}% behind #1`);
      }
      return parts.join(' · ');
    }

    function formatScoreMathLines(r, rankIdx) {
      const basePts = typeof r.basePts === 'number' ? r.basePts : Math.round((r.score || 0) * 2);
      const bonusPts = typeof r.bonusPts === 'number' ? r.bonusPts : Math.max(0, (r.pointsAwarded || 0) - basePts);
      const bonusTag = bonusPts === 100 ? '🥇 1st Bonus' : bonusPts === 50 ? '🥈 2nd Bonus' : bonusPts === 25 ? '🥉 3rd Bonus' : (bonusPts > 0 ? '🏆 Podium Bonus' : '');
      let matchLine = '';
      if (r.scoringMode === 'vision' && typeof r.primaryScore === 'number') {
        matchLine = `📊 <strong>Match %:</strong> 88% Visual Rubric (${r.primaryScore}/100) + 12% Prompt Detail (${r.lexicalPct ?? 0}%) = <strong>${r.score}%</strong>`;
      } else if (r.scoringMode === 'llm' && typeof r.primaryScore === 'number') {
        matchLine = `📊 <strong>Match %:</strong> 85% AI Rubric (${r.primaryScore}/100) + 15% Prompt Detail (${r.lexicalPct ?? 0}%) = <strong>${r.score}%</strong>`;
      } else if (typeof r.primaryScore === 'number') {
        const hits = (r.breakdown || []).filter(b => b.hit).length;
        const totalChecks = (r.breakdown || []).length;
        const checkNote = totalChecks ? `${hits}/${totalChecks} key details = ${r.primaryScore}%` : `${r.primaryScore}%`;
        matchLine = `📊 <strong>Match %:</strong> 65% Key Details (${checkNote}) + 35% Prompt Detail (${r.lexicalPct ?? 0}%) = <strong>${r.score}%</strong>`;
      }
      const ptsLine = bonusPts > 0
        ? `⭐ <strong>Points:</strong> ${r.score}% × 2 (${basePts}) + ${bonusPts} ${bonusTag} = <span class="math-total">+${r.pointsAwarded} pts</span>`
        : `⭐ <strong>Points:</strong> ${r.score}% × 2 = <span class="math-total">+${r.pointsAwarded} pts</span> <span class="muted">(Top 3 earn +100/+50/+25 bonus)</span>`;
      return { matchLine, ptsLine };
    }

    function renderCloneResultCard(r, rankIdx, isMe, allItems = [], totalCount = 0) {
      const fallback = getLocalArt(r.prompt);
      const imgSrc = (r.imgKey && receivedImages[r.imgKey]) || r.imgUrl || fallback;
      const badge = r.imgSource === 'banana' ? '🍌 Nano Banana' : r.imgSource === 'openai' ? 'DALL-E 3' : r.imgSource === 'gemini' ? 'Gemini AI' : r.imgSource === 'pollinations' ? 'Pollinations AI' : 'Instant AI';
      const standingText = formatStandingText(r, rankIdx, allItems, totalCount);
      const { matchLine, ptsLine } = formatScoreMathLines(r, rankIdx);
      return `
        <div class="clone-card ${rankIdx === 0 ? 'winner' : ''}" style="${isMe ? 'border:2px solid var(--pumpkin);' : ''}">
          <div class="art-frame" style="border:none;border-radius:0;">
            <img src="${imgSrc}" data-img-key="${esc(r.imgKey || '')}" alt="${esc(r.playerName)}'s AI image" onerror="this.src='${fallback}'" />
          </div>
          <div class="clone-card-body">
            <div class="row-between">
              <strong>${rankIdx === 0 ? '👑 ' : `#${rankIdx + 1} `}${r.avatar || '✨'} ${esc(r.playerName)} ${isMe ? '<span class="tag tag-new">YOU</span>' : ''}</strong>
              <span class="mono" style="font-weight:800;font-size:1.1rem;color:${r.score >= 70 ? 'var(--sage)' : 'var(--pumpkin)'};">${r.score}% Match</span>
            </div>
            <div class="meter-track"><div class="meter-fill" style="width:${r.score}%;background:${r.score >= 75 ? 'var(--sage)' : r.score >= 50 ? 'var(--gold)' : 'var(--cranberry)'};"></div></div>
            <div class="standing-bar ${rankIdx === 0 ? 'first' : ''}">
              <span>${standingText}</span>
              ${r.tieBreakNote ? `<span class="tag tag-gold">${esc(r.tieBreakNote)}</span>` : ''}
            </div>
            <p class="small" style="margin:0;background:var(--surface-alt);padding:8px 10px;border-radius:8px;"><em>"${esc(r.prompt)}"</em></p>
            <div class="chip-wrap">
              <span class="tag tag-gold">🎨 ${badge}</span>
              ${r.autoCollected ? `<span class="tag">⏱️ Auto-saved</span>` : ''}
              ${(r.breakdown || []).map(b => `<span class="tag" style="background:${b.hit ? 'var(--sage-soft)' : b.partial ? 'var(--gold-soft)' : '#F9E5E5'};color:${b.hit ? 'var(--sage)' : b.partial ? '#7C5006' : 'var(--cranberry)'};">${b.hit ? '✓' : b.partial ? '~' : '✗'} ${esc(b.label)}</span>`).join('')}
            </div>
            ${renderAxesGridHtml(r.axes)}
            <div class="judge-box">🤖 <strong>Detailed Score Critique:</strong> ${esc(r.comment || 'Graded on quantified 5-axis match and prompt detail.')}</div>
            <div class="score-math-box">
              ${matchLine ? `<div>${matchLine}</div>` : ''}
              <div>${ptsLine}</div>
            </div>
          </div>
        </div>`;
    }

    const fetchedResultsUrls = new Set();

    async function fetchAtomicResults(roundId, url) {
      if (!url || !roundId || fetchedResultsUrls.has(url)) return;
      fetchedResultsUrls.add(url);
      try {
        const res = await fetch(url);
        if (!res.ok) { fetchedResultsUrls.delete(url); return; }
        const data = await res.json();
        if (data && data.wa) winnerAnalysisByRound[roundId] = data.wa;
        if (data && Array.isArray(data.items)) {
          if (!cloneResultsByRound[roundId]) cloneResultsByRound[roundId] = new Map();
          for (const r of data.items) {
            cloneResultsByRound[roundId].set(r.id, unpackCompactResult(r));
          }
          if (hostState.game === 'promptClone' && hostState.phase === 'results') {
            lastViewKey = '';
            renderPhone();
          }
        }
      } catch (_) {
        fetchedResultsUrls.delete(url);
      }
    }

    let lastHostSender = '';
    let lastHostSeq = 0;

    RoomSync.connect(roomCode);
    if (me) {
      // Re-announce saved session so Host stays in sync after a phone reload
      RoomSync.send({ type: 'JOIN', playerId: me.id, name: me.name, ageGroup: me.ageGroup, avatar: me.avatar });
    }
    RoomSync.onStatus((ok) => {
      const dot = document.getElementById('p-conn-dot');
      if (dot) dot.textContent = ok ? '🟢' : '🟡';
    });
    RoomSync.onMessage((msg) => {
      if (msg.type === 'HOST_STATE') {
        if (msg.sender && msg.sender === lastHostSender && msg.stateSeq && msg.stateSeq < lastHostSeq) {
          return;
        }
        if (msg.sender) {
          if (msg.sender !== lastHostSender) { lastHostSender = msg.sender; lastHostSeq = 0; }
          if (msg.stateSeq) lastHostSeq = msg.stateSeq;
        }
        hostState = msg;
        if (msg.game === 'promptClone' && msg.phase === 'results') {
          if (msg.payload?.winnerAnalysis && msg.payload?.roundId) {
            winnerAnalysisByRound[msg.payload.roundId] = msg.payload.winnerAnalysis;
          }
          if (msg.payload?.resultsUrl) {
            fetchAtomicResults(msg.payload.roundId, msg.payload.resultsUrl);
          }
        }
        renderPhone();
      } else if ((msg.type === 'CLONE_RESULTS_FULL' || msg.type === 'CLONE_RESULTS_BATCH') && msg.roundId && Array.isArray(msg.items)) {
        if (msg.wa) winnerAnalysisByRound[msg.roundId] = msg.wa;
        if (!cloneResultsByRound[msg.roundId]) cloneResultsByRound[msg.roundId] = new Map();
        for (const r of msg.items) {
          cloneResultsByRound[msg.roundId].set(r.id, unpackCompactResult(r));
        }
        if (hostState.game === 'promptClone' && hostState.phase === 'results') {
          lastViewKey = '';
          renderPhone();
        }
      } else if (msg.type === 'CLONE_RESULT_ITEM' && msg.roundId) {
        if (!cloneResultsByRound[msg.roundId]) cloneResultsByRound[msg.roundId] = new Map();
        cloneResultsByRound[msg.roundId].set(msg.playerId, msg);
        if (hostState.game === 'promptClone' && hostState.phase === 'results') {
          lastViewKey = '';
          renderPhone();
        }
      } else if (msg.type === 'IMG_READY' && msg.imgKey && msg.dataUrl) {
        receivedImages[msg.imgKey] = msg.dataUrl;
        const liveImg = document.querySelector(`img[data-img-key="${CSS.escape(msg.imgKey)}"]`);
        if (liveImg) {
          liveImg.src = msg.dataUrl;
        } else if (hostState.game === 'promptClone' && (hostState.phase === 'writing' || hostState.phase === 'results')) {
          if (msg.imgKey.startsWith('target_')) {
            const frame = document.getElementById('phone-target-slot');
            if (frame) frame.innerHTML = `<div class="art-frame"><img src="${msg.dataUrl}" alt="Target Image" /></div>`;
            else if (hostState.phase === 'results') { lastViewKey = ''; renderPhone(); }
          } else if (hostState.phase === 'results') {
            lastViewKey = '';
            renderPhone();
          }
        }
      }
    });

    function renderPhone() {
      const app = document.getElementById('app');
      if (!me) {
        if (lastViewKey === 'join') return;
        lastViewKey = 'join';
        app.innerHTML = `
          <div class="controller-shell stack fade-in">
            <div class="center stack-sm" style="margin-top:12px;">
              <div style="font-size:2.8rem;">${esc(getActiveTheme().emoji)}🎨</div>
              <h1 style="margin:0;">Join PromptClone!</h1>
              <div class="row" style="justify-content:center;gap:6px;">
                <span class="tag tag-gold mono">ROOM ${esc(roomCode)}</span>
                <span class="tag">promptclone.party</span>
              </div>
            </div>
            <form class="card stack" id="join-form">
              <div class="stack-sm">
                <label class="small"><strong>Your Name</strong></label>
                <input class="input" id="j-name" placeholder="e.g. Sarah, Alex..." required maxlength="18" value="${esc((() => { try { return localStorage.getItem('pc26_last_guest_name') || ''; } catch (_) { return ''; } })())}" />
                <span class="xs muted">Sharing a first name with another guest? Add your last initial (e.g. "Alex B").</span>
              </div>
              <div class="stack-sm">
                <label class="small"><strong>Age Group</strong></label>
                <select class="select" id="j-age">
                  <option value="kid">🌱 Kid (under 13)</option>
                  <option value="teen">⚡ Teen (13–17)</option>
                  <option value="adult" selected>⭐ Adult (18+)</option>
                </select>
              </div>
              <div class="stack-sm">
                <label class="small"><strong>Pick Your Avatar</strong></label>
                <div class="chip-wrap" id="j-avatars">
                  ${GAME_DATA.avatars.map((av, i) => `<button type="button" class="btn btn-sm ${i === 0 ? 'btn-primary' : ''}" data-av="${av}" style="font-size:1.3rem;">${av}</button>`).join('')}
                </div>
              </div>
              <button type="submit" class="btn btn-primary btn-lg">🚀 Join the Party!</button>
            </form>
          </div>`;

        let chosenAvatar = GAME_DATA.avatars[0];
        app.querySelectorAll('[data-av]').forEach(b => {
          b.onclick = () => {
            chosenAvatar = b.dataset.av;
            app.querySelectorAll('[data-av]').forEach(x => x.classList.remove('btn-primary'));
            b.classList.add('btn-primary');
          };
        });
        document.getElementById('join-form').onsubmit = (e) => {
          e.preventDefault();
          const name = document.getElementById('j-name').value.trim();
          if (!name) return;
          me = {
            id: 'r_' + Math.random().toString(36).slice(2, 9),
            name,
            ageGroup: document.getElementById('j-age').value,
            avatar: chosenAvatar,
          };
          try {
            localStorage.setItem(ME_KEY, JSON.stringify(me));
            localStorage.setItem('pc26_last_guest_name', me.name);
          } catch (_) {}
          lastViewKey = '';
          SoundFX.ding();
          RoomSync.send({ type: 'JOIN', playerId: me.id, name: me.name, ageGroup: me.ageGroup, avatar: me.avatar });
          renderPhone();
        };
        return;
      }

      const myScore = (hostState.leaderboard || []).find(x => x.id === me.id)?.score ?? 0;
      const { game, phase, payload = {} } = hostState;

      // Keep top score pill updated in-place even when we skip tearing down an active typing screen
      const scorePill = document.getElementById('phone-score-pts');
      if (scorePill) scorePill.textContent = `${myScore} pts`;

      const cloneRoundKey = `clone_${payload.roundId || payload.title || ''}`;
      const botRoundKey = `bot_${payload.question || ''}`;

      // Reset draft cleanly only when a genuinely new round begins (restoring from sessionStorage if the phone just refreshed!)
      if (game === 'promptClone' && phase === 'writing' && activeCloneRound !== cloneRoundKey) {
        clearDraftSync();
        clearSubmitRetry();
        clearDeadlineWatchdog();
        stopPhoneCountdown();
        phoneWarned30 = false;
        phoneWarned15 = false;
        phoneLastBeepSec = 11;
        phoneBuzzedZero = false;
        editingLockedClone = false;
        shortLockWarn = false;
        activeCloneRound = cloneRoundKey;
        const restored = loadDraftFromSession(cloneRoundKey);
        cloneDraft = restored.d || '';
        lastSyncedDraft = '';
        mySubmittedClonePrompt = restored.s || '';
        // Compute clock-skew-free local deadline from relative timeLeft so every phone counts down identically!
        const secRem = typeof payload.timeLeft === 'number' ? payload.timeLeft : (Number(payload.durationSec) || 180);
        localDeadlineTs = Date.now() + Math.max(0, secRem) * 1000;
      }
      if (game === 'spotTheBot' && phase === 'submit' && activeBotRound !== botRoundKey) {
        activeBotRound = botRoundKey;
        botDraft = '';
      }

      const hostConfirmedClone = (payload.submittedIds || []).includes(me.id);
      if (hostConfirmedClone && pendingCloneSub && pendingCloneSub.roundKey === cloneRoundKey && !pendingCloneSub.isUpdate) {
        clearSubmitRetry();
      }
      const cloneAlready = hostConfirmedClone || submittedKey === cloneRoundKey;
      const showCloneEditor = !cloneAlready || editingLockedClone;
      const botAlready = (payload.submittedIds || []).includes(me.id) || submittedKey === botRoundKey;
      const cloneResultItems = (game === 'promptClone' && phase === 'results') ? normalizeResults(payload) : [];

      // Local deadline watchdog: even if mobile Safari/Chrome dropped WebSocket while typing, auto-submit at deadline!
      if (game === 'promptClone' && phase === 'writing' && showCloneEditor && localDeadlineTs && deadlineRoundKey !== cloneRoundKey) {
        clearDeadlineWatchdog();
        const msLeft = Math.max(0, localDeadlineTs - Date.now());
        if (msLeft > 0 && msLeft < 600000) {
          deadlineRoundKey = cloneRoundKey;
          deadlineTimer = setTimeout(() => {
            deadlineTimer = null;
            if (hostState.game === 'promptClone' && hostState.phase === 'writing' && (submittedKey !== cloneRoundKey || editingLockedClone)) {
              const liveVal = (document.getElementById('p-clone-in')?.value ?? cloneDraft ?? mySubmittedClonePrompt).trim();
              if (liveVal) {
                SoundFX.buzzer();
                lockInClonePromptGuaranteed(cloneRoundKey, liveVal, true);
                renderPhone();
              }
            }
          }, msLeft + 150);
        }
      }

      // If time just ran out (collecting OR grading), grab whatever is typed (including unlocked edits!) OR re-send unconfirmed submission!
      if (game === 'promptClone' && (phase === 'collecting' || phase === 'grading')) {
        const liveVal = (document.getElementById('p-clone-in')?.value ?? cloneDraft ?? mySubmittedClonePrompt).trim();
        if (liveVal && (!cloneAlready || editingLockedClone || (!hostConfirmedClone && !pendingCloneSub))) {
          SoundFX.buzzer();
          lockInClonePromptGuaranteed(cloneRoundKey, liveVal, true);
        }
      }

      // Ultra-late recovery: if results appeared but THIS player had typed/submitted a prompt and wasn't included yet, auto-push to Host!
      if (game === 'promptClone' && phase === 'results' && activeCloneRound === cloneRoundKey) {
        const inResults = cloneResultItems.some(r => r.playerId === me.id);
        const savedText = (mySubmittedClonePrompt || cloneDraft || '').trim();
        if (!inResults && savedText && !pendingCloneSub && cloneResultItems.length > 0) {
          lockInClonePromptGuaranteed(cloneRoundKey, savedText, true);
        }
      }

      // Compute stable view key so another player's submission NEVER wipes this player's active textarea or dismisses their keyboard!
      let viewKey = `${game || 'hub'}:${phase || 'hub'}`;
      if (game === 'promptClone' && phase === 'writing') {
        viewKey = `promptClone:writing:${cloneRoundKey}:${showCloneEditor ? 'edit' : (hostConfirmedClone ? 'confirmed' : 'sending')}`;
      } else if (game === 'promptClone' && phase === 'results') {
        viewKey = `promptClone:results:${cloneRoundKey}:${cloneResultItems.length}`;
      } else if (game === 'spotTheBot' && phase === 'submit') {
        viewKey = `spotTheBot:submit:${botRoundKey}:${botAlready ? 'done' : 'edit'}`;
      }

      if (viewKey === lastViewKey && viewKey.endsWith(':edit')) {
        const subEl = document.getElementById('phone-sub-count');
        if (subEl && Array.isArray(payload.submittedIds)) {
          subEl.textContent = `${payload.submittedIds.length} locked in so far`;
        }
        return;
      }
      lastViewKey = viewKey;

      let body = '';

      if (game === 'promptClone' && phase === 'writing') {
        const imgHtml = getPhoneCloneImageHtml(payload);
        const myPreviewUrl = mySubmittedClonePrompt ? getLocalArt(mySubmittedClonePrompt) : '';
        const cdBanner = renderPhoneCountdownBanner(payload);
        body = !showCloneEditor ? `
          ${cdBanner}
          <div class="card center stack">
            <div style="font-size:2.4rem;">🔒🎨</div>
            <h2 style="margin:0;">Prompt Locked In!</h2>
            <div class="row" style="justify-content:center;flex-wrap:wrap;gap:8px;">
              <span class="tag ${hostConfirmedClone ? 'tag-kid' : 'tag-gold'}" id="phone-confirm-pill">
                ${hostConfirmedClone ? '✅ Confirmed by Host!' : '⏳ Confirming with Host…'}
              </span>
              ${!hostConfirmedClone ? `<button class="btn btn-sm" id="p-clone-resend" style="min-height:28px;padding:4px 10px;">🔄 Resend Now</button>` : ''}
            </div>
            ${myPreviewUrl ? `
              <p class="xs muted" style="margin:0;">Instant preview while everyone finishes (everyone's real AI images &amp; rankings appear here automatically!):</p>
              <div class="art-frame"><img src="${myPreviewUrl}" alt="Your generated preview" /></div>
              <p class="small" style="margin:0;background:var(--surface-alt);padding:8px 10px;border-radius:8px;"><em>"${esc(mySubmittedClonePrompt)}"</em></p>
            ` : `
              <p class="small muted">Waiting for everyone else—everyone's AI images &amp; rankings will appear right here automatically!</p>
              <div id="phone-target-slot">${imgHtml}</div>
            `}
            <button class="btn" id="p-clone-edit" style="width:100%;">✏️ Clicked by Accident? Edit / Update My Prompt</button>
          </div>` : `
          ${cdBanner}
          <div class="card stack">
            <div class="row-between">
              <span class="tag tag-new">PROMPT CLONE · ${esc(payload.difficulty || '')}</span>
              <span class="xs muted" id="phone-sub-count">${(payload.submittedIds || []).length} locked in so far</span>
            </div>
            <h2 style="margin:0;">🔍 Recreate This Image!</h2>
            <div id="phone-target-slot">${imgHtml}</div>
            <p class="xs muted" style="margin:0;">Describe everything you see in your own words — subject, setting, props, colors &amp; art style!</p>
            <textarea class="textarea" id="p-clone-in" placeholder="Describe what you see in your own words...">${esc(cloneDraft)}</textarea>
            <div id="p-clone-warn" class="xs" style="display:none;background:#FFF3D1;border:1.5px solid #D48806;color:#7C4700;padding:8px 10px;border-radius:8px;font-weight:700;"></div>
            <button class="btn btn-primary btn-lg" id="p-clone-send">${editingLockedClone ? '🔒 Save & Update My Prompt!' : '🔒 Lock In My Prompt!'}</button>
            <p class="xs muted center" style="margin:0;">⏱️ You can always edit until 0:00 — and whatever you typed auto-submits when time runs out!</p>
          </div>`;
      } else if (game === 'promptClone' && phase === 'collecting') {
        body = `
          <div class="card center stack" style="padding:36px 18px;">
            <div style="font-size:3rem;">⏱️📥</div>
            <h2 style="margin:0;">Time's Up! Auto-Collecting Prompts...</h2>
            ${mySubmittedClonePrompt ? `
              <p class="small" style="margin:0;color:var(--sage);font-weight:700;">✅ Your typed prompt was automatically saved!</p>
              <p class="small" style="margin:0;background:var(--surface-alt);padding:8px 10px;border-radius:8px;"><em>"${esc(mySubmittedClonePrompt)}"</em></p>
            ` : `
              <p class="small muted" style="margin:0;">Gathering everyone's prompts before AI generates all pictures...</p>
            `}
          </div>`;
      } else if (game === 'promptClone' && phase === 'grading') {
        body = `
          <div class="card center stack" style="padding:36px 18px;">
            <div style="font-size:3rem;">🤖🎨</div>
            <h2>AI is Generating Everyone's Images!</h2>
            <p class="small muted" style="margin:0;">${esc(payload.gradingStatus || 'Painting every prompt and grading resemblance...')}</p>
          </div>`;
      } else if (game === 'promptClone' && phase === 'results') {
        const items = cloneResultItems;
        const winner = items[0] || null;
        const myItem = items.find(r => r.playerId === me.id);
        const imgHtml = getPhoneCloneImageHtml(payload);
        const expectedTotal = Math.max(items.length, Number(payload.totalResults) || 0);
        const hasVision = items.some(r => r.scoringMode === 'vision');
        const myStandingSummary = myItem ? formatStandingText(myItem, myItem.rank, items, expectedTotal) : '';
        const myMath = myItem ? formatScoreMathLines(myItem, myItem.rank) : null;
        const wa = payload.winnerAnalysis || winnerAnalysisByRound[payload.roundId] || null;
        const wInfo = RoomSync.getWorkerInfo ? RoomSync.getWorkerInfo() : null;
        const stripeLive = !!(wInfo && wInfo.stripeEnabled);
        const hostCtaCard = `
          <div class="card-warm stack-sm" style="border:1.5px solid var(--gold);">
            <strong class="small">${esc(getActiveTheme().guestCta)}</strong>
            <p class="xs muted" style="margin:0;">Zero app download or signup — guests join in 4 seconds via QR! Start with a free trial round or grab a Party Pass from $12.99:</p>
            <a class="btn btn-primary btn-sm" href="${window.location.origin}/?open_pass=1" target="_blank" rel="noopener" style="text-align:center;text-decoration:none;">🎟️ Host Your Own Party — From $12.99 →</a>
            <p class="xs muted" style="margin:2px 0 0;">Want the host link emailed to you + alerts when new seasonal themes drop?</p>
            <form class="row" id="p-waitlist-form" style="gap:6px;">
              <input type="email" class="input" id="p-waitlist-email" placeholder="you@email.com" style="flex:1;min-width:160px;padding:8px 10px;font-size:0.86rem;" required />
              <button type="submit" class="btn btn-sm">📩 Email Me Link</button>
            </form>
            <div class="row-between" style="gap:6px;">
              <span class="xs muted" id="p-waitlist-msg">Bookmark <strong>promptclone.party</strong></span>
              <button type="button" class="btn btn-sm" id="p-share-app">🔗 Share Game Link</button>
            </div>
          </div>`;
        body = `
          <div class="stack fade-in">
            ${winner ? `
              <div class="card center stack-sm" style="border:2px solid var(--gold);">
                <div style="font-size:2.1rem;">👑🏆</div>
                <h2 style="margin:0;">Winner: ${winner.avatar || '✨'} ${esc(winner.playerName)} (${winner.score}% Match!)</h2>
                <button class="btn btn-primary btn-sm" id="p-share-recap" style="width:100%;">📸 Download / Share Round Recap Card</button>
                ${wa ? `
                  <div class="winner-why-box" style="width:100%;">
                    <div class="why-title">🏅 Why ${esc(winner.playerName)} Got the Highest Score</div>
                    <div class="xs" style="font-weight:700;color:var(--ink);">${esc(wa.headline)}</div>
                    ${Array.isArray(wa.reasons) && wa.reasons.length ? `
                      <ul>${wa.reasons.map(line => `<li>${esc(line)}</li>`).join('')}</ul>
                    ` : ''}
                  </div>
                ` : ''}
                ${myItem ? `
                  <div class="standing-bar ${myItem.rank === 0 ? 'first' : ''}" style="justify-content:center;width:100%;">
                    <span><strong>Your Standing:</strong> ${myStandingSummary} · ${myItem.score}% Match</span>
                    ${myItem.tieBreakNote ? `<span class="tag tag-gold">${esc(myItem.tieBreakNote)}</span>` : ''}
                  </div>
                  <div class="score-math-box" style="width:100%;text-align:left;">
                    ${myMath.matchLine ? `<div>${myMath.matchLine}</div>` : ''}
                    <div>${myMath.ptsLine}</div>
                  </div>
                ` : ''}
                <p class="xs muted" style="margin:0;">All ${expectedTotal} participants' AI images, prompts &amp; quantified score breakdowns ranked below!</p>
              </div>
            ` : ''}

            <details class="score-guide">
              <summary>
                <span>📊 How Scoring &amp; Standings Work</span>
                <span class="tag tag-gold">Tap to expand ▾</span>
              </summary>
              <div class="guide-grid">
                <div class="guide-item">
                  <strong>1. Match % (0–100%)</strong><br/>
                  ${hasVision
                    ? 'AI Vision compares your generated picture to the original on 5 quantified axes: <strong>Subject (/30)</strong>, <strong>Setting (/20)</strong>, <strong>Props (/20)</strong>, <strong>Style (/15)</strong>, <strong>Palette (/15)</strong> = <strong>88%</strong> + <strong>12%</strong> Prompt Detail.'
                    : 'Grades your prompt against a quantified <strong>100-pt Visual Checklist (65%)</strong> + <strong>Prompt Detail Coverage (35%)</strong> across all 5 visual axes.'}
                </div>
                <div class="guide-item">
                  <strong>2. Leaderboard Points</strong><br/>
                  <strong>Match % × 2</strong> base points, plus Podium Bonuses: <strong>🥇 1st: +100</strong>, <strong>🥈 2nd: +50</strong>, <strong>🥉 3rd: +25</strong>.
                </div>
                <div class="guide-item">
                  <strong>3. Standings &amp; Ties</strong><br/>
                  Ranked highest Match % → lowest. If two players tie on Match %, higher <strong>Prompt Detail %</strong> wins the tie-breaker!
                </div>
              </div>
            </details>

            <div class="card-warm stack-sm">
              <div class="row-between">
                <strong>🎯 Original Target Image</strong>
                <span class="tag tag-gold">${expectedTotal} Participants</span>
              </div>
              ${imgHtml}
              ${payload.originalPrompt ? `<p class="xs muted" style="margin:0;">Secret prompt: <strong>"${esc(payload.originalPrompt)}"</strong></p>` : ''}
            </div>

            <div class="stack-sm">
              <strong class="small">🏆 All Participants Ranked (#1 → #${expectedTotal || items.length}):</strong>
              ${items.length
                ? items.map(r => renderCloneResultCard(r, r.rank, r.playerId === me.id, items, expectedTotal)).join('')
                : `<div class="card center small muted">Loading everyone's AI creations... Tap 🔄 Sync above if needed!</div>`}
              ${expectedTotal > items.length ? `<div class="card-warm center xs muted">⏳ Syncing remaining participants (${items.length}/${expectedTotal})…</div>` : ''}
            </div>

            ${hostCtaCard}
          </div>`;
      } else if (game === 'spotTheBot' && phase === 'submit') {
        body = botAlready ? `
          <div class="card center stack">
            <div style="font-size:3rem;">🤖🔒</div>
            <h2>Answer Submitted!</h2>
            <p class="small muted">Get your finger ready—next up, race to spot the AI Bot!</p>
          </div>` : `
          <div class="card stack">
            <div class="row-between">
              <span class="tag tag-gold">SPOT THE BOT</span>
              <span class="xs muted" id="phone-sub-count">${(payload.submittedIds || []).length} locked in so far</span>
            </div>
            <h3>"${esc(payload.question || '')}"</h3>
            <textarea class="textarea" id="p-bot-in" placeholder="Write your funniest or sneakiest answer...">${esc(botDraft)}</textarea>
            <button class="btn btn-primary btn-lg" id="p-bot-send">🔒 Send Secret Answer</button>
          </div>`;
      } else if (game === 'spotTheBot' && phase === 'reveal') {
        body = `
          <div class="stack">
            <div class="card-warm center small">“${esc(payload.cardText || '')}”</div>
            <button class="controller-buzzer" id="p-slam-bot" ${!payload.canSlam ? 'disabled' : ''}>
              🤖 THAT'S A BOT!
            </button>
          </div>`;
      } else if ((game === 'promptPanic' && phase === 'guess') || (game === 'feastShowdown' && phase === 'trivia')) {
        body = `
          <div class="stack center">
            <p class="small muted">${payload.buzzedName ? `🚨 ${esc(payload.buzzedName)} buzzed in!` : 'Ready? Smash the buzzer as soon as you know!'}</p>
            <button class="controller-buzzer" id="p-buzz" ${payload.buzzedName ? 'disabled' : ''}>
              🚨 BUZZ IN!
            </button>
          </div>`;
      } else if (game === 'turkeyCourt' && phase === 'defend') {
        const cs = payload.contenders || [];
        body = `
          <div class="card stack">
            <span class="tag tag-gold">⚖️ TURKEY COURT JURY</span>
            <h3>${esc(payload.caseTitle || '')}</h3>
            ${!payload.twist ? `<button class="btn btn-danger btn-lg" id="p-twist">⚡ Drop Plot Twist!</button>` : `<div class="twist-banner small">${esc(payload.twist)}</div>`}
            <strong class="small">Vote for Best Defense:</strong>
            <div class="grid-2">
              ${cs.map((c, i) => `<button class="btn btn-primary" data-cvote="${i}">👏 Vote ${c.avatar} ${esc(c.name)}</button>`).join('')}
            </div>
          </div>`;
      } else if (game === 'gobbleBomb' && phase === 'live') {
        const isMe = payload.holderId === me.id;
        body = `
          <div class="card center stack">
            <div style="font-size:3rem;">💣✨</div>
            <h3>${isMe ? 'YOU HAVE THE BOMB!' : `${esc(payload.holderName || 'Someone')} has the bomb!`}</h3>
            ${payload.word ? `<div class="twist-word-big">"${esc(payload.word)}"</div>` : ''}
            <button class="btn btn-danger btn-xl" id="p-pass-bomb">👋 PASS THE BOMB!</button>
          </div>`;
      } else if (game === 'feastShowdown' && phase === 'pitch') {
        body = `
          <div class="card stack">
            <span class="tag tag-gold">📣 PITCH BATTLE VOTE</span>
            <h3>Dish: ${esc(payload.pitchDish || '')}</h3>
            <p class="small muted" style="margin:0;">Tap who made the funniest commercial!</p>
            <div class="buzzer-grid">
              ${(payload.players || []).map(pl => `<button class="buzzer-pad" data-pvote="${pl.id}"><span>${pl.avatar}</span><span>${esc(pl.name)}</span></button>`).join('')}
            </div>
          </div>`;
      } else {
        body = `
          <div class="stack">
            <div class="card center stack" style="padding:32px 18px;">
              <div style="font-size:3rem;">${me.avatar}</div>
              <h2 style="margin:0;">You're Connected!</h2>
              <p class="small muted" style="margin:0;">Look at the main screen—your phone controller will update automatically as soon as the Host starts the round!</p>
            </div>
            <div class="card-warm stack-sm" style="border:1.5px solid var(--gold);">
              <strong class="small">${esc(getActiveTheme().guestCta)}</strong>
              <p class="xs muted" style="margin:0;">Start with a free trial round or unlock a Party Pass from $12.99 — zero app download for guests:</p>
              <a class="btn btn-primary btn-sm" href="${window.location.origin}/?open_pass=1" target="_blank" rel="noopener" style="text-align:center;text-decoration:none;">🎟️ Host Your Own Party — From $12.99 →</a>
              <p class="xs muted" style="margin:2px 0 0;">Want the host link emailed to you + alerts when new seasonal themes drop?</p>
              <form class="row" id="p-waitlist-form" style="gap:6px;">
                <input type="email" class="input" id="p-waitlist-email" placeholder="you@email.com" style="flex:1;min-width:155px;padding:8px 10px;font-size:0.85rem;" required />
                <button type="submit" class="btn btn-sm">📩 Email Me Link</button>
              </form>
              <div class="row-between" style="gap:6px;">
                <span class="xs muted" id="p-waitlist-msg"><strong>promptclone.party</strong></span>
                <button type="button" class="btn btn-sm" id="p-share-app">🔗 Share Link</button>
              </div>
            </div>
          </div>`;
      }

      app.innerHTML = `
        <div class="controller-shell stack">
          <div class="row-between">
            <span class="player-chip">${me.avatar} ${esc(me.name)} <span class="pts" id="phone-score-pts">${myScore} pts</span></span>
            <div class="row" style="gap:6px;">
              <button class="btn btn-sm" id="p-sync-btn" title="Sync latest game state" style="min-height:30px;padding:4px 9px;font-size:0.78rem;">🔄 Sync</button>
              <span class="tag mono"><span id="p-conn-dot">${RoomSync.isConnected() ? '🟢' : '🟡'}</span> ROOM ${esc(roomCode)}</span>
            </div>
          </div>
          ${body}
        </div>`;

      const syncBtn = document.getElementById('p-sync-btn');
      if (syncBtn) syncBtn.onclick = () => {
        SoundFX.pop();
        RoomSync.pollNow(true);
        setTimeout(() => {
          if (me) RoomSync.send({ type: 'JOIN', playerId: me.id, name: me.name, ageGroup: me.ageGroup, avatar: me.avatar });
          RoomSync.send({ type: 'SYNC_REQ', playerId: me?.id || '' });
        }, 450);
      };

      const pShareRecap = document.getElementById('p-share-recap');
      if (pShareRecap && game === 'promptClone' && phase === 'results') {
        pShareRecap.onclick = async () => {
          SoundFX.pop();
          pShareRecap.textContent = '⏳ Creating Recap Card…';
          const items = cloneResultItems;
          const w = items[0] || null;
          const wild = items.length > 1 ? items[items.length - 1] : null;
          const targetKey = payload.roundId ? `target_${payload.roundId}` : '';
          const ch = GAME_DATA.promptClone.challenges.find(c => (payload.challengeId && c.id === payload.challengeId) || (payload.title && c.title === payload.title));
          const targetSrc = (targetKey && receivedImages[targetKey]) || payload.asset || ch?.asset || cachedTargetDataUrl;
          await shareRoundRecap({
            title: payload.title || 'PromptClone Showdown',
            targetSrc,
            winner: w ? { name: w.playerName, avatar: w.avatar, score: w.score, prompt: w.prompt, imgSrc: (w.imgKey && receivedImages[w.imgKey]) || w.imgUrl || getLocalArt(w.prompt) } : null,
            wild: wild ? { name: wild.playerName, avatar: wild.avatar, score: wild.score, prompt: wild.prompt, imgSrc: (wild.imgKey && receivedImages[wild.imgKey]) || wild.imgUrl || getLocalArt(wild.prompt), label: items.length > 2 ? '😂 WILDEST REMIX' : '🥈 RUNNER-UP' } : null,
            totalPlayers: Math.max(items.length, Number(payload.totalResults) || 0),
          });
          pShareRecap.textContent = '✅ Recap Ready!';
          setTimeout(() => { pShareRecap.textContent = '📸 Download / Share Round Recap Card'; }, 2400);
        };
      }
      const pWlForm = document.getElementById('p-waitlist-form');
      if (pWlForm) {
        pWlForm.onsubmit = async (e) => {
          e.preventDefault();
          const emailIn = document.getElementById('p-waitlist-email');
          const msgEl = document.getElementById('p-waitlist-msg');
          const res = await submitWaitlistEmail(emailIn?.value, me?.name || '');
          SoundFX.ding();
          if (msgEl) {
            msgEl.style.color = res.ok ? 'var(--sage)' : 'var(--cranberry)';
            msgEl.textContent = res.msg;
          }
          if (res.ok && emailIn) emailIn.value = '';
        };
      }
      const pShareApp = document.getElementById('p-share-app');
      if (pShareApp) {
        pShareApp.onclick = async () => {
          SoundFX.pop();
          const shareUrl = window.location.origin + window.location.pathname;
          if (navigator.share) {
            try {
              await navigator.share({
                title: 'PromptClone — AI Reverse-Prompt Party Game',
                text: 'We just played PromptClone! Everyone scans a QR code and races to reverse-prompt AI pictures — hilarious for house parties, game nights & office mixers!',
                url: shareUrl,
              });
              return;
            } catch (_) {}
          }
          try { await navigator.clipboard.writeText(shareUrl); } catch (_) {}
          pShareApp.textContent = '✅ Link Copied!';
          setTimeout(() => { pShareApp.textContent = '🔗 Share Link'; }, 2200);
        };
      }

      if (game === 'promptClone' && phase === 'writing') syncPhoneCountdown(payload);
      else stopPhoneCountdown();

      // Bind dynamic phone controller actions
      const pCloneEdit = document.getElementById('p-clone-edit');
      if (pCloneEdit) {
        pCloneEdit.onclick = () => {
          SoundFX.pop();
          editingLockedClone = true;
          shortLockWarn = false;
          cloneDraft = mySubmittedClonePrompt || cloneDraft || '';
          lastViewKey = '';
          renderPhone();
        };
      }
      const pCloneResend = document.getElementById('p-clone-resend');
      if (pCloneResend) {
        pCloneResend.onclick = () => {
          SoundFX.pop();
          pCloneResend.textContent = '📡 Reconnecting…';
          const textToSend = (mySubmittedClonePrompt || cloneDraft || '').trim();
          if (RoomSync.reconnectNow) RoomSync.reconnectNow();
          if (textToSend) {
            setTimeout(() => sendCloneSubmissionNow(textToSend, false), 700);
          }
        };
      }
      const pCloneIn = document.getElementById('p-clone-in');
      if (pCloneIn) {
        const warnEl = document.getElementById('p-clone-warn');
        const sendBtn = document.getElementById('p-clone-send');
        pCloneIn.oninput = (e) => {
          cloneDraft = e.target.value;
          if (shortLockWarn) {
            shortLockWarn = false;
            if (warnEl) warnEl.style.display = 'none';
            if (sendBtn) sendBtn.textContent = editingLockedClone ? '🔒 Save & Update My Prompt!' : '🔒 Lock In My Prompt!';
          }
          scheduleCloneDraftSync(cloneDraft);
        };
        app.querySelectorAll('[data-pchip]').forEach(ch => {
          ch.onclick = () => {
            pCloneIn.value = (pCloneIn.value.trim() ? pCloneIn.value.trim() + ' ' : '') + ch.dataset.pchip;
            cloneDraft = pCloneIn.value;
            scheduleCloneDraftSync(cloneDraft);
          };
        });
        sendBtn.onclick = () => {
          const val = pCloneIn.value.trim();
          if (!val) {
            if (warnEl) {
              warnEl.textContent = '✍️ Type a few words describing the picture first!';
              warnEl.style.display = 'block';
            }
            return;
          }
          const wordCount = val.split(/\s+/).filter(Boolean).length;
          // Accidental lock-in protection: require 2nd tap if prompt is very short (< 4 words)!
          if (wordCount < 4 && !shortLockWarn) {
            shortLockWarn = true;
            SoundFX.pop();
            if (warnEl) {
              warnEl.textContent = `⚠️ Only ${wordCount} word${wordCount === 1 ? '' : 's'} so far — short prompts score much lower! Keep typing, or tap again to lock in anyway.`;
              warnEl.style.display = 'block';
            }
            sendBtn.textContent = `🔒 Lock In Anyway (${wordCount} word${wordCount === 1 ? '' : 's'})`;
            return;
          }
          SoundFX.ding();
          lockInClonePromptGuaranteed(cloneRoundKey, val, false);
          renderPhone();
        };
      }
      const pBotIn = document.getElementById('p-bot-in');
      if (pBotIn) {
        pBotIn.oninput = (e) => { botDraft = e.target.value; };
      }
      const pBotSend = document.getElementById('p-bot-send');
      if (pBotSend) {
        pBotSend.onclick = () => {
          const val = document.getElementById('p-bot-in').value.trim();
          if (!val) return;
          submittedKey = botRoundKey;
          botDraft = '';
          SoundFX.ding();
          RoomSync.send({
            type: 'ACTION',
            playerId: me.id,
            playerName: me.name,
            avatar: me.avatar,
            ageGroup: me.ageGroup,
            action: 'SUBMIT_BOT_ANSWER',
            value: val,
          });
          renderPhone();
        };
      }
      const pSlam = document.getElementById('p-slam-bot');
      if (pSlam) pSlam.onclick = () => {
        SoundFX.buzzer();
        RoomSync.send({ type: 'ACTION', playerId: me.id, action: 'SLAM_BOT', value: true });
      };
      const pBuzz = document.getElementById('p-buzz');
      if (pBuzz) pBuzz.onclick = () => {
        SoundFX.buzzer();
        RoomSync.send({ type: 'ACTION', playerId: me.id, action: 'BUZZ', value: true });
      };
      const pTwist = document.getElementById('p-twist');
      if (pTwist) pTwist.onclick = () => {
        SoundFX.gavel();
        RoomSync.send({ type: 'ACTION', playerId: me.id, action: 'COURT_TWIST', value: true });
      };
      app.querySelectorAll('[data-cvote]').forEach(b => {
        b.onclick = () => {
          SoundFX.pop();
          RoomSync.send({ type: 'ACTION', playerId: me.id, action: 'COURT_VOTE', value: Number(b.dataset.cvote) });
          b.textContent = '✅ Voted!';
        };
      });
      const pPass = document.getElementById('p-pass-bomb');
      if (pPass) pPass.onclick = () => {
        SoundFX.pop();
        RoomSync.send({ type: 'ACTION', playerId: me.id, action: 'PASS_BOMB', value: '' });
      };
      app.querySelectorAll('[data-pvote]').forEach(b => {
        b.onclick = () => {
          SoundFX.pop();
          RoomSync.send({ type: 'ACTION', playerId: me.id, action: 'PITCH_VOTE', value: b.dataset.pvote });
          b.classList.add('buzzed');
        };
      });
    }

    renderPhone();
  }

  // ---- Boot Host or Phone Controller ----
  async function init() {
    const bootTheme = applyActiveTheme();
    await RoomSync.detectTransport();
    const params = new URLSearchParams(window.location.search);
    if (params.get('join') === '1' && params.get('room')) {
      runPhoneController(params.get('room').toUpperCase());
      return;
    }

    let savedRoom = '';
    try { savedRoom = localStorage.getItem(STORAGE_ROOM) || ''; } catch (_) {}
    const code = savedRoom || RoomSync.genCode(4);
    try { localStorage.setItem(STORAGE_ROOM, code); } catch (_) {}
    RoomSync.connect(code);

    let joinSyncTimer = null;
    RoomSync.onStatus((ok) => {
      if (ok) broadcastHostState(lastHostBroadcast.game, lastHostBroadcast.phase, lastHostBroadcast.payload);
    });
    RoomSync.onMessage((msg) => {
      if (msg.type === 'JOIN' && msg.name) {
        addPlayer({ id: msg.playerId || msg.id, name: msg.name, ageGroup: msg.ageGroup || 'adult', avatar: msg.avatar, remote: true });
        SoundFX.ding();
        // Coalesce JOIN replies so 10 phones scanning QR together trigger 1 clean retained HOST_STATE broadcast!
        if (!joinSyncTimer) {
          joinSyncTimer = setTimeout(() => {
            joinSyncTimer = null;
            broadcastHostState(lastHostBroadcast.game, lastHostBroadcast.phase, lastHostBroadcast.payload);
          }, 220);
        }
        if (!currentGameKey) renderHub();
        else if (currentGame && currentGame.render) currentGame.render();
        // Live-refresh QR modal if currently open so Host sees guests pop in immediately
        if (document.getElementById('qr-copy')) openQRModal();
      } else if (msg.type === 'SYNC_REQ') {
        if (!joinSyncTimer) {
          joinSyncTimer = setTimeout(() => {
            joinSyncTimer = null;
            broadcastHostState(lastHostBroadcast.game, lastHostBroadcast.phase, lastHostBroadcast.payload);
            if (currentGame && currentGame.onPhoneAction) currentGame.onPhoneAction(msg);
          }, 180);
        }
      } else if (msg.type === 'WAITLIST_LEAD' && msg.email) {
        try {
          const leads = JSON.parse(localStorage.getItem('pc26_host_leads') || '[]');
          if (!leads.some(l => l.email === msg.email)) {
            leads.push({ email: msg.email, name: msg.name || '', ts: Date.now() });
            localStorage.setItem('pc26_host_leads', JSON.stringify(leads));
          }
        } catch (_) {}
      } else if (msg.type === 'ACTION' && currentGame && currentGame.onPhoneAction) {
        currentGame.onPhoneAction(msg);
      }
    });

    // Render Host Shell
    const wInfo = RoomSync.getWorkerInfo ? RoomSync.getWorkerInfo() : null;
    const showPassBtn = !!(wInfo && (wInfo.managedAI || wInfo.stripeEnabled));
    const app = document.getElementById('app');
    app.innerHTML = `
      <div class="app-shell">
        <header class="topbar">
          <button class="brand-btn" id="btn-home" title="PromptClone Home">
            <span id="brand-emoji" style="font-size:1.4rem;">${esc(bootTheme.emoji)}</span>
            <span class="brand-title">PromptClone</span>
            <span class="tag tag-gold" style="font-size:0.72rem;padding:2px 7px;margin-left:2px;">promptclone.party</span>
          </button>
          <div class="topbar-actions">
            <button class="icon-pill qr-pill" id="btn-qr">📱 QR · ${esc(code)}</button>
            ${showPassBtn ? `<button class="icon-pill" id="btn-pass" title="Party Pass & AI Credits" style="border-color:var(--gold);font-weight:700;">🎟️ Pass</button>` : ''}
            <button class="icon-pill" id="btn-guide" title="How to Play & Setup">📖 Guide</button>
            <button class="icon-pill" id="btn-leaderboard">🏆 Scores</button>
            <button class="icon-pill" id="btn-voice" title="Toggle AI Voice Host">🗣️ Voice</button>
            <button class="icon-pill" id="btn-sound" title="Mute Sound Effects">🔊</button>
            <button class="icon-pill" id="btn-ai" title="Host Settings">⚙️</button>
          </div>
        </header>
        <nav id="game-nav" class="row-between" style="display:none;margin-bottom:14px;padding:8px 12px;background:var(--surface);border:1px solid var(--border);border-radius:12px;"></nav>
        <main id="stage"></main>
      </div>
      <div id="modal-root"></div>`;

    document.getElementById('btn-home').onclick = () => { SoundFX.pop(); requestReturnHome(); };
    document.getElementById('btn-qr').onclick = openQRModal;
    const btnPass = document.getElementById('btn-pass');
    if (btnPass) btnPass.onclick = () => { SoundFX.pop(); openPassModal(); };
    document.getElementById('btn-guide').onclick = openGuideModal;
    document.getElementById('btn-leaderboard').onclick = openLeaderboardModal;
    document.getElementById('btn-ai').onclick = openSettingsModal;
    document.getElementById('btn-voice').onclick = () => {
      const on = SoundFX.toggleVoice();
      document.getElementById('btn-voice').textContent = on ? '🗣️ Voice' : '🤫 Voice Off';
    };
    document.getElementById('btn-sound').onclick = () => {
      const muted = SoundFX.toggleMute();
      document.getElementById('btn-sound').textContent = muted ? '🔇' : '🔊';
    };

    try { window.history.replaceState({ view: 'hub' }, '', window.location.pathname + window.location.search); } catch (_) {}
    window.addEventListener('popstate', (ev) => {
      if (currentGameKey) {
        requestReturnHome(true);
      } else if (ev.state && ev.state.view === 'game' && ev.state.key) {
        openGame(ev.state.key, { skipPush: true });
      }
    });

    updateTopbar();
    renderHub();

    if (showPassBtn) {
      refreshPassPill();
      const passSession = params.get('pass_session');
      if (passSession) {
        let claimed = { ok: false };
        for (let attempt = 0; attempt < 6 && !claimed.ok; attempt++) {
          if (attempt) await new Promise(r => setTimeout(r, 1500));
          claimed = await LiveAI.claimPassSession(passSession);
        }
        if (claimed.ok) {
          try { window.history.replaceState({ view: 'hub' }, '', window.location.pathname); } catch (_) {}
          trackEvent('purchase', { transaction_id: passSession, tier: claimed.pass?.tier || 'paid', currency: 'USD' });
          SoundFX.fanfare();
          refreshPassPill();
          openPassModal(claimed.pass);
        } else {
          // Keep ?pass_session in the URL so a simple refresh retries the claim.
          await openPassModal();
          const err = document.getElementById('pass-err');
          if (err) err.textContent = '⏳ Payment is still confirming with Stripe — refresh this page in a few seconds to activate your pass.';
        }
      } else if (params.get('checkout') === 'cancelled') {
        try { window.history.replaceState({ view: 'hub' }, '', window.location.pathname); } catch (_) {}
        openPassModal();
      } else if (params.get('open_pass') === '1') {
        try { window.history.replaceState({ view: 'hub' }, '', window.location.pathname); } catch (_) {}
        openPassModal();
      } else if (params.get('open_support') === '1') {
        try { window.history.replaceState({ view: 'hub' }, '', window.location.pathname); } catch (_) {}
        openSupportModal(false);
      }
    } else if (params.get('open_support') === '1') {
      try { window.history.replaceState({ view: 'hub' }, '', window.location.pathname); } catch (_) {}
      openSupportModal(false);
    }
  }

  const publicApi = {
    getPlayers, addPlayer, removePlayer, addScore,
    getStage, broadcastHostState, openQRModal, openGuideModal, openSettingsModal, openPassModal, openSupportModal, openSupportAdminModal, refreshPassPill, openGame,
    shareRoundRecap, getActiveTheme, getCalendarThemeId, setThemeOverride, SEASONAL_THEMES,
  };

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
    else init();
  }

  return publicApi;
})();
