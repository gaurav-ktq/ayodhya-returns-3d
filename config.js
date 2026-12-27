export const STORAGE_BEST_KEY = 'ayodhya_returns_3d_best_v1';
export const STORAGE_MUTE_KEY = 'ayodhya_returns_3d_muted_v1';

export const ASTRAS = [
  { id: 'surya', name: 'SURYA BAAN', cost: 0, speed: 58, damage: 22, critMult: 1.75, color: 0xffea9f, hex: '#ffea9f', pierce: 0, aoe: 0, spread: 1 },
  { id: 'agni', name: 'AGNI ASTRA', cost: 25, speed: 50, damage: 40, critMult: 1.5, color: 0xff5722, hex: '#ff7043', pierce: 2, aoe: 4.6, spread: 1 },
  { id: 'vayu', name: 'VAYU VOLLEY', cost: 20, speed: 64, damage: 18, critMult: 1.4, color: 0x4dd0e1, hex: '#80deea', pierce: 1, aoe: 0, spread: 3 },
  { id: 'brahma', name: 'BRAHMASTRA', cost: 100, speed: 0, damage: 210, critMult: 1, color: 0xfff8d6, hex: '#fff8d6', pierce: 99, aoe: 99, spread: 1 },
];

// Challenging 3-wave Level 1 that MUST be cleared to unlock Level 2 (Dashanan Ravana!)
export const LEVEL1_WAVES = [
  { label: 'Wave 1 / 3 • Rakshasa Berserkers', count: 7, types: ['grunt', 'flyer'], interval: 1.55 },
  { label: 'Wave 2 / 3 • Armored Fire Asuras', count: 9, types: ['grunt', 'flyer', 'asura'], interval: 1.35 },
  { label: 'Wave 3 / 3 • Final Gate Onslaught', count: 11, types: ['grunt', 'flyer', 'asura'], interval: 1.15 },
];

export const RAVANA_CFG = {
  maxHp: 780,
  heads: 10,
};

export const PLAYER_CFG = {
  maxHp: 100,
  maxTapas: 100,
  moveSpeed: 10.5,
  dashSpeed: 28,
  dashDuration: 0.22,
  dashCooldown: 0.95,
  maxChargeTime: 0.68,
  tapasRegenPerSec: 4.0,
  parryTapasGain: 18,
  killTapasGain: 12,
  bridgeHalfW: 8.6,
  minZ: 4.5,
  maxZ: 12.5,
};
