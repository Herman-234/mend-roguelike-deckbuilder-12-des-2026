// The pantry: 24 recipe cards, 8 relics, 4 potions, 12 hungry spirits.
// Effects are data, not code — world.js reads fx and applies it, so the
// dossier outline shows the whole menu at a glance.
//
// fx keys: dmg, hits, all (hit every spirit), block, draw, heat, burn,
// vuln (takes +50% damage), weak (deals -25%), str (your +damage),
// heal, exhaust (card leaves the fight), power (stays in play).

export const CARDS = [
  // --- starter recipes (your opening deck) ---
  { id: 'chop', name: 'Ember Chop', cost: 1, type: 'attack', rarity: 'starter', icon: '🔪',
    text: 'Deal 7 damage.', fx: { dmg: 7 }, up: { dmg: 10 } },
  { id: 'lid', name: 'Wok Lid', cost: 1, type: 'skill', rarity: 'starter', icon: '🛡️',
    text: 'Gain 6 Block.', fx: { block: 6 }, up: { block: 9 } },
  { id: 'chili', name: 'Chili Toss', cost: 0, type: 'attack', rarity: 'starter', icon: '🌶️',
    text: 'Deal 3 damage. Apply 2 Burn.', fx: { dmg: 3, burn: 2 }, up: { dmg: 4, burn: 3 } },
  { id: 'broth', name: 'Clear Broth', cost: 1, type: 'skill', rarity: 'starter', icon: '🍵',
    text: 'Draw 2 cards.', fx: { draw: 2 }, up: { draw: 3 } },
  // --- common ---
  { id: 'skewer', name: 'Skewer Jab', cost: 1, type: 'attack', rarity: 'common', icon: '🍢',
    text: 'Deal 4 damage twice.', fx: { dmg: 4, hits: 2 }, up: { dmg: 5 } },
  { id: 'garlic', name: 'Garlic Guard', cost: 1, type: 'skill', rarity: 'common', icon: '🧄',
    text: 'Gain 7 Block.', fx: { block: 7 }, up: { block: 10 } },
  { id: 'pepper', name: 'Pepper Rain', cost: 1, type: 'attack', rarity: 'common', icon: '🫑',
    text: 'Deal 4 damage to ALL spirits.', fx: { dmg: 4, all: true }, up: { dmg: 6 } },
  { id: 'taste', name: 'Taste Test', cost: 0, type: 'skill', rarity: 'common', icon: '🥄',
    text: 'Draw 2 cards. Exhaust.', fx: { draw: 2, exhaust: true }, up: { draw: 3 } },
  { id: 'season', name: 'House Seasoning', cost: 1, type: 'power', rarity: 'common', icon: '🧂',
    text: 'Power: gain 1 Strength.', fx: { str: 1, power: true }, up: { str: 2 } },
  { id: 'coal', name: 'Coal Kick', cost: 2, type: 'attack', rarity: 'common', icon: '🦶',
    text: 'Deal 12 damage.', fx: { dmg: 12 }, up: { dmg: 16 } },
  { id: 'splash', name: 'Broth Splash', cost: 1, type: 'skill', rarity: 'common', icon: '🍲',
    text: 'Heal 4. Gain 4 Block.', fx: { heal: 4, block: 4 }, up: { heal: 6, block: 6 } },
  { id: 'knife', name: 'Knife Work', cost: 1, type: 'attack', rarity: 'common', icon: '🗡️',
    text: 'Deal 7 damage. Draw 1 card.', fx: { dmg: 7, draw: 1 }, up: { dmg: 9, draw: 2 } },
  // --- uncommon ---
  { id: 'wok', name: 'Volcano Wok', cost: 2, type: 'attack', rarity: 'uncommon', icon: '🌋',
    text: 'Deal 9 damage to ALL. Apply 3 Burn to ALL.', fx: { dmg: 9, all: true, burn: 3 }, up: { dmg: 12, burn: 4 } },
  { id: 'smoke', name: 'Smoke Screen', cost: 1, type: 'skill', rarity: 'uncommon', icon: '💨',
    text: 'Gain 8 Block. Apply 2 Weak to ALL.', fx: { block: 8, weak: 2, all: true }, up: { block: 11, weak: 3 } },
  { id: 'second', name: 'Second Serving', cost: 1, type: 'skill', rarity: 'uncommon', icon: '🍚',
    text: 'Draw 3 cards.', fx: { draw: 3 }, up: { draw: 4 } },
  { id: 'skillet', name: 'Iron Skillet', cost: 2, type: 'attack', rarity: 'uncommon', icon: '🍳',
    text: 'Deal 14 damage. Apply 2 Vulnerable.', fx: { dmg: 14, vuln: 2 }, up: { dmg: 18, vuln: 3 } },
  { id: 'pickle', name: 'Pickle Jar', cost: 1, type: 'skill', rarity: 'uncommon', icon: '🥒',
    text: 'Apply 2 Weak and 2 Vulnerable.', fx: { weak: 2, vuln: 2 }, up: { weak: 3, vuln: 3 } },
  { id: 'prep', name: 'Feast Prep', cost: 2, type: 'power', rarity: 'uncommon', icon: '📋',
    text: 'Power: +1 Heat every turn.', fx: { heatPerTurn: 1, power: true }, up: { cost: 1 } },
  { id: 'boil', name: 'Rolling Boil', cost: 1, type: 'attack', rarity: 'uncommon', icon: '♨️',
    text: 'Apply 5 Burn.', fx: { burn: 5 }, up: { burn: 7 } },
  // --- rare ---
  { id: 'feast', name: 'Crater Feast', cost: 3, type: 'attack', rarity: 'rare', icon: '🍖',
    text: 'Deal 16 damage to ALL. Heal 6.', fx: { dmg: 16, all: true, heal: 6 }, up: { dmg: 20, heal: 8 } },
  { id: 'dragon', name: 'Dragon Chili', cost: 2, type: 'attack', rarity: 'rare', icon: '🐉',
    text: 'Apply 8 Burn to ALL spirits.', fx: { burn: 8, all: true }, up: { burn: 11 } },
  { id: 'ladle', name: 'Golden Ladle', cost: 2, type: 'power', rarity: 'rare', icon: '✨',
    text: 'Power: draw 1 extra card every turn.', fx: { drawPerTurn: 1, power: true }, up: { cost: 1 } },
  { id: 'bell', name: 'Last Supper Bell', cost: 3, type: 'attack', rarity: 'rare', icon: '🔔',
    text: 'Deal 24 damage. Exhaust.', fx: { dmg: 24, exhaust: true }, up: { dmg: 32 } },
  { id: 'phoenix', name: 'Phoenix Broth', cost: 2, type: 'skill', rarity: 'rare', icon: '🔥',
    text: 'Heal 12. Gain 10 Block. Exhaust.', fx: { heal: 12, block: 10, exhaust: true }, up: { heal: 16, block: 14 } },
];

