// Ember Kitchen — the run itself: map of 15 rooms, turn-based card combat
// against spirits with declared intents, rewards, shop, rest, events.
// Pure logic, no DOM: render.js paints state, input.js calls these actions.

import { TUNING } from './config.js';
import { CARD_BY_ID, REWARD_POOL, RELICS, POTIONS, SPIRITS, SPIRIT_BY_ID } from './cards.js';

let uidSeq = 1;
export function makeCard(id, up = false) {
  return { uid: uidSeq++, id, up };
}

export function cardDef(inst) {
  return CARD_BY_ID[inst.id];
}

export function cardFx(inst) {
  const def = cardDef(inst);
  return inst.up ? { ...def.fx, ...(def.up || {}) } : { ...def.fx };
}

export function cardCost(inst) {
  const def = cardDef(inst);
  if (inst.up && def.up && def.up.cost !== undefined) return def.up.cost;
  return def.cost;
}

export function cardName(inst) {
  return cardDef(inst).name + (inst.up ? '+' : '');
}

export function needsTarget(inst) {
  const fx = cardFx(inst);
  if (fx.all) return false;
  return Boolean(fx.dmg || fx.burn || fx.weak || fx.vuln);
}

// ---------- map: camp, four climbing rows of three, a rest ledge, the crater
const ROW_TYPES = [
  ['camp'],
  ['battle', 'battle', 'battle'],
  ['battle', 'event', 'battle'],
  ['battle', 'shop', 'elite'],
  ['treasure', 'battle', 'rest'],
  ['rest'],
  ['boss'],
];

export function buildMap(rng) {
  const rows = ROW_TYPES.map((types, r) =>
    types.map((type, c) => ({
      id: r + '-' + c, row: r, col: c, type,
      cols: types.length, next: [], done: false,
    })));
  // Shuffle the middle rows' flavours so each seed climbs differently,
  // but keep row 1 gentle: plain battles while your deck is still starter.
  for (let r = 2; r <= 4; r++) {
    const types = rng.shuffle(rows[r].map((n) => n.type));
    rows[r].forEach((n, i) => { n.type = types[i]; });
  }
  for (let r = 0; r < rows.length - 1; r++) {
    const cur = rows[r];
    const nxt = rows[r + 1];
    for (const node of cur) {
      if (nxt.length === 1) { node.next = [nxt[0].id]; continue; }
      if (cur.length === 1) { node.next = nxt.map((n) => n.id); continue; }
      const targets = new Set([node.col]);
      if (node.col > 0 && rng.chance(0.55)) targets.add(node.col - 1);
      if (node.col < nxt.length - 1 && rng.chance(0.55)) targets.add(node.col + 1);
      node.next = [...targets].sort().map((c) => nxt[c].id);
    }
    // Every room above must be reachable from somewhere below.
    for (const node of nxt) {
      if (!cur.some((p) => p.next.includes(node.id))) {
        const parent = cur[Math.min(node.col, cur.length - 1)];
        parent.next.push(node.id);
        parent.next.sort();
      }
    }
  }
  const byId = {};
  for (const row of rows) for (const n of row) byId[n.id] = n;
  return { rows, byId };
}

export function createRun(rng, seed) {
  const deck = [
    ...Array.from({ length: 4 }, () => makeCard('chop')),
    ...Array.from({ length: 4 }, () => makeCard('lid')),
    makeCard('chili'),
    makeCard('broth'),
  ];
  return {
    seed,
    screen: 'title', // title | map | battle | reward | shop | rest | event | treasure | over
    map: buildMap(rng),
    at: '0-0',
    hp: TUNING.playerHp,
    maxHp: TUNING.playerHp,
    gold: TUNING.startGold,
    deck,
    relics: [],
    potions: [POTIONS[0]],
    floor: 0,
    roomsDone: 0,
    kills: 0,
    cardsPlayed: 0,
    battle: null,
    reward: null,
    shop: null,
    event: null,
    restMode: null,
    overlay: null, // 'deck' | 'help' | 'map'
    selected: null, // hand index awaiting a target
    log: ['The crater feast is tonight. Climb, cook, survive.'],
    floaters: [],
    shake: 0,
    won: false,
    message: '',
  };
}

