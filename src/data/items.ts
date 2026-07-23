import { Item, ItemType, Rarity, DroppedItem, EnemyType } from '../types';

export const RARITY_COLOR: Record<Rarity, string> = {
  common: '#e2e8f0', // White / Slate
  uncommon: '#4ade80', // Green
  rare: '#60a5fa', // Blue
  epic: '#c084fc', // Purple
  legendary: '#f59e0b', // Amber / Gold
};

export const RARITY_BG: Record<Rarity, string> = {
  common: 'bg-slate-700/60 border-slate-500',
  uncommon: 'bg-emerald-950/60 border-emerald-500/80',
  rare: 'bg-blue-950/60 border-blue-500/80',
  epic: 'bg-purple-950/60 border-purple-500/80',
  legendary: 'bg-amber-950/60 border-amber-500/80 shadow-amber-500/20',
};

export const RARITY_LABEL: Record<Rarity, string> = {
  common: 'Обычное',
  uncommon: 'Необычное (+20%)',
  rare: 'Редкое (+50%)',
  epic: 'Эпическое (+100%)',
  legendary: 'ЛЕГЕНДАРНОЕ (+180%)',
};

// Base Item Prototypes
export const ITEM_DATABASE: Omit<Item, 'id' | 'rarity'>[] = [
  // Consumables
  {
    name: 'Мясо кабана',
    type: 'consumable',
    icon: '🥩',
    description: 'Сочное жареное мясо. Восстанавливает 30 HP.',
    stats: { healHp: 30 },
  },
  {
    name: 'Зелье здоровья',
    type: 'consumable',
    icon: '🧪',
    description: 'Целительный эликсир. Восстанавливает 50 HP.',
    stats: { healHp: 50 },
  },
  {
    name: 'Слизь',
    type: 'consumable',
    icon: '💧',
    description: 'Магическая концентрированная слизь. Восстанавливает 30 MP.',
    stats: { healMp: 30 },
  },
  {
    name: 'Зелье маны',
    type: 'consumable',
    icon: '🔮',
    description: 'Флакон чистой магии. Восстанавливает 50 MP.',
    stats: { healMp: 50 },
  },

  // Weapons
  {
    name: 'Кабаний клык',
    type: 'weapon',
    icon: '🗡️',
    description: 'Острый обработанный клык свирепого кабана.',
    stats: { damage: 12 },
  },
  {
    name: 'Ядовитый зуб',
    type: 'weapon',
    icon: '🗡️',
    description: 'Кинжал из зуба ядовитого слизня. Повышает урон и шанс критического удара.',
    stats: { damage: 10, critChance: 0.08 },
    bonusEffect: 'Ядовитое лезвие',
  },
  {
    name: 'Меч Древних Руин',
    type: 'weapon',
    icon: '⚔️',
    description: 'Старинный клинок с рунической гравировкой.',
    stats: { damage: 18, critChance: 0.05 },
    bonusEffect: 'Сила рун',
  },

  // Armor
  {
    name: 'Кабанья шкура',
    type: 'armor',
    icon: '🛡️',
    description: 'Прочный нагрудник из толстой кожи кабана.',
    stats: { defense: 5 },
  },
  {
    name: 'Доспех теневого стража',
    type: 'armor',
    icon: '🥋',
    description: 'Прочные и легкие доспехи.',
    stats: { defense: 10, hp: 20 },
  },

  // Helmet
  {
    name: 'Кожаный шлем',
    type: 'helmet',
    icon: '🪖',
    description: 'Надежный шлем для защиты головы.',
    stats: { hp: 15, defense: 2 },
  },
  {
    name: 'Шлем Ночного Руинщика',
    type: 'helmet',
    icon: '👑',
    description: 'Древний венец, наполненный магией ночи.',
    stats: { hp: 35, defense: 6 },
    bonusEffect: 'Ночное зрение',
  },

  // Boots
  {
    name: 'Легкие сапоги',
    type: 'boots',
    icon: '👢',
    description: 'Удобная обувь, позволяющая быстрее перемещаться.',
    stats: { speed: 30 },
  },
  {
    name: 'Сапоги Ветра',
    type: 'boots',
    icon: '🥾',
    description: 'Зачарованная обувь с перьями.',
    stats: { speed: 55, defense: 3 },
    bonusEffect: 'Легкий шаг',
  },

  // Rings
  {
    name: 'Ядро слизня',
    type: 'ring',
    icon: '💍',
    description: 'Светящееся магическое ядро. Повышает запасы маны и крит. урон.',
    stats: { mp: 25, critChance: 0.10 },
  },
  {
    name: 'Кольцо Светлячка',
    type: 'ring',
    icon: '💎',
    description: 'Кольцо с мерцающим кристаллом ночных руин.',
    stats: { mp: 40, critChance: 0.15 },
    bonusEffect: 'Регенерация MP +2/сек',
  },

  // BOSS LEGENDARY & EPIC DROPS
  {
    name: 'Посох Древнего Стража',
    type: 'weapon',
    icon: '🔱',
    description: 'Легендарное оружие Древнего Стража Леса. Дарует огромный урон и силу магии.',
    stats: { damage: 32, critChance: 0.15, mp: 60 },
    bonusEffect: 'Сила Древнего Древа (+20% к урону)',
  },
  {
    name: 'Секира Снежного Владыки',
    type: 'weapon',
    icon: '🪓',
    description: 'Тяжелое ледяное лезвие, способное рассекать броню и замораживать врагов.',
    stats: { damage: 42, hp: 50, defense: 8 },
    bonusEffect: 'Ледяной Разлом (Шанс замедления)',
  },
  {
    name: 'Клинок Короля-Лича',
    type: 'weapon',
    icon: '🗡️',
    description: 'Темный рунический меч Некроманта Болот. Поглощает жизненную силу.',
    stats: { damage: 48, critChance: 0.20, mp: 40 },
    bonusEffect: 'Вампиризм рун (+10 HP при ударе)',
  },
  {
    name: 'Корона Огненного Демона',
    type: 'helmet',
    icon: '👑',
    description: 'Пылающий венец Лавового Владыки. Защищает от пламени и усиливает здоровье.',
    stats: { hp: 80, defense: 14, mp: 50 },
    bonusEffect: 'Аура Магмы',
  },
  {
    name: 'Латы Вулканического Чемпиона',
    type: 'armor',
    icon: '🛡️',
    description: 'Непробиваемый панцирь, выкованный в недрах вулкана.',
    stats: { defense: 22, hp: 100 },
    bonusEffect: 'Огненный Щит',
  },
  {
    name: 'Сапоги Древних Владыка',
    type: 'boots',
    icon: '⚡',
    description: 'Обувь, дарующая невероятную молниеносную скорость.',
    stats: { speed: 85, defense: 10 },
    bonusEffect: 'Скорость Молнии',
  },
];

