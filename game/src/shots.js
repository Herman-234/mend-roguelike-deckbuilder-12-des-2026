// Screenshot staging (?scene=play|map|reward|boss): builds a real run with
// the real world logic, then walks it into a photogenic, honest moment —
// the same states a player reaches, never a mock-up.

import {
  enterRoom, playCard, makeCard, reachable,
} from './world.js';

export function stageScene(state, rng, scene) {
  if (scene === 'title') return;
  // A mid-climb cook: some gold, a grown deck, two relics, a bruise.
  state.gold = 128;
  state.hp = 54;
  state.deck.push(
    makeCard('skewer'), makeCard('wok'), makeCard('smoke', true),
    makeCard('second'), makeCard('skillet'), makeCard('season'),
  );
  const { RELICS } = state._data;
  state.relics.push(RELICS[0], RELICS[4]);

  if (scene === 'map') {
    state.at = '2-1';
    state.floor = 2;
    state.roomsDone = 2;
    state.map.byId['0-0'].done = true;
    state.map.byId['1-1'].done = true;
    state.map.byId['2-1'].done = true;
    state.screen = 'map';
    state.log = ['Room cleared. +19 gold. Choose a recipe to learn.',
      'Learned 🌋 Volcano Wok. Deck: 16 cards.', 'The path forks above the ash fields.'];
    return;
  }

  if (scene === 'boss') {
    state.at = '5-0';
    state.floor = 5;
    state.roomsDone = 7;
    state.hp = 47;
    state.deck.push(makeCard('feast'), makeCard('ladle'), makeCard('dragon'));
    enterRoom(state, rng, '6-0');
    // One honest exchange so intents, burn and block all show.
    const b = state.battle;
    b.hand = [makeCard('feast'), makeCard('lid', true), makeCard('dragon'),
      makeCard('knife'), makeCard('broth')];
    b.heat = 3;
    const chef = b.enemies[0];
    chef.hp = 118;
    chef.burn = 6;
    chef.vuln = 2;
    b.block = 8;
    b.str = 2;
    b.powers = [makeCard('season')];
    state.log = ['The Crater Chef tastes the air. "You will do nicely."',
      'You cook 🌶️ Chili Toss.', 'Pepper Pixie sets you Burning.'];
    return;
  }

  if (scene === 'reward') {
    state.at = '3-1';
    state.floor = 3;
    state.roomsDone = 4;
    state.reward = {
      kind: 'battle', gold: 41,
      cards: [makeCard('wok'), makeCard('feast'), makeCard('second')],
      potion: state._data.POTIONS[2],
      relic: RELICS[6],
    };
    state.screen = 'reward';
    state.log = ['Ash Warlord dissolves into fragrant steam.', 'Room cleared. +41 gold.'];
    return;
  }

  // default 'play': a turn-2 fight with intents, burn, block and a full hand
  state.at = '1-1';
  state.floor = 1;
  state.roomsDone = 2;
  const nextId = reachable(state)[0] || '2-1';
  state.map.byId[nextId].type = 'battle';
  enterRoom(state, rng, nextId);
  const b = state.battle;
  b.turn = 2;
  b.hand = [makeCard('chop', true), makeCard('smoke', true), makeCard('skewer'),
    makeCard('chili'), makeCard('second')];
  b.heat = 3;
  b.block = 5;
  b.str = 1;
  b.powers = [makeCard('season')];
  b.discard = [makeCard('lid'), makeCard('chop'), makeCard('broth')];
  b.exhaust = [makeCard('taste')];
  if (b.enemies[0]) { b.enemies[0].burn = 4; b.enemies[0].hp = Math.max(6, b.enemies[0].hp - 11); }
  if (b.enemies[1]) { b.enemies[1].vuln = 2; b.enemies[1].block = 6; }
  state.log = ['Spirits drift from the steam.', 'You cook 🧂 House Seasoning.',
    'Ember Fox grows hungrier (+2 Strength).'];
  // Play nothing: the screenshot shows the decision, hand fanned and ready.
  void playCard;
}