function say(state, line) {
  state.log.push(line);
  if (state.log.length > 6) state.log.shift();
}

function float(state, anchor, text, color) {
  state.floaters.push({ anchor, text, color, age: 0, dx: (state.floaters.length % 5 - 2) * 14 });
}

export function hasRelic(state, id) {
  return state.relics.some((r) => r.id === id);
}

function gainRelic(state, rng) {
  const owned = new Set(state.relics.map((r) => r.id));
  const pool = RELICS.filter((r) => !owned.has(r.id));
  if (!pool.length) { state.gold += 40; return null; }
  const relic = rng.pick(pool);
  state.relics.push(relic);
  say(state, 'Relic gained: ' + relic.icon + ' ' + relic.name);
  return relic;
}

// ---------- choosing rooms ----------
export function reachable(state) {
  const node = state.map.byId[state.at];
  return node ? node.next : [];
}

export function enterRoom(state, rng, nodeId) {
  const node = state.map.byId[nodeId];
  if (!node || !reachable(state).includes(nodeId)) return false;
  state.at = nodeId;
  state.floor = node.row;
  state.roomsDone = (state.roomsDone || 0) + 1;
  node.done = true;
  state.overlay = null;
  if (node.type === 'battle' || node.type === 'elite' || node.type === 'boss') {
    startBattle(state, rng, node);
  } else if (node.type === 'shop') {
    openShop(state, rng);
  } else if (node.type === 'rest') {
    state.screen = 'rest';
    state.restMode = null;
    say(state, 'A quiet ledge. The wok cools. Choose how to recover.');
  } else if (node.type === 'event') {
    openEvent(state, rng);
  } else if (node.type === 'treasure') {
    const relic = gainRelic(state, rng);
    const gold = rng.int(25, 45);
    state.gold += gold;
    state.reward = { kind: 'treasure', relic, gold, cards: [] };
    state.screen = 'treasure';
    say(state, 'A supply cache left by the last cook: +' + gold + ' gold.');
  }
  return true;
}

// ---------- battle ----------
function pickSpirits(state, rng, node) {
  if (node.type === 'boss') return ['chef', 'pixie'];
  if (node.type === 'elite') return [rng.pick(['turtle', 'warlord']), rng.pick(['imp', 'bat'])];
  const tier = node.row <= 1 ? 1 : node.row <= 3 ? 2 : 3;
  const pool = SPIRITS.filter((s) => s.tier <= tier && !s.elite && !s.boss);
  const count = node.row <= 2 ? rng.int(1, 2) : rng.int(2, 3);
  return Array.from({ length: count }, () => rng.pick(pool).id);
}

export function startBattle(state, rng, node) {
  const enemies = pickSpirits(state, rng, node).map((id, i) => {
    const def = SPIRIT_BY_ID[id];
    const hp = rng.int(def.hp[0], def.hp[1]);
    return {
      def, hp, maxHp: hp, block: 0, burn: 0, vuln: 0, weak: 0, str: 0,
      intentAt: i % def.pattern.length, lunge: 0, flash: 0,
    };
  });
  if (hasRelic(state, 'amulet')) enemies.forEach((e) => { e.vuln += 1; });
  state.battle = {
    node, enemies, turn: 0,
    drawPile: rng.shuffle(state.deck.slice()),
    hand: [], discard: [], exhaust: [], powers: [],
    heat: 0, block: hasRelic(state, 'trivet') ? 4 : 0,
    str: 0, weak: 0, burn: 0, heatBonus: 0, drawBonus: 0,
    over: false,
  };
  state.screen = 'battle';
  state.selected = null;
  say(state, node.type === 'boss'
    ? 'The Crater Chef tastes the air. "You will do nicely."'
    : 'Spirits drift from the steam: ' + enemies.map((e) => e.def.name).join(', ') + '.');
  beginPlayerTurn(state, rng);
}

export function intentOf(enemy) {
  return enemy.def.pattern[enemy.intentAt % enemy.def.pattern.length];
}

