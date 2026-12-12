// Ember Kitchen — boot, the one loop, and the action dispatcher that turns
// clicks and keys into world moves (with a little kitchen noise on top).
//
// ?seed=N fixes the mountain. ?scene=play|map|reward|boss stages a real
// mid-run moment for screenshots and sets window.__shotReady when painted.

import { BEST_KEY } from './config.js';
import { createRandom } from './random.js';
import { RELICS, POTIONS } from './cards.js';
import {
  createRun, enterRoom, playCard, usePotion, endTurn, needsTarget, cardCost,
  takeRewardCard, skipReward, buyShopCard, buyShopRelic, buyShopPotion,
  buyShopHeal, removeDeckCard, restHeal, restUpgrade, chooseEvent,
} from './world.js';
import { createRenderer } from './render.js';
import { createInput } from './input.js';
import { stageScene } from './shots.js';
import { sfx } from './audio.js';

const params = new URLSearchParams(window.location.search);
const scene = params.get('scene');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
let seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 100000);
let rng = createRandom(seed);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const renderer = createRenderer(canvas);

let state = freshState();

function freshState() {
  const s = createRun(rng, seed);
  s.mouse = { x: -100, y: -100 };
  s.regions = [];
  s.enemySlots = [];
  s.tip = null;
  s._data = { RELICS, POTIONS };
  s.best = readBest();
  return s;
}

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest() {
  const reached = Math.min(15, state.roomsDone || 0);
  if (reached > state.best) {
    state.best = reached;
    try { window.localStorage.setItem(BEST_KEY, String(reached)); } catch { /* private mode */ }
  }
}

function announce() {
  const b = state.battle;
  status.textContent = state.screen === 'battle' && b
    ? 'Turn ' + b.turn + '. Heat ' + b.heat + '. Hand of ' + b.hand.length
      + '. Spirits: ' + b.enemies.filter((e) => e.hp > 0)
        .map((e) => e.def.name + ' ' + e.hp + ' HP').join(', ') + '.'
    : 'Ember Kitchen, screen: ' + state.screen + '. HP ' + state.hp + ' of ' + state.maxHp + '.';
}

let pendingPotion = null;

function tryPlayHand(index) {
  const b = state.battle;
  if (!b || state.screen !== 'battle') return;
  const inst = b.hand[index];
  if (!inst) return;
  if (cardCost(inst) > b.heat) { sfx.hurt(); return; }
  if (needsTarget(inst)) {
    state.selected = state.selected === index ? null : index;
    sfx.click();
    return;
  }
  if (playCard(state, rng, index, null)) sfx.card();
  afterAction();
}

function afterAction() {
  saveBest();
  announce();
  if (state.screen === 'over') (state.won ? sfx.win : sfx.lose)();
  else if (state.screen === 'reward' || state.screen === 'treasure') sfx.gold();
}