// Helper to scale stats based on rarity
export function createInstancedItem(baseItem: Omit<Item, 'id' | 'rarity'>, rarity: Rarity): Item {
  const multiplierMap: Record<Rarity, number> = {
    common: 1.0,
    uncommon: 1.25,
    rare: 1.6,
    epic: 2.1,
    legendary: 2.8,
  };
  const mult = multiplierMap[rarity];

  const scaledStats = { ...baseItem.stats };
  if (scaledStats.damage) scaledStats.damage = Math.round(scaledStats.damage * mult);
  if (scaledStats.defense) scaledStats.defense = Math.round(scaledStats.defense * mult);
  if (scaledStats.hp) scaledStats.hp = Math.round(scaledStats.hp * mult);
  if (scaledStats.mp) scaledStats.mp = Math.round(scaledStats.mp * mult);
  if (scaledStats.speed) scaledStats.speed = Math.round(scaledStats.speed * mult);
  if (scaledStats.critChance) scaledStats.critChance = Math.min(0.85, Number((scaledStats.critChance * mult).toFixed(2)));

  let namePrefix = '';
  if (rarity === 'uncommon') namePrefix = 'Качественный ';
  if (rarity === 'rare') namePrefix = 'Зачарованный ';
  if (rarity === 'epic') namePrefix = 'Эпический ';
  if (rarity === 'legendary') namePrefix = 'ЛЕГЕНДАРНЫЙ ';

  return {
    id: 'item_' + Math.random().toString(36).substr(2, 9),
    name: namePrefix + baseItem.name,
    type: baseItem.type,
    rarity,
    icon: baseItem.icon,
    description: baseItem.description,
    stats: scaledStats,
    bonusEffect: baseItem.bonusEffect,
    value: Math.round(20 * mult),
  };
}