function drawCards(state, rng, n) {
  const b = state.battle;
  for (let i = 0; i < n; i++) {
    if (!b.drawPile.length) {
      if (!b.discard.length) return;
      b.drawPile = rng.shuffle(b.discard);
      b.discard = [];
      say(state, 'Discard shuffled back into the deck.');
    }
    if (b.hand.length >= 10) return;
    b.hand.push(b.drawPile.pop());
  }
}

function beginPlayerTurn(state, rng) {
  const b = state.battle;
  b.turn += 1;
  if (b.turn > 1) b.block = 0;
  if (b.burn > 0) {
    hurtPlayer(state, b.burn, true);
    float(state, 'player', '🔥 ' + b.burn, '#ff8c42');
    b.burn = Math.max(0, b.burn - 1);
    if (checkEnd(state, rng)) return;
  }
  b.heat = TUNING.baseHeat + b.heatBonus
    + (b.turn === 1 && hasRelic(state, 'mitt') ? 1 : 0);
  const draw = TUNING.handSize + b.drawBonus
    + (b.turn === 1 && hasRelic(state, 'steamer') ? 2 : 0);
  drawCards(state, rng, draw);
  state.selected = null;
}

function hurtPlayer(state, amount, ignoreBlock = false) {
  const b = state.battle;
  let left = amount;
  if (!ignoreBlock && b && b.block > 0) {
    const absorbed = Math.min(b.block, left);
    b.block -= absorbed;
    left -= absorbed;
    if (absorbed) float(state, 'player', '🛡️ ' + absorbed, '#9fd8d2');
  }
  if (left > 0) {
    state.hp -= left;
    state.shake = Math.max(state.shake, 0.35);
    float(state, 'player', '-' + left, '#ff6b5e');
  }
  return left;
}

function hurtEnemy(state, enemy, amount) {
  let dmg = amount;
  if (enemy.vuln > 0) dmg = Math.floor(dmg * 1.5);
  let left = dmg;
  if (enemy.block > 0) {
    const absorbed = Math.min(enemy.block, left);
    enemy.block -= absorbed;
    left -= absorbed;
  }
  enemy.hp -= left;
  enemy.flash = 0.25;
  float(state, enemy, '-' + dmg, left > 0 ? '#ffd166' : '#9fd8d2');
  if (enemy.hp <= 0 && !enemy.counted) {
    enemy.counted = true;
    state.kills += 1;
    say(state, enemy.def.name + ' dissolves into fragrant steam.');
  }
}

export function aliveEnemies(state) {
  return state.battle ? state.battle.enemies.filter((e) => e.hp > 0) : [];
}

function applyFxToEnemy(state, enemy, fx) {
  if (fx.burn) {
    const stacks = fx.burn + (hasRelic(state, 'charm') ? 1 : 0);
    enemy.burn += stacks;
    float(state, enemy, '🔥' + stacks, '#ff8c42');
  }
  if (fx.vuln) { enemy.vuln += fx.vuln; float(state, enemy, '💥 vuln', '#f6c453'); }
  if (fx.weak) { enemy.weak += fx.weak; float(state, enemy, '🌀 weak', '#b8a9e8'); }
}

export function playCard(state, rng, handIndex, target) {
  const b = state.battle;
  if (!b || b.over) return false;
  const inst = b.hand[handIndex];
  if (!inst) return false;
  const fx = cardFx(inst);
  const cost = cardCost(inst);
  if (cost > b.heat) { say(state, 'Not enough Heat for ' + cardName(inst) + '.'); return false; }
  if (needsTarget(inst) && (!target || target.hp <= 0)) return false;
  b.heat -= cost;
  b.hand.splice(handIndex, 1);
  state.selected = null;
  state.cardsPlayed += 1;
  const def = cardDef(inst);
  say(state, 'You cook ' + def.icon + ' ' + cardName(inst) + '.');
  const targets = fx.all ? aliveEnemies(state) : target ? [target] : [];
  if (fx.dmg) {
    const hits = fx.hits || 1;
    let perHit = fx.dmg + b.str;
    if (b.weak > 0) perHit = Math.floor(perHit * 0.75);
    for (const enemy of targets) {
      for (let h = 0; h < hits; h++) hurtEnemy(state, enemy, perHit);
    }
  }
  for (const enemy of targets) applyFxToEnemy(state, enemy, fx);
  if (fx.block) { b.block += fx.block; float(state, 'player', '🛡️ +' + fx.block, '#9fd8d2'); }
  if (fx.heal) {
    const healed = Math.min(state.maxHp - state.hp, fx.heal);
    state.hp += healed;
    float(state, 'player', '+' + healed + ' HP', '#8fe3a0');
  }
  if (fx.str) { b.str += fx.str; float(state, 'player', '💪 +' + fx.str, '#ffd166'); }
  if (fx.heatPerTurn) b.heatBonus += fx.heatPerTurn;
  if (fx.drawPerTurn) b.drawBonus += fx.drawPerTurn;
  if (fx.draw) drawCards(state, rng, fx.draw);
  if (fx.power) b.powers.push(inst);
  else if (fx.exhaust) b.exhaust.push(inst);
  else b.discard.push(inst);
  checkEnd(state, rng);
  return true;
}