function dispatch(action, data) {
  state.tip = null;
  switch (action) {
    case 'start':
      state.screen = 'map';
      sfx.click();
      break;
    case 'restart': {
      seed = Math.floor(Math.random() * 100000);
      rng = createRandom(seed);
      const keepMouse = state.mouse;
      Object.assign(state, freshState());
      state.mouse = keepMouse;
      state.screen = 'map';
      pendingPotion = null;
      sfx.click();
      break;
    }
    case 'room':
      if (enterRoom(state, rng, data)) sfx.click();
      afterAction();
      break;
    case 'hand':
      pendingPotion = null;
      tryPlayHand(data);
      break;
    case 'enemy': {
      if (pendingPotion !== null) {
        if (usePotion(state, rng, pendingPotion, data)) sfx.hit();
        pendingPotion = null;
        afterAction();
      } else if (state.selected !== null) {
        if (playCard(state, rng, state.selected, data)) sfx.hit();
        afterAction();
      }
      break;
    }
    case 'potion': {
      const potion = state.potions[data];
      if (potion && potion.fx.dmg) {
        pendingPotion = pendingPotion === data ? null : data;
        state.selected = null;
        sfx.click();
      } else if (usePotion(state, rng, data, null)) {
        sfx.heal();
        afterAction();
      }
      break;
    }
    case 'endTurn':
      if (state.screen === 'battle') {
        endTurn(state, rng);
        sfx.burn();
        afterAction();
      }
      break;
    case 'rewardCard':
      takeRewardCard(state, data);
      sfx.gold();
      afterAction();
      break;
    case 'skipReward':
      skipReward(state);
      sfx.click();
      break;
    case 'buyCard': if (buyShopCard(state, data)) sfx.gold(); break;
    case 'buyRelic': if (buyShopRelic(state)) sfx.gold(); break;
    case 'buyPotion': if (buyShopPotion(state)) sfx.gold(); break;
    case 'buyHeal': if (buyShopHeal(state)) sfx.heal(); break;
    case 'toggleRemove':
      if (state.shop) state.shop.removing = !state.shop.removing;
      sfx.click();
      break;
    case 'removeCard':
      if (removeDeckCard(state, data)) sfx.card();
      break;
    case 'leaveShop':
      state.shop = null;
      state.screen = 'map';
      sfx.click();
      break;
    case 'restHeal': restHeal(state); sfx.heal(); break;
    case 'restUpgradeMode': state.restMode = 'upgrade'; sfx.click(); break;
    case 'restBack': state.restMode = null; break;
    case 'upgradeCard':
      if (restUpgrade(state, data)) sfx.win();
      break;
    case 'eventChoice':
      chooseEvent(state, rng, data);
      sfx.click();
      afterAction();
      break;
    case 'deck':
      state.overlay = state.overlay === 'deck' ? null : 'deck';
      break;
    case 'help':
      state.overlay = state.overlay === 'help' ? null : 'help';
      break;
    case 'closeOverlay':
      state.overlay = null;
      break;
    case 'relicTip':
      state.tip = data;
      break;
    case 'mute': {
      const muted = sfx.toggleMute();
      state.log.push(muted ? 'Kitchen sounds muted.' : 'Kitchen sounds on.');
      break;
    }
    case 'numberKey':
      if (state.screen === 'battle') tryPlayHand(data);
      else if (state.screen === 'reward') dispatch('rewardCard', data);
      else if (state.screen === 'event') dispatch('eventChoice', data);
      break;
    case 'confirm':
      if (state.screen === 'title') dispatch('start', null);
      else if (state.screen === 'over') dispatch('restart', null);
      break;
    case 'escape':
      if (state.overlay) state.overlay = null;
      else if (state.selected !== null) state.selected = null;
      else if (pendingPotion !== null) pendingPotion = null;
      else if (state.shop && state.shop.removing) state.shop.removing = false;
      else if (state.restMode) state.restMode = null;
      break;
    case 'emptyClick':
      if (state.overlay) state.overlay = null;
      break;
    default:
      break;
  }
  announce();
}

createInput(canvas, state, dispatch);

if (scene) {
  stageScene(state, rng, scene);
  let painted = 0;
  const paint = (t) => {
    renderer.draw(state, t || 1200);
    painted += 1;
    if (painted < 3) requestAnimationFrame(paint);
    else window.__shotReady = true;
  };
  requestAnimationFrame(paint);
} else {
  let last = performance.now();
  const frame = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    for (const f of state.floaters) f.age += dt;
    state.floaters = state.floaters.filter((f) => f.age < 1.15);
    if (state.shake > 0) state.shake = Math.max(0, state.shake - dt * 1.6);
    if (state.battle) {
      for (const e of state.battle.enemies) {
        if (e.flash > 0) e.flash -= dt;
        if (e.lunge > 0) e.lunge -= dt;
      }
    }
    renderer.draw(state, now);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
announce();