export const CARD_BY_ID = Object.fromEntries(CARDS.map((c) => [c.id, c]));
export const REWARD_POOL = CARDS.filter((c) => c.rarity !== 'starter');

export const RELICS = [
  { id: 'mitt', name: 'Ember Mitt', icon: '🧤', text: '+1 Heat on turn 1 of each fight.' },
  { id: 'salt', name: 'Salt Pouch', icon: '🧂', text: 'Heal 3 after every fight.' },
  { id: 'trivet', name: 'Iron Trivet', icon: '⚙️', text: 'Start each fight with 4 Block.' },
  { id: 'spoon', name: 'Lucky Spoon', icon: '🥄', text: '+50% gold from fights.' },
  { id: 'charm', name: 'Chili Charm', icon: '🌶️', text: 'Your Burn applies +1 extra stack.' },
  { id: 'steamer', name: 'Bamboo Steamer', icon: '🧺', text: 'Draw 2 extra cards on turn 1.' },
  { id: 'amulet', name: 'Ash Amulet', icon: '📿', text: 'All spirits start Vulnerable.' },
  { id: 'map', name: 'Crater Map', icon: '🗺️', text: 'Shop prices are 25% lower.' },
];

export const POTIONS = [
  { id: 'sauce', name: 'Hot Sauce', icon: '🧴', text: 'Deal 10 damage to a spirit.', fx: { dmg: 10 } },
  { id: 'coconut', name: 'Coconut Water', icon: '🥥', text: 'Heal 10.', fx: { heal: 10 } },
  { id: 'ginger', name: 'Ginger Shot', icon: '🫚', text: 'Gain 2 Heat.', fx: { heat: 2 } },
  { id: 'smokebomb', name: 'Smoke Bomb', icon: '💣', text: 'Gain 12 Block.', fx: { block: 12 } },
];