export function usePotion(state, rng, index, target) {
  const b = state.battle;
  const potion = state.potions[index];
  if (!b || !potion) return false;
  if (potion.fx.dmg && (!target || target.hp <= 0)) return false;
  state.potions.splice(index, 1);
  say(state, 'You splash ' + potion.icon + ' ' + potion.name + '.');
  if (potion.fx.dmg) hurtEnemy(state, target, potion.fx.dmg);
  if (potion.fx.heal) state.hp = Math.min(state.maxHp, state.hp + potion.fx.heal);
  if (potion.fx.heat) b.heat += potion.fx.heat;
  if (potion.fx.block) b.block += potion.fx.block;
  checkEnd(state, rng);
  return true;
}

export function endTurn(state, rng) {
  const b = state.battle;
  if (!b || b.over) return;
  b.discard.push(...b.hand);
  b.hand = [];
  state.selected = null;
  // Spirits burn first, then act on the intent they declared.
  for (const enemy of aliveEnemies(state)) {
    if (enemy.burn > 0) {
      enemy.hp -= enemy.burn;
      float(state, enemy, '🔥 ' + enemy.burn, '#ff8c42');
      enemy.burn = Math.max(0, enemy.burn - 1);
      if (enemy.hp <= 0 && !enemy.counted) {
        enemy.counted = true;
        state.kills += 1;
        say(state, enemy.def.name + ' burns away before it can move.');
      }
    }
  }
  if (checkEnd(state, rng)) return;
  for (const enemy of aliveEnemies(state)) {
    const intent = intentOf(enemy);
    enemy.lunge = 0.4;
    if (intent.k === 'atk') {
      let dmg = intent.v + enemy.str;
      if (enemy.weak > 0) dmg = Math.floor(dmg * 0.75);
      say(state, enemy.def.name + ' strikes for ' + dmg + '.');
      hurtPlayer(state, dmg);
    } else if (intent.k === 'def') {
      enemy.block += intent.v;
      float(state, enemy, '🛡️ +' + intent.v, '#9fd8d2');
    } else if (intent.k === 'buff') {
      enemy.str += intent.v;
      float(state, enemy, '💪 +' + intent.v, '#ffd166');
      say(state, enemy.def.name + ' grows hungrier (+' + intent.v + ' Strength).');
    } else if (intent.k === 'weak') {
      b.weak += intent.v;
      float(state, 'player', '🌀 weak', '#b8a9e8');
    } else if (intent.k === 'burn') {
      b.burn += intent.v;
      float(state, 'player', '🔥 +' + intent.v, '#ff8c42');
    }
    enemy.intentAt += 1;
    if (enemy.vuln > 0) enemy.vuln -= 1;
    if (enemy.weak > 0) enemy.weak -= 1;
    if (checkEnd(state, rng)) return;
  }
  if (b.weak > 0) b.weak -= 1;
  beginPlayerTurn(state, rng);
}