// Generate random rarity based on rank
export function getRandomRarityByRank(rank: 'normal' | 'elite' | 'boss' = 'normal'): Rarity {
  const roll = Math.random();

  if (rank === 'boss') {
    // Boss guaranteed high tier drops
    if (roll < 0.45) return 'epic';
    return 'legendary';
  } else if (rank === 'elite') {
    // Elite drop
    if (roll < 0.20) return 'uncommon';
    if (roll < 0.65) return 'rare';
    if (roll < 0.90) return 'epic';
    return 'legendary';
  } else {
    // Normal drop
    if (roll < 0.55) return 'common';
    if (roll < 0.85) return 'uncommon';
    if (roll < 0.96) return 'rare';
    return 'epic';
  }
}

// Legacy helper compatibility
export function getRandomRarity(): Rarity {
  return getRandomRarityByRank('normal');
}

// Generate loot drop(s) when an enemy dies
export function generateEnemyDrops(
  enemyType: EnemyType,
  x: number,
  y: number,
  rank: 'normal' | 'elite' | 'boss' = 'normal'
): DroppedItem[] {
  const drops: DroppedItem[] = [];

  // Determine drop count: Boss drops 3-4 guaranteed items, Elite drops 1-2 guaranteed, Normal 35% chance for 1 item
  let dropCount = 0;
  if (rank === 'boss' || enemyType.startsWith('boss_')) {
    dropCount = 3 + Math.floor(Math.random() * 2); // 3-4 items
  } else if (rank === 'elite' || enemyType.startsWith('elite_')) {
    dropCount = 1 + (Math.random() < 0.5 ? 1 : 0); // 1-2 items
  } else {
    if (Math.random() < 0.38) dropCount = 1;
  }

  for (let d = 0; d < dropCount; d++) {
    const rarity = getRandomRarityByRank(rank);
    let baseProto: Omit<Item, 'id' | 'rarity'> | undefined;

    const roll = Math.random();

    if (rank === 'boss' || enemyType.startsWith('boss_')) {
      const bossItems = ITEM_DATABASE.filter((i) => i.type !== 'consumable');
      baseProto = bossItems[Math.floor(Math.random() * bossItems.length)];
    } else if (rank === 'elite' || enemyType.startsWith('elite_')) {
      const eliteItems = ITEM_DATABASE.filter((i) => i.type !== 'consumable');
      baseProto = eliteItems[Math.floor(Math.random() * eliteItems.length)];
    } else if (enemyType === 'boar') {
      if (roll < 0.45) baseProto = ITEM_DATABASE.find((i) => i.name === 'Мясо кабана');
      else if (roll < 0.75) baseProto = ITEM_DATABASE.find((i) => i.name === 'Кабанья шкура');
      else baseProto = ITEM_DATABASE.find((i) => i.name === 'Кабаний клык');
    } else if (enemyType === 'slime') {
      if (roll < 0.45) baseProto = ITEM_DATABASE.find((i) => i.name === 'Слизь');
      else if (roll < 0.75) baseProto = ITEM_DATABASE.find((i) => i.name === 'Ядовитый зуб');
      else baseProto = ITEM_DATABASE.find((i) => i.name === 'Ядро слизня');
    } else if (enemyType === 'polar_bear') {
      if (roll < 0.40) baseProto = ITEM_DATABASE.find((i) => i.name === 'Мясо кабана');
      else if (roll < 0.70) baseProto = ITEM_DATABASE.find((i) => i.name === 'Меч Древних Руин');
      else baseProto = ITEM_DATABASE.find((i) => i.name === 'Шлем Ночного Руинщика');
    } else if (enemyType === 'goblin') {
      if (roll < 0.40) baseProto = ITEM_DATABASE.find((i) => i.name === 'Ядовитый зуб');
      else if (roll < 0.70) baseProto = ITEM_DATABASE.find((i) => i.name === 'Кольцо Светлячка');
      else baseProto = ITEM_DATABASE.find((i) => i.name === 'Мясо кабана');
    } else if (enemyType === 'orc') {
      if (roll < 0.35) baseProto = ITEM_DATABASE.find((i) => i.name === 'Меч Древних Руин');
      else if (roll < 0.70) baseProto = ITEM_DATABASE.find((i) => i.name === 'Доспех теневого стража');
      else baseProto = ITEM_DATABASE.find((i) => i.name === 'Зелье здоровья');
    } else if (enemyType === 'skeleton_mage') {
      if (roll < 0.40) baseProto = ITEM_DATABASE.find((i) => i.name === 'Зелье маны');
      else if (roll < 0.70) baseProto = ITEM_DATABASE.find((i) => i.name === 'Кольцо Светлячка');
      else baseProto = ITEM_DATABASE.find((i) => i.name === 'Зелье здоровья');
    } else if (enemyType === 'skeleton_archer') {
      if (roll < 0.40) baseProto = ITEM_DATABASE.find((i) => i.name === 'Сапоги Ветра');
      else if (roll < 0.70) baseProto = ITEM_DATABASE.find((i) => i.name === 'Легкие сапоги');
      else baseProto = ITEM_DATABASE.find((i) => i.name === 'Зелье здоровья');
    } else {
      const nonConsumables = ITEM_DATABASE.filter((i) => i.type !== 'consumable');
      baseProto = nonConsumables[Math.floor(Math.random() * nonConsumables.length)];
    }

    if (!baseProto) {
      baseProto = ITEM_DATABASE[Math.floor(Math.random() * ITEM_DATABASE.length)];
    }

    const item = createInstancedItem(baseProto, rarity);
    const offsetX = (Math.random() - 0.5) * (rank === 'boss' ? 70 : rank === 'elite' ? 45 : 30);
    const offsetY = (Math.random() - 0.5) * (rank === 'boss' ? 70 : rank === 'elite' ? 45 : 30);

    drops.push({
      id: 'drop_' + Math.random().toString(36).substr(2, 9),
      item,
      x: x + offsetX,
      y: y + offsetY,
      spawnTime: Date.now(),
    });
  }

  // Bosses always drop a Health or Mana potion in addition to equipment!
  if (rank === 'boss' || enemyType.startsWith('boss_')) {
    const potProto = ITEM_DATABASE.find((i) => i.name === 'Зелье здоровья') || ITEM_DATABASE[0];
    drops.push({
      id: 'pot_drop_' + Math.random().toString(36).substr(2, 9),
      item: createInstancedItem(potProto, 'epic'),
      x: x + (Math.random() - 0.5) * 40,
      y: y + (Math.random() - 0.5) * 40,
      spawnTime: Date.now(),
    });
  }

  return drops;
}

// Compatibility wrapper for single drop
export function generateEnemyDrop(enemyType: EnemyType, x: number, y: number): DroppedItem | null {
  const drops = generateEnemyDrops(enemyType, x, y, 'normal');
  return drops.length > 0 ? drops[0] : null;
}
