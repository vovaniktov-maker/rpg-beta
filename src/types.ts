export type CharacterClass = 'warrior' | 'mage' | 'rogue';

export type ItemType = 'weapon' | 'armor' | 'helmet' | 'boots' | 'ring' | 'consumable';

export type Rarity = 'common' | 'uncommon' | 'rare' | 'epic' | 'legendary';

export interface ItemStats {
  damage?: number;
  defense?: number;
  hp?: number;
  speed?: number;
  mp?: number;
  critChance?: number;
  healHp?: number;
  healMp?: number;
}

export interface Item {
  id: string;
  name: string;
  type: ItemType;
  rarity: Rarity;
  icon: string;
  description: string;
  stats: ItemStats;
  bonusEffect?: string;
  value?: number;
}

export interface EquipmentSlots {
  weapon: Item | null;
  armor: Item | null;
  helmet: Item | null;
  boots: Item | null;
  ring: Item | null;
}

export interface DroppedItem {
  id: string;
  item: Item;
  x: number;
  y: number;
  spawnTime: number;
}

export type EnemyType =
  | 'boar'
  | 'slime'
  | 'boss_boar'
  | 'polar_bear'
  | 'goblin'
  | 'orc'
  | 'skeleton_mage'
  | 'skeleton_archer'
  | 'elite_boar'
  | 'elite_slime'
  | 'elite_polar_bear'
  | 'elite_frost_golem'
  | 'elite_shadow_knight'
  | 'elite_skeleton_mage'
  | 'elite_magma_berserker'
  | 'elite_orc_chief'
  | 'boss_forest_guardian'
  | 'boss_frost_king'
  | 'boss_necromancer'
  | 'boss_magma_demon';

export type AIState = 'IDLE' | 'PATROL' | 'ALERT' | 'AGGRO' | 'RETURN';

export interface Enemy {
  id: string;
  type: EnemyType;
  name: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  hp: number;
  maxHp: number;
  damage: number;
  speed: number;
  agroRadius: number;
  attackRadius: number;
  attackCooldown: number;
  lastAttackTime: number;
  state: AIState;
  spawnX: number;
  spawnY: number;
  patrolTargetX: number;
  patrolTargetY: number;
  alertTimer: number; // Duration spent in ALERT before entering AGGRO
  stateTimer: number;
  poisonedTimer?: number;
  facing: 'left' | 'right';
  size: number;
  isHit?: boolean;
  hitTimer?: number;
  rank?: 'normal' | 'elite' | 'boss';
  biome?: 'forest' | 'snow' | 'swamp' | 'volcano';
  auraColor?: string;
  specialAbilityCooldown?: number;
  lastSpecialAbilityTime?: number;
}

export interface Player {
  x: number;
  y: number;
  vx: number;
  vy: number;
  baseHp: number;
  hp: number;
  maxHp: number;
  baseMp: number;
  mp: number;
  maxMp: number;
  baseDamage: number;
  baseDefense: number;
  baseSpeed: number;
  baseCritChance: number; // e.g. 0.05 or 0.25 for rogue
  characterClass: CharacterClass;
  level: number;
  xp: number;
  maxXp: number;
  facingX: number;
  facingY: number;
  isAttacking: boolean;
  attackProgress: number;
  lastAttackTime: number;
  abilityCooldown: number;
  lastAbilityTime: number;
  gold: number;
  skillPoints: number;
  unlockedSkills: string[];
  skillLevels: Record<string, number>; // level 1..5 for each talent
  hotbar: (string | null)[]; // 4 active skill slots
  skillCooldowns: Record<string, number>; // last cast timestamp per skill
}

export interface Projectile {
  id: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  damage: number;
  isPlayer: boolean;
  life: number;
  maxLife: number;
  color: string;
  type: 'fireball' | 'poison_blob' | 'slash_wave';
}

export interface Boulder {
  id: string;
  x: number;
  y: number;
  radius: number;
  type: 'small' | 'medium' | 'large';
  color: string;
}

export interface Tree {
  id: string;
  x: number;
  y: number;
  radius: number;
  type: 'pine' | 'oak' | 'dead_swamp' | 'crystal_pine';
  scale: number;
}

export interface RuinProp {
  id: string;
  x: number;
  y: number;
  type: 'pillar_intact' | 'pillar_broken' | 'brazier' | 'runic_slab' | 'statue';
  brazierColor?: string;
  scale: number;
}

export interface WaterBody {
  id: string;
  x: number;
  y: number;
  radiusX: number;
  radiusY: number;
  type: 'clear_pond' | 'poison_bog' | 'magma_pool';
}

export interface DecorProp {
  id: string;
  x: number;
  y: number;
  type: 'flower_red' | 'flower_blue' | 'flower_lavender' | 'shroom_glow' | 'shroom_poison' | 'bush' | 'crate' | 'magma_crystal';
  scale: number;
  swayOffset?: number;
}

export interface GrassTuft {
  x: number;
  y: number;
  size: number;
  swayOffset: number;
  swaySpeed: number;
  color: string;
}

export interface Firefly {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  pulseOffset: number;
  glowRadius: number;
}

export interface FloatingText {
  id: string;
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
  vy: number;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  size: number;
  life: number;
  maxLife: number;
}

export interface CalculatedStats {
  hp: number;
  maxHp: number;
  mp: number;
  maxMp: number;
  damage: number;
  defense: number;
  speed: number;
  critChance: number;
}