function checkEnd(state, rng) {
  const b = state.battle;
  if (!b || b.over) return Boolean(b && b.over);
  if (state.hp <= 0) {
    state.hp = 0;
    b.over = true;
    state.won = false;
    state.screen = 'over';
    state.message = 'The mountain keeps your recipes. The feast goes on without you.';
    return true;
  }
  if (aliveEnemies(state).length === 0) {
    b.over = true;
    if (hasRelic(state, 'salt')) state.hp = Math.min(state.maxHp, state.hp + 3);
    if (b.node.type === 'boss') {
      state.won = true;
      state.screen = 'over';
      state.message = 'The Crater Chef bows. Tonight, the mountain eats your cooking.';
      return true;
    }
    let gold = b.node.type === 'elite' ? rng.int(35, 55) : rng.int(14, 26);
    if (hasRelic(state, 'spoon')) gold = Math.floor(gold * 1.5);
    state.gold += gold;
    const cards = rollCardChoices(state, rng, b.node.type === 'elite');
    let potion = null;
    if (rng.chance(0.35) && state.potions.length < 3) {
      potion = rng.pick(POTIONS);
      state.potions.push(potion);
    }
    const relic = b.node.type === 'elite' ? gainRelic(state, rng) : null;
    state.reward = { kind: 'battle', gold, cards, potion, relic };
    state.screen = 'reward';
    say(state, 'Room cleared. +' + gold + ' gold. Choose a recipe to learn.');
    return true;
  }
  return false;
}

function rollCardChoices(state, rng, elite) {
  const picks = [];
  const seen = new Set();
  while (picks.length < 3) {
    const roll = rng.next();
    const rarity = elite
      ? (roll < 0.3 ? 'rare' : roll < 0.75 ? 'uncommon' : 'common')
      : (roll < 0.1 ? 'rare' : roll < 0.45 ? 'uncommon' : 'common');
    const pool = REWARD_POOL.filter((c) => c.rarity === rarity && !seen.has(c.id));
    if (!pool.length) continue;
    const card = rng.pick(pool);
    seen.add(card.id);
    picks.push(makeCard(card.id));
  }
  return picks;
}

export function takeRewardCard(state, index) {
  if (state.screen !== 'reward' || !state.reward) return;
  const card = state.reward.cards[index];
  if (card) {
    state.deck.push(card);
    say(state, 'Learned ' + cardDef(card).icon + ' ' + cardName(card) + '. Deck: ' + state.deck.length + ' cards.');
  }
  state.reward = null;
  state.screen = 'map';
}

export function skipReward(state) {
  state.reward = null;
  state.screen = 'map';
  say(state, 'You keep the deck lean and climb on.');
}

// ---------- shop, rest, event ----------
function price(state, base) {
  return hasRelic(state, 'map') ? Math.round(base * 0.75) : base;
}

function openShop(state, rng) {
  const cards = rollCardChoices(state, rng, false).map((inst) => ({
    inst,
    price: price(state, { common: 45, uncommon: 70, rare: 110 }[cardDef(inst).rarity] + rng.int(-5, 10)),
    sold: false,
  }));
  const owned = new Set(state.relics.map((r) => r.id));
  const relicPool = RELICS.filter((r) => !owned.has(r.id));
  state.shop = {
    cards,
    relic: relicPool.length ? { relic: rng.pick(relicPool), price: price(state, 130), sold: false } : null,
    potion: { potion: rng.pick(POTIONS), price: price(state, 40), sold: false },
    removePrice: price(state, 60),
    healPrice: price(state, 45),
    removing: false,
  };
  state.screen = 'shop';
  say(state, 'A tortoise merchant sells supplies from a shell-stall.');
}

export function buyShopCard(state, index) {
  const item = state.shop && state.shop.cards[index];
  if (!item || item.sold || state.gold < item.price) return false;
  state.gold -= item.price;
  item.sold = true;
  state.deck.push(item.inst);
  say(state, 'Bought ' + cardName(item.inst) + ' for ' + item.price + ' gold.');
  return true;
}

export function buyShopRelic(state) {
  const item = state.shop && state.shop.relic;
  if (!item || item.sold || state.gold < item.price) return false;
  state.gold -= item.price;
  item.sold = true;
  state.relics.push(item.relic);
  say(state, 'Relic gained: ' + item.relic.icon + ' ' + item.relic.name);
  return true;
}

export function buyShopPotion(state) {
  const item = state.shop && state.shop.potion;
  if (!item || item.sold || state.gold < item.price || state.potions.length >= 3) return false;
  state.gold -= item.price;
  item.sold = true;
  state.potions.push(item.potion);
  return true;
}

