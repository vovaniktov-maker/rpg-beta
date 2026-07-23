import { CharacterClass, EquipmentSlots, Item, Player, CalculatedStats } from '../types';
import { createInstancedItem, ITEM_DATABASE } from '../data/items';
import { SKILLS_DATABASE, getSkillById } from '../data/skills';

export function getBaseStatsForClass(characterClass: CharacterClass) {
  switch (characterClass) {
    case 'warrior':
      return {
        baseHp: 150,
        baseMp: 60,
        baseDamage: 22,
        baseDefense: 10,
        baseSpeed: 210,
        baseCritChance: 0.08,
      };
    case 'mage':
      return {
        baseHp: 90,
        baseMp: 120,
        baseDamage: 28,
        baseDefense: 3,
        baseSpeed: 200,
        baseCritChance: 0.10,
      };
    case 'rogue':
      return {
        baseHp: 110,
        baseMp: 80,
        baseDamage: 18,
        baseDefense: 5,
        baseSpeed: 250,
        baseCritChance: 0.25, // 25% crit chance base as requested
      };
  }
}

export function calculateStats(player: Player, equipment: EquipmentSlots): CalculatedStats {
  const base = getBaseStatsForClass(player.characterClass);

  let bonusHp = 0;
  let bonusMp = 0;
  let bonusDamage = 0;
  let bonusDefense = 0;
  let bonusSpeed = 0;
  let bonusCrit = 0;

  (Object.keys(equipment) as (keyof EquipmentSlots)[]).forEach((slot) => {
    const item = equipment[slot];
    if (item && item.stats) {
      if (item.stats.hp) bonusHp += item.stats.hp;
      if (item.stats.mp) bonusMp += item.stats.mp;
      if (item.stats.damage) bonusDamage += item.stats.damage;
      if (item.stats.defense) bonusDefense += item.stats.defense;
      if (item.stats.speed) bonusSpeed += item.stats.speed;
      if (item.stats.critChance) bonusCrit += item.stats.critChance;
    }
  });

  // Passive skills bonuses with rank multiplier (+15% per rank above 1)
  if (player.unlockedSkills) {
    player.unlockedSkills.forEach((skillId) => {
      const skill = getSkillById(skillId);
      if (skill && skill.type === 'passive' && skill.passiveBonus) {
        const rank = (player.skillLevels && player.skillLevels[skillId]) || 1;
        const rankMult = 1 + (rank - 1) * 0.15;

        if (skill.passiveBonus.hp) bonusHp += skill.passiveBonus.hp * rankMult;
        if (skill.passiveBonus.mp) bonusMp += skill.passiveBonus.mp * rankMult;
        if (skill.passiveBonus.damage) bonusDamage += skill.passiveBonus.damage * rankMult;
        if (skill.passiveBonus.defense) bonusDefense += skill.passiveBonus.defense * rankMult;
        if (skill.passiveBonus.speed) bonusSpeed += skill.passiveBonus.speed * rankMult;
        if (skill.passiveBonus.critChance) bonusCrit += skill.passiveBonus.critChance * rankMult;
      }
    });
  }

  const maxHp = base.baseHp + bonusHp;
  const maxMp = base.baseMp + bonusMp;
  const damage = base.baseDamage + bonusDamage;
  const defense = base.baseDefense + bonusDefense;
  const speed = base.baseSpeed + bonusSpeed;
  const critChance = Math.min(0.85, base.baseCritChance + bonusCrit);

  return {
    hp: Math.min(player.hp, maxHp),
    maxHp,
    mp: Math.min(player.mp, maxMp),
    maxMp,
    damage,
    defense,
    speed,
    critChance,
  };
}

export function getInitialEquipment(characterClass: CharacterClass): EquipmentSlots {
  let weaponProto = ITEM_DATABASE.find((i) => i.name === 'Кабаний клык')!;
  if (characterClass === 'mage') {
    weaponProto = ITEM_DATABASE.find((i) => i.name === 'Меч Древних Руин')!;
  } else if (characterClass === 'rogue') {
    weaponProto = ITEM_DATABASE.find((i) => i.name === 'Ядовитый зуб')!;
  }

  const armorProto = ITEM_DATABASE.find((i) => i.name === 'Кабанья шкура')!;
  const bootsProto = ITEM_DATABASE.find((i) => i.name === 'Легкие сапоги')!;

  return {
    weapon: createInstancedItem(weaponProto, 'common'),
    armor: createInstancedItem(armorProto, 'common'),
    helmet: null,
    boots: createInstancedItem(bootsProto, 'common'),
    ring: null,
  };
}

export function getInitialInventory(): (Item | null)[] {
  const inv: (Item | null)[] = Array(16).fill(null);

  // Give starting potions
  const meatProto = ITEM_DATABASE.find((i) => i.name === 'Мясо кабана')!;
  const gooProto = ITEM_DATABASE.find((i) => i.name === 'Слизь')!;
  const hpPotion = ITEM_DATABASE.find((i) => i.name === 'Зелье здоровья')!;

  inv[0] = createInstancedItem(meatProto, 'common');
  inv[1] = createInstancedItem(gooProto, 'common');
  inv[2] = createInstancedItem(hpPotion, 'uncommon');

  return inv;
}
