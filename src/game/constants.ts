/** Real-time playback rate. Below 1 so the brawl is easier to follow; game logic still runs in game seconds. */
export const GAME_SPEED = 0.95;

export const WORLD_W = 960;
export const WORLD_H = 540;
export const GROUND_Y = 452;
export const ARENA_MIN = 40;
export const ARENA_MAX = 920;
export const STEP = 1 / 60;

export const FIGHTER = {
  maxHp: 150,
  speed: 175,
  bodyW: 36,
  bodyH: 96,
  punchRange: 58,
  punchDamage: 5,
  punchCooldown: 0.5,
  punchHitAt: 0.11,
  punchDuration: 0.24,
  knockback: 240,
  hurtTime: 0.22,
  throwReleaseAt: 0.16,
  throwDuration: 0.32,
  dodgeTime: 0.22,
  /** Invulnerable for this long at the start of a dodge. */
  dodgeInvuln: 0.2,
  dodgeCooldown: 0.8,
  dodgeSpeed: 540,
  /** Seconds of holding throw to reach full charge. */
  chargeTime: 0.8,
  /** Walking up and down the street (W/S). */
  laneSpeed: 95,
  minDepth: -26,
  maxDepth: 28,
} as const;

export const PALETTE = {
  ink: '#1A1A1A',
  paper: '#FFF8E7',
  yellow: '#FFD23F',
  red: '#EE4266',
  teal: '#3BCEAC',
  purple: '#540D6E',
  blue: '#3A86FF',
  orange: '#FF8C42',
  green: '#0EAD69',
} as const;

export const DISPLAY_FONT = "Impact, 'Arial Black', 'Haettenschweiler', 'Franklin Gothic Heavy', sans-serif";
export const BODY_FONT = "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif";

export const ITEMS = ['vada pav', 'cutting chai', 'phone', 'samosa', 'ice gola'] as const;
export type Item = (typeof ITEMS)[number];

/** Opening lines from the one who got bumped. `{item}` is the dropped item. */
export const CHALLENGE_LINES = [
  'Oye! Dekh ke nahi chal sakta?',
  'Abey! Aankhein ghar pe chhod aaya kya?',
  'Kya re? Dhakka kyu mara?',
  'Road tere baap ka hai kya?',
  'Oye hero! Itna attitude?',
  'Kandha takraya hai. Sorry bol!',
  'Arey! Mera {item} gira diya!',
  'Tu jaanta nahi main kaun hoon?',
  'Chal nikal, side de!',
  'Oye! Seedha chal na!',
  'Kya dekh raha hai? Haan?',
  'Itni jaldi kya hai? Train pakadni hai?',
] as const;

/** Replies from the one who did the bumping. */
export const REPLY_LINES = [
  'Tu dekh ke chal, hero!',
  'Toh? Kya karega?',
  'Zyada bol raha hai tu!',
  'Side tu de na!',
  'Bulaun kya apne bhaiyon ko?',
  'Abey ja na!',
  'Sorry? Sapne mein!',
  'Tera {item} tha? Achha hua!',
  'Aaja phir, dekh lete hain!',
  'Ek dunga na, seedha ghar pahunchega!',
] as const;

export const NAMES_A = ['Pappu', 'Bunty', 'Golu', 'Chintu', 'Sonu'] as const;
export const NAMES_B = ['Monty', 'Raju', 'Tinku', 'Bablu', 'Lucky'] as const;

export const HIT_WORDS = ['DHISHOOM!', 'THAK!', 'DHAM!', 'PAKAD!', 'DHADAM!'] as const;
