// Ember Kitchen — shared constants: canvas size, palette, run tuning.
// One hook: you are the only cook brave enough to cater the crater feast,
// and every card in your deck is a recipe the mountain spirits can smell.

export const W = 1280;
export const H = 720;
export const BEST_KEY = 'ember-kitchen-best-floor';

export const PAL = {
  ink: '#2a1408',
  cream: '#fff3d6',
  paper: '#ffe9bd',
  ember: '#ff7a2f',
  flame: '#ffb03a',
  chili: '#e23b2e',
  leaf: '#57a773',
  teal: '#2e8f86',
  plum: '#3b1d3a',
  dusk: '#241031',
  gold: '#f6c453',
  sky1: '#2b1035',
  sky2: '#7a2440',
  sky3: '#e2603c',
  rock: '#4a2438',
  rockDark: '#33182a',
  cardAtk: '#b83a2a',
  cardSkill: '#2e7d6b',
  cardPower: '#7a4a9e',
  rare: '#f6c453',
  uncommon: '#7fd1c0',
  common: '#d8c9a3',
};

export const TUNING = {
  playerHp: 84,
  baseHeat: 3,
  handSize: 5,
  startGold: 60,
  floors: 6, // camp, four climbing rows, rest ledge + crater boss share the count below
  roomsTotal: 15,
};