// Intent kinds: atk (hit you), def (gain block), buff (+strength),
// weak (you deal less), burn (you take burn stacks).
export const SPIRITS = [
  { id: 'imp', name: 'Ash Imp', kind: 'imp', hp: [20, 26], color: '#e2603c', tier: 1,
    line: 'It licks the ladle and grins with soot teeth.',
    pattern: [{ k: 'atk', v: 5 }, { k: 'atk', v: 6 }, { k: 'def', v: 5 }] },
  { id: 'crab', name: 'Coal Crab', kind: 'crab', hp: [26, 32], color: '#c94f38', tier: 1,
    line: 'Its shell is a stove that never cools.',
    pattern: [{ k: 'def', v: 7 }, { k: 'atk', v: 7 }, { k: 'atk', v: 5 }] },
  { id: 'bat', name: 'Smoke Bat', kind: 'bat', hp: [17, 22], color: '#8a6bb8', tier: 1,
    line: 'It flaps ash into every open pot.',
    pattern: [{ k: 'atk', v: 4 }, { k: 'weak', v: 1 }, { k: 'atk', v: 6 }] },
  { id: 'slug', name: 'Lava Slug', kind: 'slug', hp: [28, 35], color: '#ff8c42', tier: 1,
    line: 'Slow, glowing, and always in the way.',
    pattern: [{ k: 'atk', v: 7 }, { k: 'def', v: 5 }, { k: 'atk', v: 8 }] },
  { id: 'pixie', name: 'Pepper Pixie', kind: 'pixie', hp: [19, 24], color: '#57a773', tier: 2,
    line: 'She seasons first and asks questions never.',
    pattern: [{ k: 'burn', v: 2 }, { k: 'atk', v: 5 }, { k: 'buff', v: 1 }] },
  { id: 'snake', name: 'Sulfur Snake', kind: 'snake', hp: [30, 37], color: '#d9b23a', tier: 2,
    line: 'It coils around the spice rack, waiting.',
    pattern: [{ k: 'atk', v: 7 }, { k: 'atk', v: 8 }, { k: 'weak', v: 1 }] },
  { id: 'fox', name: 'Ember Fox', kind: 'fox', hp: [32, 39], color: '#f2762e', tier: 2,
    line: 'Nine tails, each one a lit match.',
    pattern: [{ k: 'atk', v: 6 }, { k: 'atk', v: 6 }, { k: 'buff', v: 2 }, { k: 'atk', v: 9 }] },
  { id: 'boar', name: 'Obsidian Boar', kind: 'boar', hp: [34, 41], color: '#5a4a6b', tier: 2,
    line: 'Glass tusks, a temper like fresh lava.',
    pattern: [{ k: 'atk', v: 10 }, { k: 'def', v: 8 }, { k: 'atk', v: 8 }] },
  { id: 'wraith', name: 'Steam Wraith', kind: 'wraith', hp: [34, 41], color: '#9fd8d2', tier: 3,
    line: 'It rises from every lid you lift.',
    pattern: [{ k: 'weak', v: 1 }, { k: 'atk', v: 9 }, { k: 'def', v: 10 }] },
  { id: 'turtle', name: 'Magma Turtle', kind: 'turtle', hp: [58, 70], color: '#b8572e', tier: 3, elite: true,
    line: 'An island that decided to be hungry.',
    pattern: [{ k: 'def', v: 12 }, { k: 'atk', v: 11 }, { k: 'burn', v: 2 }, { k: 'atk', v: 13 }] },
  { id: 'warlord', name: 'Ash Warlord', kind: 'warlord', hp: [64, 76], color: '#7a2e3a', tier: 3, elite: true,
    line: 'He collects tolls in teeth and recipes.',
    pattern: [{ k: 'buff', v: 2 }, { k: 'atk', v: 12 }, { k: 'atk', v: 9 }, { k: 'def', v: 10 }] },
  { id: 'chef', name: 'The Crater Chef', kind: 'chef', hp: [132, 132], color: '#f6c453', tier: 4, boss: true,
    line: 'He has cooked a thousand feasts. Yours is the last course.',
    pattern: [{ k: 'atk', v: 12 }, { k: 'burn', v: 3 }, { k: 'def', v: 14 }, { k: 'buff', v: 2 }, { k: 'atk', v: 16 }] },
];

export const SPIRIT_BY_ID = Object.fromEntries(SPIRITS.map((s) => [s.id, s]));