export function buyShopHeal(state) {
  if (!state.shop || state.gold < state.shop.healPrice || state.hp >= state.maxHp) return false;
  state.gold -= state.shop.healPrice;
  state.hp = Math.min(state.maxHp, state.hp + 20);
  say(state, 'Hot soup. +20 HP.');
  return true;
}

export function removeDeckCard(state, deckIndex) {
  if (!state.shop || !state.shop.removing) return false;
  if (state.gold < state.shop.removePrice || state.deck.length <= 5) return false;
  const [gone] = state.deck.splice(deckIndex, 1);
  state.gold -= state.shop.removePrice;
  state.shop.removing = false;
  say(state, 'Forgot ' + cardName(gone) + ' on purpose. Deck: ' + state.deck.length + '.');
  return true;
}

export function restHeal(state) {
  const healed = Math.min(state.maxHp - state.hp, Math.round(state.maxHp * 0.3));
  state.hp += healed;
  say(state, 'You eat, sleep, and mend. +' + healed + ' HP.');
  state.screen = 'map';
}

export function restUpgrade(state, deckIndex) {
  const inst = state.deck[deckIndex];
  if (!inst || inst.up) return false;
  inst.up = true;
  say(state, 'Perfected the recipe: ' + cardName(inst) + '.');
  state.restMode = null;
  state.screen = 'map';
  return true;
}

const EVENTS = [
  {
    id: 'spring', icon: '♨️', title: 'A Boiling Spring',
    text: 'Steam curls from a spring that smells of ginger and old coins. Something glints below the surface.',
    choices: [
      { label: 'Reach in (lose 6 HP, gain a relic)', run(state, rng) { state.hp = Math.max(1, state.hp - 6); gainRelic(state, rng); } },
      { label: 'Drink deep (heal 14)', run(state) { state.hp = Math.min(state.maxHp, state.hp + 14); } },
      { label: 'Bottle it (gain a potion)', run(state, rng) { if (state.potions.length < 3) state.potions.push(rng.pick(POTIONS)); else state.gold += 20; } },
    ],
  },
  {
    id: 'ghost', icon: '👻', title: 'The Previous Cook',
    text: 'A translucent cook stirs an empty pot. "One recipe," she whispers. "Trade me one of yours, and take my best."',
    choices: [
      { label: 'Trade a random card for a rare', run(state, rng) {
          const at = rng.int(0, state.deck.length - 1);
          const [gone] = state.deck.splice(at, 1);
          const rare = rng.pick(REWARD_POOL.filter((c) => c.rarity === 'rare'));
          state.deck.push(makeCard(rare.id));
          say(state, 'Traded ' + cardName(gone) + ' for ' + rare.name + '.');
        } },
      { label: 'Ask for directions (+45 gold in tips)', run(state) { state.gold += 45; } },
      { label: 'Bow and climb on', run() {} },
    ],
  },
  {
    id: 'shrine', icon: '🕯️', title: 'Shrine of the First Flame',
    text: 'A stone stove, still warm after a hundred years. Offerings of rice and chili ring the hearth.',
    choices: [
      { label: 'Offer 30 gold (upgrade 2 random cards)', run(state, rng) {
          if (state.gold < 30) { say(state, 'Your pockets are too light for the flame.'); return; }
          state.gold -= 30;
          const pool = rng.shuffle(state.deck.filter((c) => !c.up));
          pool.slice(0, 2).forEach((c) => { c.up = true; say(state, 'The flame perfects ' + cardName(c) + '.'); });
        } },
      { label: 'Meditate (+8 max HP, heal 8)', run(state) { state.maxHp += 8; state.hp = Math.min(state.maxHp, state.hp + 8); } },
      { label: 'Leave the flame be', run() {} },
    ],
  },
];

function openEvent(state, rng) {
  state.event = rng.pick(EVENTS);
  state.screen = 'event';
  say(state, state.event.title + ' — choose carefully.');
}

export function chooseEvent(state, rng, index) {
  const choice = state.event && state.event.choices[index];
  if (!choice) return;
  choice.run(state, rng);
  state.event = null;
  state.screen = 'map';
}
