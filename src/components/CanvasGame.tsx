import React, { useRef, useEffect, useState, useCallback } from 'react';
import {
  Player,
  Enemy,
  Projectile,
  Boulder,
  Tree,
  RuinProp,
  WaterBody,
  DecorProp,
  GrassTuft,
  Firefly,
  DroppedItem,
  FloatingText,
  Particle,
  EquipmentSlots,
  CalculatedStats,
  CharacterClass,
} from '../types';
import { generateEnemyDrop, generateEnemyDrops, RARITY_COLOR } from '../data/items';
import { calculateStats } from '../utils/characterUtils';
import { getSkillById } from '../data/skills';

interface CanvasGameProps {
  player: Player;
  setPlayer: React.Dispatch<React.SetStateAction<Player>>;
  equipment: EquipmentSlots;
  inventory: (import('../types').Item | null)[];
  setInventory: React.Dispatch<React.SetStateAction<(import('../types').Item | null)[]>>;
  stats: CalculatedStats;
  onOpenInventory: () => void;
  onOpenSkillTree?: () => void;
  setNearbyItem: (item: DroppedItem | null) => void;
  minimapCanvasRef: React.RefObject<HTMLCanvasElement | null>;
  expandedMapCanvasRef: React.RefObject<HTMLCanvasElement | null>;
  minimapMode: 'radar' | 'world';
  isMapExpanded: boolean;
  setIsMapExpanded: React.Dispatch<React.SetStateAction<boolean>>;
  onExploredPctChange: (pct: number) => void;
  isInventoryOpen?: boolean;
  isSkillTreeOpen?: boolean;
  isClassSelectOpen?: boolean;
  isControlsHelpOpen?: boolean;
  castHotbarSkillRef?: React.MutableRefObject<((slotIndex: number) => void) | null>;
}

const MAP_SIZE = 4160; // Map size 4160x4160 (3x area)

const getCamPos = (playerX: number, playerY: number, screenW: number, screenH: number) => {
  let camX = playerX - screenW / 2;
  let camY = playerY - screenH / 2;

  if (screenW < MAP_SIZE) {
    camX = Math.max(0, Math.min(camX, MAP_SIZE - screenW));
  } else {
    camX = (MAP_SIZE - screenW) / 2;
  }

  if (screenH < MAP_SIZE) {
    camY = Math.max(0, Math.min(camY, MAP_SIZE - screenH));
  } else {
    camY = (MAP_SIZE - screenH) / 2;
  }

  return { camX, camY };
};

export const CanvasGame: React.FC<CanvasGameProps> = ({
  player,
  setPlayer,
  equipment,
  inventory,
  setInventory,
  stats,
  onOpenInventory,
  onOpenSkillTree,
  setNearbyItem,
  minimapCanvasRef,
  expandedMapCanvasRef,
  minimapMode,
  isMapExpanded,
  setIsMapExpanded,
  onExploredPctChange,
  isInventoryOpen = false,
  isSkillTreeOpen = false,
  isClassSelectOpen = false,
  isControlsHelpOpen = false,
  castHotbarSkillRef,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const isAnyWindowOpen = Boolean(
    isInventoryOpen || isSkillTreeOpen || isClassSelectOpen || isControlsHelpOpen || isMapExpanded
  );

  // Entities Ref for game loop to avoid state stale closures
  const stateRef = useRef<{
    player: Player;
    stats: CalculatedStats;
    enemies: Enemy[];
    projectiles: Projectile[];
    boulders: Boulder[];
    trees: Tree[];
    ruinProps: RuinProp[];
    waterBodies: WaterBody[];
    decorProps: DecorProp[];
    grassTufts: GrassTuft[];
    fireflies: Firefly[];
    droppedItems: DroppedItem[];
    floatingTexts: FloatingText[];
    particles: Particle[];
    keys: { w: boolean; a: boolean; s: boolean; d: boolean };
    mousePos: { x: number; y: number };
    mouseWorldPos: { x: number; y: number };
    inventory: (import('../types').Item | null)[];
    lastTime: number;
    respawnTimer: number;
    exploredGrid: Uint8Array;
    exploredCount: number;
    isAnyWindowOpen: boolean;
  }>({
    player,
    stats,
    enemies: [],
    projectiles: [],
    boulders: [],
    trees: [],
    ruinProps: [],
    waterBodies: [],
    decorProps: [],
    grassTufts: [],
    fireflies: [],
    droppedItems: [],
    floatingTexts: [],
    particles: [],
    keys: { w: false, a: false, s: false, d: false },
    mousePos: { x: 0, y: 0 },
    mouseWorldPos: { x: 0, y: 0 },
    inventory,
    lastTime: performance.now(),
    respawnTimer: 0,
    exploredGrid: new Uint8Array(104 * 104),
    exploredCount: 0,
    isAnyWindowOpen,
  });

  const lastSyncedPlayerRef = useRef<Player>(player);

  // Keep stateRef synced with props
  useEffect(() => {
    stateRef.current.player = player;
    stateRef.current.stats = stats;
    stateRef.current.inventory = inventory;
    stateRef.current.isAnyWindowOpen = isAnyWindowOpen;
    lastSyncedPlayerRef.current = { ...player };

    if (isAnyWindowOpen) {
      stateRef.current.keys = { w: false, a: false, s: false, d: false };
    }
  }, [player, stats, inventory, isAnyWindowOpen]);

  // Initial Map Generation (Boulders, Grass, Fireflies, Enemies)
  useEffect(() => {
    const boulders: Boulder[] = [];
    const trees: Tree[] = [];
    const ruinProps: RuinProp[] = [];
    const waterBodies: WaterBody[] = [];
    const decorProps: DecorProp[] = [];
    const grassTufts: GrassTuft[] = [];
    const fireflies: Firefly[] = [];
    const enemies: Enemy[] = [];

    // Water Bodies (Forest Pond, Swamp Bog, Magma Lake, Crystal Lake)
    const spawnCenterX = MAP_SIZE / 2;
    const spawnCenterY = MAP_SIZE / 2;

    waterBodies.push(
      { id: 'forest_pond', x: MAP_SIZE * 0.25, y: MAP_SIZE * 0.25, radiusX: 180, radiusY: 130, type: 'clear_pond' },
      { id: 'swamp_bog', x: MAP_SIZE * 0.25, y: MAP_SIZE * 0.75, radiusX: 200, radiusY: 140, type: 'poison_bog' },
      { id: 'magma_lake', x: MAP_SIZE * 0.75, y: MAP_SIZE * 0.75, radiusX: 220, radiusY: 150, type: 'magma_pool' },
      { id: 'crystal_lake', x: MAP_SIZE * 0.75, y: MAP_SIZE * 0.25, radiusX: 190, radiusY: 120, type: 'clear_pond' }
    );

    // Generate Trees across Biomes
    // 1. Forest Trees (NW)
    for (let i = 0; i < 90; i++) {
      const tx = 100 + Math.random() * (MAP_SIZE * 0.45 - 100);
      const ty = 100 + Math.random() * (MAP_SIZE * 0.45 - 100);
      if (Math.hypot(tx - MAP_SIZE * 0.25, ty - MAP_SIZE * 0.25) < 200) continue; // distance from pond
      if (Math.hypot(tx - spawnCenterX, ty - spawnCenterY) < 300) continue; // distance from spawn
      trees.push({
        id: `tree_f_${i}`,
        x: tx,
        y: ty,
        radius: 35 + Math.random() * 15,
        type: Math.random() < 0.65 ? 'pine' : 'oak',
        scale: 0.9 + Math.random() * 0.35,
      });
    }

    // 2. Crystal Pine Trees in Ancient Ruins (NE)
    for (let i = 0; i < 60; i++) {
      const tx = MAP_SIZE * 0.55 + Math.random() * (MAP_SIZE * 0.42);
      const ty = 100 + Math.random() * (MAP_SIZE * 0.45 - 100);
      trees.push({
        id: `tree_r_${i}`,
        x: tx,
        y: ty,
        radius: 30 + Math.random() * 15,
        type: 'crystal_pine',
        scale: 0.85 + Math.random() * 0.3,
      });
    }

    // 3. Dead Swamp Trees (SW)
    for (let i = 0; i < 60; i++) {
      const tx = 100 + Math.random() * (MAP_SIZE * 0.45 - 100);
      const ty = MAP_SIZE * 0.55 + Math.random() * (MAP_SIZE * 0.42);
      if (Math.hypot(tx - MAP_SIZE * 0.25, ty - MAP_SIZE * 0.75) < 220) continue;
      trees.push({
        id: `tree_s_${i}`,
        x: tx,
        y: ty,
        radius: 32 + Math.random() * 15,
        type: 'dead_swamp',
        scale: 0.9 + Math.random() * 0.35,
      });
    }

    // Generate Ruin Props & Spawn Sanctuary
    // Ancient Ruins Pillars & Statues (NE)
    for (let i = 0; i < 45; i++) {
      const rx = MAP_SIZE * 0.55 + Math.random() * (MAP_SIZE * 0.4);
      const ry = 150 + Math.random() * (MAP_SIZE * 0.4);
      const types: ('pillar_intact' | 'pillar_broken' | 'brazier' | 'runic_slab' | 'statue')[] = [
        'pillar_intact', 'pillar_broken', 'brazier', 'runic_slab', 'statue'
      ];
      const pType = types[Math.floor(Math.random() * types.length)];
      ruinProps.push({
        id: `ruin_p_${i}`,
        x: rx,
        y: ry,
        type: pType,
        brazierColor: '#3b82f6',
        scale: 0.9 + Math.random() * 0.35,
      });
    }

    // Boss Altar Braziers (SE)
    const bossAltarX = MAP_SIZE * 0.75;
    const bossAltarY = MAP_SIZE * 0.75;
    ruinProps.push(
      { id: 'boss_brazier_1', x: bossAltarX - 80, y: bossAltarY - 80, type: 'brazier', brazierColor: '#ef4444', scale: 1.25 },
      { id: 'boss_brazier_2', x: bossAltarX + 80, y: bossAltarY - 80, type: 'brazier', brazierColor: '#ef4444', scale: 1.25 },
      { id: 'boss_brazier_3', x: bossAltarX - 80, y: bossAltarY + 80, type: 'brazier', brazierColor: '#ef4444', scale: 1.25 },
      { id: 'boss_brazier_4', x: bossAltarX + 80, y: bossAltarY + 80, type: 'brazier', brazierColor: '#ef4444', scale: 1.25 }
    );

    // Decor Props (Flowers, Mushrooms, Bushes, Crates, Magma Crystals)
    // Wildflowers & Bushes in Forest NW
    for (let i = 0; i < 250; i++) {
      const dx = 100 + Math.random() * (MAP_SIZE * 0.45 - 100);
      const dy = 100 + Math.random() * (MAP_SIZE * 0.45 - 100);
      if (Math.hypot(dx - spawnCenterX, dy - spawnCenterY) < 250) continue;
      const fTypes: ('flower_red' | 'flower_blue' | 'flower_lavender' | 'bush')[] = [
        'flower_red', 'flower_blue', 'flower_lavender', 'bush'
      ];
      decorProps.push({
        id: `decor_f_${i}`,
        x: dx,
        y: dy,
        type: fTypes[Math.floor(Math.random() * fTypes.length)],
        scale: 0.8 + Math.random() * 0.4,
        swayOffset: Math.random() * Math.PI * 2,
      });
    }

    // Glowing Mushrooms in Swamp SW & Ruins NE
    for (let i = 0; i < 120; i++) {
      const isSwamp = Math.random() < 0.6;
      const dx = isSwamp ? 100 + Math.random() * (MAP_SIZE * 0.45 - 100) : MAP_SIZE * 0.55 + Math.random() * (MAP_SIZE * 0.4);
      const dy = isSwamp ? MAP_SIZE * 0.55 + Math.random() * (MAP_SIZE * 0.4) : 100 + Math.random() * (MAP_SIZE * 0.45 - 100);
      decorProps.push({
        id: `decor_m_${i}`,
        x: dx,
        y: dy,
        type: isSwamp ? 'shroom_poison' : 'shroom_glow',
        scale: 0.9 + Math.random() * 0.4,
        swayOffset: Math.random() * Math.PI * 2,
      });
    }

    // Magma Crystals SE
    for (let i = 0; i < 70; i++) {
      const dx = MAP_SIZE * 0.55 + Math.random() * (MAP_SIZE * 0.4);
      const dy = MAP_SIZE * 0.55 + Math.random() * (MAP_SIZE * 0.4);
      decorProps.push({
        id: `decor_c_${i}`,
        x: dx,
        y: dy,
        type: 'magma_crystal',
        scale: 0.8 + Math.random() * 0.5,
      });
    }

    // 1. Generate Boulders (Валуны)
    for (let i = 0; i < 120; i++) {
      const radius = 25 + Math.random() * 45; // Varying sizes
      let x = 100 + Math.random() * (MAP_SIZE - 200);
      let y = 100 + Math.random() * (MAP_SIZE - 200);

      // Keep distance from center spawn
      if (Math.hypot(x - spawnCenterX, y - spawnCenterY) < 300) {
        x += 400;
      }

      boulders.push({
        id: `boulder_${i}`,
        x,
        y,
        radius,
        type: radius > 50 ? 'large' : radius > 35 ? 'medium' : 'small',
        color: ['#334155', '#475569', '#1e293b', '#3a4252'][Math.floor(Math.random() * 4)],
      });
    }

    // 2. Generate Grass Tufts (Only in Forest & Swamp Biomes)
    for (let i = 0; i < 350; i++) {
      const isForest = Math.random() < 0.65;
      const gx = isForest
        ? 100 + Math.random() * (MAP_SIZE * 0.45 - 100)
        : 100 + Math.random() * (MAP_SIZE * 0.45 - 100);
      const gy = isForest
        ? 100 + Math.random() * (MAP_SIZE * 0.45 - 100)
        : MAP_SIZE * 0.55 + Math.random() * (MAP_SIZE * 0.45 - 100);

      // Keep distance from spawn sanctuary
      if (Math.hypot(gx - spawnCenterX, gy - spawnCenterY) < 280) continue;

      grassTufts.push({
        x: gx,
        y: gy,
        size: 7 + Math.random() * 6,
        swayOffset: Math.random() * Math.PI * 2,
        swaySpeed: 1.5 + Math.random() * 1.5,
        color: ['#15803d', '#166534', '#22c55e', '#16a34a'][Math.floor(Math.random() * 4)],
      });
    }

    // 3. Generate Fireflies (Светлячки / Сверчки)
    for (let i = 0; i < 150; i++) {
      fireflies.push({
        x: Math.random() * MAP_SIZE,
        y: Math.random() * MAP_SIZE,
        vx: (Math.random() - 0.5) * 20,
        vy: (Math.random() - 0.5) * 20,
        size: 2 + Math.random() * 2.5,
        alpha: 0.3 + Math.random() * 0.7,
        pulseOffset: Math.random() * Math.PI * 2,
        glowRadius: 10 + Math.random() * 15,
      });
    }

    // Helper to spawn initial enemies
    const spawnInitialEnemies = () => {
      // 1. NW BIOME: EMERALD FOREST (Лес)
      for (let i = 0; i < 28; i++) {
        const x = 200 + Math.random() * (MAP_SIZE / 2 - 350);
        const y = 200 + Math.random() * (MAP_SIZE / 2 - 350);
        if (Math.hypot(x - spawnCenterX, y - spawnCenterY) < 400) continue;

        enemies.push({
          id: `boar_${i}_${Date.now()}`,
          type: 'boar',
          name: 'Дикий Кабан',
          x,
          y,
          vx: 0,
          vy: 0,
          hp: 80,
          maxHp: 80,
          damage: 18,
          speed: 130,
          agroRadius: 140,
          attackRadius: 38,
          attackCooldown: 1.2,
          lastAttackTime: 0,
          state: 'IDLE',
          spawnX: x,
          spawnY: y,
          patrolTargetX: x,
          patrolTargetY: y,
          alertTimer: 0,
          stateTimer: Math.random() * 3,
          facing: 'left',
          size: 26,
          rank: 'normal',
          biome: 'forest',
        });
      }

      for (let i = 0; i < 30; i++) {
        const x = 200 + Math.random() * (MAP_SIZE / 2 - 350);
        const y = 200 + Math.random() * (MAP_SIZE / 2 - 350);
        if (Math.hypot(x - spawnCenterX, y - spawnCenterY) < 400) continue;

        enemies.push({
          id: `slime_${i}_${Date.now()}`,
          type: 'slime',
          name: 'Ядовитый Слизень',
          x,
          y,
          vx: 0,
          vy: 0,
          hp: 55,
          maxHp: 55,
          damage: 12,
          speed: 85,
          agroRadius: 160,
          attackRadius: 180,
          attackCooldown: 1.8,
          lastAttackTime: 0,
          state: 'IDLE',
          spawnX: x,
          spawnY: y,
          patrolTargetX: x,
          patrolTargetY: y,
          alertTimer: 0,
          stateTimer: Math.random() * 3,
          facing: 'left',
          size: 20,
          rank: 'normal',
          biome: 'forest',
        });
      }

      // NW ELITES (2x)
      for (let e = 0; e < 2; e++) {
        const ex = 500 + e * 600;
        const ey = 500 + e * 400;
        enemies.push({
          id: `elite_boar_${e}_${Date.now()}`,
          type: 'elite_boar',
          name: 'Элитный Свирепый Вепрь',
          x: ex,
          y: ey,
          vx: 0,
          vy: 0,
          hp: 340,
          maxHp: 340,
          damage: 30,
          speed: 145,
          agroRadius: 170,
          attackRadius: 42,
          attackCooldown: 1.0,
          lastAttackTime: 0,
          state: 'IDLE',
          spawnX: ex,
          spawnY: ey,
          patrolTargetX: ex,
          patrolTargetY: ey,
          alertTimer: 0,
          stateTimer: 0,
          facing: 'left',
          size: 36,
          rank: 'elite',
          biome: 'forest',
          auraColor: '#4ade80',
        });
      }

      // NW BOSS (1040, 1040)
      const nwBossX = MAP_SIZE * 0.25;
      const nwBossY = MAP_SIZE * 0.25;
      enemies.push({
        id: `boss_forest_${Date.now()}`,
        type: 'boss_forest_guardian',
        name: 'Древний Страж Леса',
        x: nwBossX,
        y: nwBossY,
        vx: 0,
        vy: 0,
        hp: 980,
        maxHp: 980,
        damage: 42,
        speed: 140,
        agroRadius: 220,
        attackRadius: 55,
        attackCooldown: 0.9,
        lastAttackTime: 0,
        state: 'IDLE',
        spawnX: nwBossX,
        spawnY: nwBossY,
        patrolTargetX: nwBossX,
        patrolTargetY: nwBossY,
        alertTimer: 0,
        stateTimer: 0,
        facing: 'left',
        size: 54,
        rank: 'boss',
        biome: 'forest',
        auraColor: '#22c55e',
        specialAbilityCooldown: 4.5,
        lastSpecialAbilityTime: 0,
      });

      // 2. NE BIOME: FROZEN PEAKS (Снежный Биом)
      for (let i = 0; i < 26; i++) {
        const x = MAP_SIZE / 2 + 150 + Math.random() * (MAP_SIZE / 2 - 350);
        const y = 200 + Math.random() * (MAP_SIZE / 2 - 350);
        if (Math.hypot(x - spawnCenterX, y - spawnCenterY) < 400) continue;

        enemies.push({
          id: `polar_bear_${i}_${Date.now()}`,
          type: 'polar_bear',
          name: 'Белый Медведь',
          x,
          y,
          vx: 0,
          vy: 0,
          hp: 140,
          maxHp: 140,
          damage: 26,
          speed: 125,
          agroRadius: 165,
          attackRadius: 42,
          attackCooldown: 1.3,
          lastAttackTime: 0,
          state: 'IDLE',
          spawnX: x,
          spawnY: y,
          patrolTargetX: x,
          patrolTargetY: y,
          alertTimer: 0,
          stateTimer: Math.random() * 3,
          facing: 'left',
          size: 32,
          rank: 'normal',
          biome: 'snow',
        });
      }

      // NE ELITES (2x)
      for (let e = 0; e < 2; e++) {
        const ex = MAP_SIZE / 2 + 400 + e * 500;
        const ey = 400 + e * 500;
        enemies.push({
          id: `elite_frost_golem_${e}_${Date.now()}`,
          type: 'elite_frost_golem',
          name: 'Элитный Морозный Голем',
          x: ex,
          y: ey,
          vx: 0,
          vy: 0,
          hp: 420,
          maxHp: 420,
          damage: 36,
          speed: 110,
          agroRadius: 180,
          attackRadius: 48,
          attackCooldown: 1.2,
          lastAttackTime: 0,
          state: 'IDLE',
          spawnX: ex,
          spawnY: ey,
          patrolTargetX: ex,
          patrolTargetY: ey,
          alertTimer: 0,
          stateTimer: 0,
          facing: 'left',
          size: 40,
          rank: 'elite',
          biome: 'snow',
          auraColor: '#38bdf8',
        });
      }

      // NE BOSS (3120, 1040)
      const neBossX = MAP_SIZE * 0.75;
      const neBossY = MAP_SIZE * 0.25;
      enemies.push({
        id: `boss_snow_${Date.now()}`,
        type: 'boss_frost_king',
        name: 'Ледяной Исполин - Король Зимы',
        x: neBossX,
        y: neBossY,
        vx: 0,
        vy: 0,
        hp: 1300,
        maxHp: 1300,
        damage: 52,
        speed: 125,
        agroRadius: 230,
        attackRadius: 60,
        attackCooldown: 1.0,
        lastAttackTime: 0,
        state: 'IDLE',
        spawnX: neBossX,
        spawnY: neBossY,
        patrolTargetX: neBossX,
        patrolTargetY: neBossY,
        alertTimer: 0,
        stateTimer: 0,
        facing: 'left',
        size: 58,
        rank: 'boss',
        biome: 'snow',
        auraColor: '#0284c7',
        specialAbilityCooldown: 4.0,
        lastSpecialAbilityTime: 0,
      });

      // 3. SW BIOME: ANCIENT CRYPTS & SWAMP (Гнилые Болота)
      for (let i = 0; i < 20; i++) {
        const x = 200 + Math.random() * (MAP_SIZE / 2 - 350);
        const y = MAP_SIZE / 2 + 150 + Math.random() * (MAP_SIZE / 2 - 350);
        if (Math.hypot(x - spawnCenterX, y - spawnCenterY) < 400) continue;

        enemies.push({
          id: `skeleton_mage_${i}_${Date.now()}`,
          type: 'skeleton_mage',
          name: 'Скелет-Маг',
          x,
          y,
          vx: 0,
          vy: 0,
          hp: 75,
          maxHp: 75,
          damage: 22,
          speed: 105,
          agroRadius: 175,
          attackRadius: 195,
          attackCooldown: 1.6,
          lastAttackTime: 0,
          state: 'IDLE',
          spawnX: x,
          spawnY: y,
          patrolTargetX: x,
          patrolTargetY: y,
          alertTimer: 0,
          stateTimer: Math.random() * 3,
          facing: 'left',
          size: 24,
          rank: 'normal',
          biome: 'swamp',
        });
      }

      for (let i = 0; i < 22; i++) {
        const x = 200 + Math.random() * (MAP_SIZE / 2 - 350);
        const y = MAP_SIZE / 2 + 150 + Math.random() * (MAP_SIZE / 2 - 350);
        if (Math.hypot(x - spawnCenterX, y - spawnCenterY) < 400) continue;

        enemies.push({
          id: `skeleton_archer_${i}_${Date.now()}`,
          type: 'skeleton_archer',
          name: 'Скелет-Лучник',
          x,
          y,
          vx: 0,
          vy: 0,
          hp: 70,
          maxHp: 70,
          damage: 20,
          speed: 120,
          agroRadius: 180,
          attackRadius: 220,
          attackCooldown: 1.4,
          lastAttackTime: 0,
          state: 'IDLE',
          spawnX: x,
          spawnY: y,
          patrolTargetX: x,
          patrolTargetY: y,
          alertTimer: 0,
          stateTimer: Math.random() * 3,
          facing: 'left',
          size: 24,
          rank: 'normal',
          biome: 'swamp',
        });
      }

      // SW ELITES (2x)
      for (let e = 0; e < 2; e++) {
        const ex = 400 + e * 600;
        const ey = MAP_SIZE / 2 + 300 + e * 500;
        enemies.push({
          id: `elite_shadow_knight_${e}_${Date.now()}`,
          type: 'elite_shadow_knight',
          name: 'Элитный Теневой Рыцарь',
          x: ex,
          y: ey,
          vx: 0,
          vy: 0,
          hp: 460,
          maxHp: 460,
          damage: 42,
          speed: 120,
          agroRadius: 195,
          attackRadius: 45,
          attackCooldown: 1.1,
          lastAttackTime: 0,
          state: 'IDLE',
          spawnX: ex,
          spawnY: ey,
          patrolTargetX: ex,
          patrolTargetY: ey,
          alertTimer: 0,
          stateTimer: 0,
          facing: 'left',
          size: 42,
          rank: 'elite',
          biome: 'swamp',
          auraColor: '#c084fc',
        });
      }

      // SW BOSS (1040, 3120)
      const swBossX = MAP_SIZE * 0.25;
      const swBossY = MAP_SIZE * 0.75;
      enemies.push({
        id: `boss_swamp_${Date.now()}`,
        type: 'boss_necromancer',
        name: 'Король-Лич Древних Руин',
        x: swBossX,
        y: swBossY,
        vx: 0,
        vy: 0,
        hp: 1450,
        maxHp: 1450,
        damage: 58,
        speed: 120,
        agroRadius: 240,
        attackRadius: 210, // Ranged necromancy blast
        attackCooldown: 1.1,
        lastAttackTime: 0,
        state: 'IDLE',
        spawnX: swBossX,
        spawnY: swBossY,
        patrolTargetX: swBossX,
        patrolTargetY: swBossY,
        alertTimer: 0,
        stateTimer: 0,
        facing: 'left',
        size: 60,
        rank: 'boss',
        biome: 'swamp',
        auraColor: '#a855f7',
        specialAbilityCooldown: 3.8,
        lastSpecialAbilityTime: 0,
      });

      // 4. SE BIOME: MAGMA WASTES & FORTRSS (Вулкан и Форт Орков)
      for (let i = 0; i < 22; i++) {
        const x = MAP_SIZE / 2 + 150 + Math.random() * (MAP_SIZE / 2 - 350);
        const y = MAP_SIZE / 2 + 150 + Math.random() * (MAP_SIZE / 2 - 350);
        if (Math.hypot(x - spawnCenterX, y - spawnCenterY) < 400) continue;

        enemies.push({
          id: `goblin_${i}_${Date.now()}`,
          type: 'goblin',
          name: 'Гоблин-Разбойник',
          x,
          y,
          vx: 0,
          vy: 0,
          hp: 80,
          maxHp: 80,
          damage: 18,
          speed: 140,
          agroRadius: 155,
          attackRadius: 36,
          attackCooldown: 1.1,
          lastAttackTime: 0,
          state: 'IDLE',
          spawnX: x,
          spawnY: y,
          patrolTargetX: x,
          patrolTargetY: y,
          alertTimer: 0,
          stateTimer: Math.random() * 3,
          facing: 'left',
          size: 22,
          rank: 'normal',
          biome: 'volcano',
        });
      }

      for (let i = 0; i < 18; i++) {
        const x = MAP_SIZE / 2 + 150 + Math.random() * (MAP_SIZE / 2 - 350);
        const y = MAP_SIZE / 2 + 150 + Math.random() * (MAP_SIZE / 2 - 350);
        if (Math.hypot(x - spawnCenterX, y - spawnCenterY) < 400) continue;

        enemies.push({
          id: `orc_${i}_${Date.now()}`,
          type: 'orc',
          name: 'Орк-Воин',
          x,
          y,
          vx: 0,
          vy: 0,
          hp: 175,
          maxHp: 175,
          damage: 30,
          speed: 110,
          agroRadius: 170,
          attackRadius: 44,
          attackCooldown: 1.4,
          lastAttackTime: 0,
          state: 'IDLE',
          spawnX: x,
          spawnY: y,
          patrolTargetX: x,
          patrolTargetY: y,
          alertTimer: 0,
          stateTimer: Math.random() * 3,
          facing: 'left',
          size: 34,
          rank: 'normal',
          biome: 'volcano',
        });
      }

      // SE ELITES (2x)
      for (let e = 0; e < 2; e++) {
        const ex = MAP_SIZE / 2 + 300 + e * 600;
        const ey = MAP_SIZE / 2 + 400 + e * 500;
        enemies.push({
          id: `elite_magma_berserker_${e}_${Date.now()}`,
          type: 'elite_magma_berserker',
          name: 'Элитный Вождь Огненного Клана',
          x: ex,
          y: ey,
          vx: 0,
          vy: 0,
          hp: 520,
          maxHp: 520,
          damage: 48,
          speed: 130,
          agroRadius: 200,
          attackRadius: 48,
          attackCooldown: 1.0,
          lastAttackTime: 0,
          state: 'IDLE',
          spawnX: ex,
          spawnY: ey,
          patrolTargetX: ex,
          patrolTargetY: ey,
          alertTimer: 0,
          stateTimer: 0,
          facing: 'left',
          size: 44,
          rank: 'elite',
          biome: 'volcano',
          auraColor: '#f97316',
        });
      }

      // SE BOSS (3120, 3120)
      const seBossX = MAP_SIZE * 0.75;
      const seBossY = MAP_SIZE * 0.75;
      enemies.push({
        id: `boss_volcano_${Date.now()}`,
        type: 'boss_magma_demon',
        name: 'Лавовый Владыка - Огненный Демон',
        x: seBossX,
        y: seBossY,
        vx: 0,
        vy: 0,
        hp: 1750,
        maxHp: 1750,
        damage: 72,
        speed: 135,
        agroRadius: 250,
        attackRadius: 200, // Ranged magma blast
        attackCooldown: 0.9,
        lastAttackTime: 0,
        state: 'IDLE',
        spawnX: seBossX,
        spawnY: seBossY,
        patrolTargetX: seBossX,
        patrolTargetY: seBossY,
        alertTimer: 0,
        stateTimer: 0,
        facing: 'left',
        size: 64,
        rank: 'boss',
        biome: 'volcano',
        auraColor: '#ef4444',
        specialAbilityCooldown: 3.2,
        lastSpecialAbilityTime: 0,
      });
    };

    spawnInitialEnemies();

    stateRef.current.boulders = boulders;
    stateRef.current.trees = trees;
    stateRef.current.ruinProps = ruinProps;
    stateRef.current.waterBodies = waterBodies;
    stateRef.current.decorProps = decorProps;
    stateRef.current.grassTufts = grassTufts;
    stateRef.current.fireflies = fireflies;
    stateRef.current.enemies = enemies;
  }, []);

  // Handle Input Events (Keyboard WASD, E, I, K, 1-4 and Left Mouse Click)
  useEffect(() => {
    const executeSkillBySlot = (slotIndex: number) => {
      const { player, stats, mouseWorldPos, enemies, projectiles, particles, floatingTexts } = stateRef.current;
      if (stateRef.current.isAnyWindowOpen) return;

      const skillId = player.hotbar[slotIndex];
      if (!skillId) return;

      const skill = getSkillById(skillId);
      if (!skill || skill.type !== 'active') return;

      const now = performance.now() / 1000;
      const lastCast = player.skillCooldowns[skillId] || 0;
      const cooldown = skill.cooldown || 0.5;
      const mpCost = skill.mpCost || 0;

      if (now - lastCast < cooldown) return;

      if (player.mp < mpCost) {
        floatingTexts.push({
          id: 'nomp_' + Math.random(),
          x: player.x,
          y: player.y - 30,
          text: 'Недостаточно MP!',
          color: '#38bdf8',
          life: 0.8,
          maxLife: 0.8,
          vy: -25,
        });
        return;
      }

      // Deduct MP & set skill cooldown
      player.mp -= mpCost;
      player.skillCooldowns[skillId] = now;
      player.isAttacking = true;
      player.attackProgress = 0;

      // Calculate direction towards cursor
      const dx = mouseWorldPos.x - player.x;
      const dy = mouseWorldPos.y - player.y;
      const angle = Math.atan2(dy, dx);
      player.facingX = Math.cos(angle);
      player.facingY = Math.sin(angle);

      // Execute specific skill effect
      const skillRank = (player.skillLevels && player.skillLevels[skillId]) || 1;
      const rankMult = 1 + (skillRank - 1) * 0.15;

      switch (skillId) {
        // --- WARRIOR SKILLS ---
        case 'warrior_mortal_strike':
        case 'warrior_cleave': {
          enemies.forEach((enemy) => {
            const edx = enemy.x - player.x;
            const edy = enemy.y - player.y;
            const dist = Math.hypot(edx, edy);
            if (dist <= 120) {
              const enemyAngle = Math.atan2(edy, edx);
              let angleDiff = Math.abs(enemyAngle - angle);
              if (angleDiff > Math.PI) angleDiff = Math.PI * 2 - angleDiff;

              if (angleDiff <= Math.PI / 1.8) {
                const isCrit = Math.random() < stats.critChance;
                const damage = Math.round(stats.damage * 1.6 * rankMult * (isCrit ? 1.8 : 1.0));
                enemy.hp -= damage;
                enemy.isHit = true;
                enemy.state = 'AGGRO';

                for (let p = 0; p < 8; p++) {
                  particles.push({
                    x: enemy.x, y: enemy.y,
                    vx: (Math.random() - 0.5) * 150, vy: (Math.random() - 0.5) * 150,
                    color: isCrit ? '#f59e0b' : '#ef4444', size: 3 + Math.random() * 3, life: 0.3, maxLife: 0.3,
                  });
                }
                floatingTexts.push({
                  id: 'dmg_' + Math.random(), x: enemy.x, y: enemy.y - 20,
                  text: `${damage}${isCrit ? '!' : ''}`, color: isCrit ? '#f59e0b' : '#ef4444', life: 0.9, maxLife: 0.9, vy: -35,
                });
              }
            }
          });
          break;
        }

        case 'warrior_overpower': {
          enemies.forEach((enemy) => {
            const edx = enemy.x - player.x;
            const edy = enemy.y - player.y;
            const dist = Math.hypot(edx, edy);
            if (dist <= 130) {
              const enemyAngle = Math.atan2(edy, edx);
              let angleDiff = Math.abs(enemyAngle - angle);
              if (angleDiff > Math.PI) angleDiff = Math.PI * 2 - angleDiff;

              if (angleDiff <= Math.PI / 2) {
                const isCrit = Math.random() < stats.critChance;
                const damage = Math.round(stats.damage * 2.4 * rankMult * (isCrit ? 2.0 : 1.0));
                enemy.hp -= damage;
                enemy.isHit = true;
                enemy.state = 'AGGRO';

                for (let p = 0; p < 12; p++) {
                  particles.push({
                    x: enemy.x, y: enemy.y,
                    vx: (Math.random() - 0.5) * 200, vy: (Math.random() - 0.5) * 200,
                    color: '#f59e0b', size: 4, life: 0.3, maxLife: 0.3,
                  });
                }
                floatingTexts.push({
                  id: 'op_' + Math.random(), x: enemy.x, y: enemy.y - 20,
                  text: `СОКРУШЕНИЕ! ${damage}`, color: '#f59e0b', life: 1.0, maxLife: 1.0, vy: -30,
                });
              }
            }
          });
          break;
        }

        case 'warrior_bloodthirst': {
          let totalHeal = Math.round(25 * rankMult);
          player.hp = Math.min(stats.maxHp, player.hp + totalHeal);

          enemies.forEach((enemy) => {
            const dist = Math.hypot(enemy.x - player.x, enemy.y - player.y);
            if (dist <= 100) {
              const isCrit = Math.random() < stats.critChance;
              const damage = Math.round(stats.damage * 1.4 * rankMult * (isCrit ? 1.8 : 1.0));
              enemy.hp -= damage;
              enemy.isHit = true;
              enemy.state = 'AGGRO';

              for (let p = 0; p < 8; p++) {
                particles.push({
                  x: enemy.x, y: enemy.y,
                  vx: (Math.random() - 0.5) * 150, vy: (Math.random() - 0.5) * 150,
                  color: '#dc2626', size: 3.5, life: 0.3, maxLife: 0.3,
                });
              }
              floatingTexts.push({
                id: 'bt_' + Math.random(), x: enemy.x, y: enemy.y - 20,
                text: `${damage}`, color: '#dc2626', life: 0.9, maxLife: 0.9, vy: -30,
              });
            }
          });

          floatingTexts.push({
            id: 'btheal_' + Math.random(), x: player.x, y: player.y - 30,
            text: `+${totalHeal} HP`, color: '#22c55e', life: 1.0, maxLife: 1.0, vy: -25,
          });
          break;
        }

        case 'warrior_death_wish': {
          let healAmt = Math.round(45 * rankMult);
          player.hp = Math.min(stats.maxHp, player.hp + healAmt);

          enemies.forEach((enemy) => {
            const dist = Math.hypot(enemy.x - player.x, enemy.y - player.y);
            if (dist <= 140) {
              const damage = Math.round(stats.damage * 1.5 * rankMult);
              enemy.hp -= damage;
              enemy.isHit = true;
              enemy.state = 'AGGRO';

              for (let p = 0; p < 10; p++) {
                particles.push({
                  x: enemy.x, y: enemy.y,
                  vx: (Math.random() - 0.5) * 180, vy: (Math.random() - 0.5) * 180,
                  color: '#b91c1c', size: 4, life: 0.4, maxLife: 0.4,
                });
              }
            }
          });

          floatingTexts.push({
            id: 'dw_' + Math.random(), x: player.x, y: player.y - 35,
            text: `ЖАЖДА СМЕРТИ! +${healAmt} HP`, color: '#ef4444', life: 1.2, maxLife: 1.2, vy: -30,
          });
          break;
        }

        case 'warrior_shield_slam':
        case 'warrior_shield_charge': {
          enemies.forEach((enemy) => {
            const dist = Math.hypot(enemy.x - player.x, enemy.y - player.y);
            if (dist <= 120) {
              const isCrit = Math.random() < stats.critChance;
              const damage = Math.round(stats.damage * 1.3 * rankMult * (isCrit ? 1.8 : 1.0));
              enemy.hp -= damage;
              enemy.isHit = true;
              enemy.state = 'AGGRO';

              const eAngle = Math.atan2(enemy.y - player.y, enemy.x - player.x);
              enemy.x += Math.cos(eAngle) * 70;
              enemy.y += Math.sin(eAngle) * 70;

              for (let p = 0; p < 10; p++) {
                particles.push({
                  x: enemy.x, y: enemy.y,
                  vx: (Math.random() - 0.5) * 160, vy: (Math.random() - 0.5) * 160,
                  color: '#f59e0b', size: 4, life: 0.3, maxLife: 0.3,
                });
              }
              floatingTexts.push({
                id: 'slam_' + Math.random(), x: enemy.x, y: enemy.y - 20,
                text: `ОТБРОС! ${damage}`, color: '#f59e0b', life: 1.0, maxLife: 1.0, vy: -30,
              });
            }
          });
          break;
        }

        case 'warrior_last_stand':
        case 'warrior_battle_cry': {
          let healAmt = Math.round(60 * rankMult);
          player.hp = Math.min(stats.maxHp, player.hp + healAmt);

          enemies.forEach((enemy) => {
            const dist = Math.hypot(enemy.x - player.x, enemy.y - player.y);
            if (dist <= 130) {
              const eAngle = Math.atan2(enemy.y - player.y, enemy.x - player.x);
              enemy.x += Math.cos(eAngle) * 80;
              enemy.y += Math.sin(eAngle) * 80;
            }
          });

          for (let p = 0; p < 20; p++) {
            particles.push({
              x: player.x, y: player.y,
              vx: (Math.random() - 0.5) * 160, vy: (Math.random() - 0.5) * 160,
              color: '#fbbf24', size: 4 + Math.random() * 3, life: 0.5, maxLife: 0.5,
            });
          }
          floatingTexts.push({
            id: 'ls_' + Math.random(), x: player.x, y: player.y - 35,
            text: `ПОСЛЕДНИЙ РЫВОК! +${healAmt} HP`, color: '#fbbf24', life: 1.2, maxLife: 1.2, vy: -30,
          });
          break;
        }

        // --- MAGE SKILLS ---
        case 'mage_arcane_power': {
          let mpRestored = Math.round(45 * rankMult);
          player.mp = Math.min(stats.maxMp, player.mp + mpRestored);

          enemies.forEach((enemy) => {
            const dist = Math.hypot(enemy.x - player.x, enemy.y - player.y);
            if (dist <= 140) {
              const eAngle = Math.atan2(enemy.y - player.y, enemy.x - player.x);
              enemy.x += Math.cos(eAngle) * 90;
              enemy.y += Math.sin(eAngle) * 90;
            }
          });

          for (let p = 0; p < 20; p++) {
            particles.push({
              x: player.x, y: player.y,
              vx: (Math.random() - 0.5) * 200, vy: (Math.random() - 0.5) * 200,
              color: '#c084fc', size: 4, life: 0.5, maxLife: 0.5,
            });
          }
          floatingTexts.push({
            id: 'ap_' + Math.random(), x: player.x, y: player.y - 35,
            text: `МОЩЬ ТАЙНОЙ МАГИИ! +${mpRestored} MP`, color: '#c084fc', life: 1.2, maxLife: 1.2, vy: -30,
          });
          break;
        }

        case 'mage_arcane_blast':
        case 'mage_chain_lightning': {
          projectiles.push({
            id: 'ablast_' + Math.random(),
            x: player.x, y: player.y,
            vx: Math.cos(angle) * 700, vy: Math.sin(angle) * 700,
            radius: 14, damage: Math.round(stats.damage * 2.4 * rankMult),
            isPlayer: true, life: 1.2, maxLife: 1.2, color: '#c084fc', type: 'fireball',
          });
          break;
        }

        case 'mage_ignite':
        case 'mage_fireball': {
          projectiles.push({
            id: 'ignite_' + Math.random(),
            x: player.x, y: player.y,
            vx: Math.cos(angle) * 500, vy: Math.sin(angle) * 500,
            radius: 12, damage: Math.round(stats.damage * 1.7 * rankMult),
            isPlayer: true, life: 1.5, maxLife: 1.5, color: '#f97316', type: 'fireball',
          });
          break;
        }

        case 'mage_combustion': {
          enemies.forEach((enemy) => {
            const dist = Math.hypot(enemy.x - player.x, enemy.y - player.y);
            if (dist <= 150) {
              const isCrit = Math.random() < stats.critChance;
              const damage = Math.round(stats.damage * 2.0 * rankMult * (isCrit ? 2.0 : 1.0));
              enemy.hp -= damage;
              enemy.isHit = true;
              enemy.state = 'AGGRO';

              for (let p = 0; p < 12; p++) {
                particles.push({
                  x: enemy.x, y: enemy.y,
                  vx: (Math.random() - 0.5) * 200, vy: (Math.random() - 0.5) * 200,
                  color: '#ef4444', size: 4, life: 0.4, maxLife: 0.4,
                });
              }
              floatingTexts.push({
                id: 'comb_' + Math.random(), x: enemy.x, y: enemy.y - 20,
                text: `ЖАР! ${damage}`, color: '#f97316', life: 1.0, maxLife: 1.0, vy: -30,
              });
            }
          });
          break;
        }

        case 'mage_ice_block':
        case 'mage_mana_shield': {
          let healAmt = Math.round(50 * rankMult);
          player.hp = Math.min(stats.maxHp, player.hp + healAmt);

          enemies.forEach((enemy) => {
            const dist = Math.hypot(enemy.x - player.x, enemy.y - player.y);
            if (dist <= 150) {
              const eAngle = Math.atan2(enemy.y - player.y, enemy.x - player.x);
              enemy.x += Math.cos(eAngle) * 110;
              enemy.y += Math.sin(eAngle) * 110;
              enemy.speed = Math.max(30, enemy.speed * 0.5);
            }
          });

          for (let p = 0; p < 25; p++) {
            particles.push({
              x: player.x, y: player.y,
              vx: (Math.random() - 0.5) * 220, vy: (Math.random() - 0.5) * 220,
              color: '#38bdf8', size: 4, life: 0.5, maxLife: 0.5,
            });
          }
          floatingTexts.push({
            id: 'iblock_' + Math.random(), x: player.x, y: player.y - 35,
            text: `ЛЕДЯНОЙ БЛОК! +${healAmt} HP`, color: '#38bdf8', life: 1.2, maxLife: 1.2, vy: -30,
          });
          break;
        }

        case 'mage_frost_nova': {
          enemies.forEach((enemy) => {
            const dist = Math.hypot(enemy.x - player.x, enemy.y - player.y);
            if (dist <= 140) {
              const isCrit = Math.random() < stats.critChance;
              const damage = Math.round(stats.damage * 1.3 * rankMult * (isCrit ? 1.8 : 1.0));
              enemy.hp -= damage;
              enemy.isHit = true;
              enemy.state = 'AGGRO';
              enemy.speed = Math.max(30, enemy.speed * 0.5);

              for (let p = 0; p < 10; p++) {
                particles.push({
                  x: enemy.x, y: enemy.y,
                  vx: (Math.random() - 0.5) * 160, vy: (Math.random() - 0.5) * 160,
                  color: '#38bdf8', size: 3 + Math.random() * 3, life: 0.4, maxLife: 0.4,
                });
              }
              floatingTexts.push({
                id: 'frost_' + Math.random(), x: enemy.x, y: enemy.y - 20,
                text: `КОЛЬЦО ЛЬДА! ${damage}`, color: '#38bdf8', life: 1.0, maxLife: 1.0, vy: -30,
              });
            }
          });
          break;
        }

        case 'mage_ice_shards': {
          projectiles.push({
            id: 'shards_' + Math.random(),
            x: player.x, y: player.y,
            vx: Math.cos(angle) * 600, vy: Math.sin(angle) * 600,
            radius: 13, damage: Math.round(stats.damage * 2.3 * rankMult),
            isPlayer: true, life: 1.3, maxLife: 1.3, color: '#38bdf8', type: 'fireball',
          });
          break;
        }

        // --- ROGUE SKILLS ---
        case 'rogue_cold_blood':
        case 'rogue_swift': {
          const tpDist = 70;
          player.x += Math.cos(angle) * tpDist;
          player.y += Math.sin(angle) * tpDist;
          player.x = Math.max(50, Math.min(MAP_SIZE - 50, player.x));
          player.y = Math.max(50, Math.min(MAP_SIZE - 50, player.y));

          enemies.forEach((enemy) => {
            const dist = Math.hypot(enemy.x - player.x, enemy.y - player.y);
            if (dist <= 100) {
              const isCrit = Math.random() < Math.max(0.40, stats.critChance);
              const damage = Math.round(stats.damage * 1.8 * rankMult * (isCrit ? 2.0 : 1.0));
              enemy.hp -= damage;
              enemy.isHit = true;
              enemy.state = 'AGGRO';

              for (let p = 0; p < 8; p++) {
                particles.push({
                  x: enemy.x, y: enemy.y,
                  vx: (Math.random() - 0.5) * 180, vy: (Math.random() - 0.5) * 180,
                  color: '#a855f7', size: 3, life: 0.3, maxLife: 0.3,
                });
              }
              floatingTexts.push({
                id: 'cb_' + Math.random(), x: enemy.x, y: enemy.y - 20,
                text: `${damage}${isCrit ? ' КРИТ!' : ''}`, color: isCrit ? '#c084fc' : '#38bdf8', life: 1.0, maxLife: 1.0, vy: -35,
              });
            }
          });
          break;
        }

        case 'rogue_mutilate': {
          enemies.forEach((enemy) => {
            const dist = Math.hypot(enemy.x - player.x, enemy.y - player.y);
            if (dist <= 110) {
              const isCrit = Math.random() < stats.critChance;
              const damage = Math.round(stats.damage * 2.2 * rankMult * (isCrit ? 2.0 : 1.0));
              enemy.hp -= damage;
              enemy.isHit = true;
              enemy.state = 'AGGRO';

              for (let p = 0; p < 12; p++) {
                particles.push({
                  x: enemy.x, y: enemy.y,
                  vx: (Math.random() - 0.5) * 200, vy: (Math.random() - 0.5) * 200,
                  color: '#e11d48', size: 3.5, life: 0.3, maxLife: 0.3,
                });
              }
              floatingTexts.push({
                id: 'mut_' + Math.random(), x: enemy.x, y: enemy.y - 20,
                text: `МУТИРОВАНИЕ! ${damage}`, color: '#e11d48', life: 1.0, maxLife: 1.0, vy: -30,
              });
            }
          });
          break;
        }

        case 'rogue_adrenaline_rush': {
          const dashDist = 160;
          player.x += Math.cos(angle) * dashDist;
          player.y += Math.sin(angle) * dashDist;
          player.x = Math.max(50, Math.min(MAP_SIZE - 50, player.x));
          player.y = Math.max(50, Math.min(MAP_SIZE - 50, player.y));

          enemies.forEach((enemy) => {
            const dist = Math.hypot(enemy.x - player.x, enemy.y - player.y);
            if (dist <= 110) {
              const damage = Math.round(stats.damage * 1.7 * rankMult);
              enemy.hp -= damage;
              enemy.isHit = true;
              enemy.state = 'AGGRO';

              for (let p = 0; p < 8; p++) {
                particles.push({
                  x: enemy.x, y: enemy.y,
                  vx: (Math.random() - 0.5) * 180, vy: (Math.random() - 0.5) * 180,
                  color: '#eab308', size: 3.5, life: 0.3, maxLife: 0.3,
                });
              }
              floatingTexts.push({
                id: 'ar_' + Math.random(), x: enemy.x, y: enemy.y - 20,
                text: `АДРЕНАЛИН! ${damage}`, color: '#eab308', life: 1.0, maxLife: 1.0, vy: -30,
              });
            }
          });
          break;
        }

        case 'rogue_blade_flurry':
        case 'rogue_shuriken_storm': {
          const spreadAngles = [-0.35, -0.18, 0, 0.18, 0.35];
          spreadAngles.forEach((offset) => {
            const sAngle = angle + offset;
            projectiles.push({
              id: 'shuriken_' + Math.random(),
              x: player.x, y: player.y,
              vx: Math.cos(sAngle) * 520, vy: Math.sin(sAngle) * 520,
              radius: 7, damage: Math.round(stats.damage * 1.3 * rankMult),
              isPlayer: true, life: 1.3, maxLife: 1.3, color: '#a855f7', type: 'fireball',
            });
          });
          break;
        }

        case 'rogue_eviscerate': {
          enemies.forEach((enemy) => {
            const dist = Math.hypot(enemy.x - player.x, enemy.y - player.y);
            if (dist <= 110) {
              const isCrit = Math.random() < stats.critChance;
              const damage = Math.round(stats.damage * 2.6 * rankMult * (isCrit ? 2.0 : 1.0));
              enemy.hp -= damage;
              enemy.isHit = true;
              enemy.state = 'AGGRO';

              for (let p = 0; p < 14; p++) {
                particles.push({
                  x: enemy.x, y: enemy.y,
                  vx: (Math.random() - 0.5) * 220, vy: (Math.random() - 0.5) * 220,
                  color: '#9333ea', size: 4, life: 0.4, maxLife: 0.4,
                });
              }
              floatingTexts.push({
                id: 'evisc_' + Math.random(), x: enemy.x, y: enemy.y - 20,
                text: `ПОТРОШЕНИЕ! ${damage}`, color: '#c084fc', life: 1.0, maxLife: 1.0, vy: -30,
              });
            }
          });
          break;
        }

        case 'rogue_shadowstep':
        case 'rogue_shadow_step': {
          const tpDist = 210;
          player.x += Math.cos(angle) * tpDist;
          player.y += Math.sin(angle) * tpDist;
          player.x = Math.max(50, Math.min(MAP_SIZE - 50, player.x));
          player.y = Math.max(50, Math.min(MAP_SIZE - 50, player.y));

          enemies.forEach((enemy) => {
            const dist = Math.hypot(enemy.x - player.x, enemy.y - player.y);
            if (dist <= 100) {
              const damage = Math.round(stats.damage * 1.6 * rankMult);
              enemy.hp -= damage;
              enemy.isHit = true;
              enemy.state = 'AGGRO';
            }
          });

          for (let p = 0; p < 20; p++) {
            particles.push({
              x: player.x, y: player.y,
              vx: (Math.random() - 0.5) * 150, vy: (Math.random() - 0.5) * 150,
              color: '#a855f7', size: 4, life: 0.4, maxLife: 0.4,
            });
          }
          floatingTexts.push({
            id: 'sstep_' + Math.random(), x: player.x, y: player.y - 30,
            text: 'ШАГ СКВОЗЬ ТЕНЬ!', color: '#c084fc', life: 1.0, maxLife: 1.0, vy: -25,
          });
          break;
        }

        case 'rogue_rupture':
        case 'rogue_poison_dagger': {
          projectiles.push({
            id: 'rupture_' + Math.random(),
            x: player.x, y: player.y,
            vx: Math.cos(angle) * 550, vy: Math.sin(angle) * 550,
            radius: 8, damage: Math.round(stats.damage * 1.6 * rankMult),
            isPlayer: true, life: 1.5, maxLife: 1.5, color: '#22c55e', type: 'poison_blob',
          });
          break;
        }
      }

      setPlayer({ ...player });
    };

    if (castHotbarSkillRef) {
      castHotbarSkillRef.current = executeSkillBySlot;
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      const targetTag = (e.target as HTMLElement)?.tagName?.toLowerCase();
      if (targetTag === 'input' || targetTag === 'textarea' || targetTag === 'select') {
        return;
      }

      const key = e.key.toLowerCase();

      // If any window is open, ignore movement and pickup, but allow closing/toggling
      if (stateRef.current.isAnyWindowOpen) {
        if (key === 'escape') {
          setIsMapExpanded(false);
        }
        return;
      }

      // STRICT REQUIREMENT: ONLY WASD (Arrow keys explicitly ignored)
      if (key === 'w' || key === 'ц') stateRef.current.keys.w = true;
      if (key === 'a' || key === 'ф') stateRef.current.keys.a = true;
      if (key === 's' || key === 'ы') stateRef.current.keys.s = true;
      if (key === 'd' || key === 'в') stateRef.current.keys.d = true;

      // E Key - Pick up nearest item OR toggle inventory
      if (key === 'e' || key === 'у') {
        const { player, droppedItems, inventory } = stateRef.current;
        // Find closest dropped item within 60px radius
        let closestIndex = -1;
        let closestDist = 60; // 60px radius requirement

        droppedItems.forEach((dItem, idx) => {
          const dist = Math.hypot(dItem.x - player.x, dItem.y - player.y);
          if (dist < closestDist) {
            closestDist = dist;
            closestIndex = idx;
          }
        });

        if (closestIndex !== -1) {
          // Pickup item!
          const itemToPick = droppedItems[closestIndex].item;
          const firstEmpty = inventory.findIndex((slot) => slot === null);

          if (firstEmpty !== -1) {
            const nextInv = [...inventory];
            nextInv[firstEmpty] = itemToPick;
            setInventory(nextInv);

            // Floating text feedback
            stateRef.current.floatingTexts.push({
              id: 'pickup_' + Math.random(),
              x: player.x,
              y: player.y - 30,
              text: `+ ${itemToPick.name}`,
              color: RARITY_COLOR[itemToPick.rarity],
              life: 1.2,
              maxLife: 1.2,
              vy: -25,
            });

            // Remove dropped item
            droppedItems.splice(closestIndex, 1);
          } else {
            // Inventory full
            stateRef.current.floatingTexts.push({
              id: 'full_' + Math.random(),
              x: player.x,
              y: player.y - 30,
              text: 'Инвентарь полон!',
              color: '#f43f5e',
              life: 1.0,
              maxLife: 1.0,
              vy: -20,
            });
          }
        } else {
          // If no item nearby, toggle inventory
          onOpenInventory();
        }
      }

      // I Key - Inventory
      if (key === 'i' || key === 'ш') {
        onOpenInventory();
      }

      // K Key - Skill Tree Modal
      if (key === 'k' || key === 'л') {
        if (onOpenSkillTree) onOpenSkillTree();
      }

      // 1, 2, 3, 4 Keys - Skill Hotbar Slots
      if (key === '1') executeSkillBySlot(0);
      if (key === '2') executeSkillBySlot(1);
      if (key === '3') executeSkillBySlot(2);
      if (key === '4') executeSkillBySlot(3);

      // M Key - Toggle Expanded Map
      if (key === 'm' || key === 'ь') {
        setIsMapExpanded((prev) => !prev);
      }

      // Escape Key - Close Expanded Map
      if (key === 'escape') {
        setIsMapExpanded(false);
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      if (key === 'w' || key === 'ц') stateRef.current.keys.w = false;
      if (key === 'a' || key === 'ф') stateRef.current.keys.a = false;
      if (key === 's' || key === 'ы') stateRef.current.keys.s = false;
      if (key === 'd' || key === 'в') stateRef.current.keys.d = false;
    };

    const handleMouseMove = (e: MouseEvent) => {
      if (!canvasRef.current) return;
      const rect = canvasRef.current.getBoundingClientRect();
      const mouseX = e.clientX - rect.left;
      const mouseY = e.clientY - rect.top;

      stateRef.current.mousePos = { x: mouseX, y: mouseY };

      // Convert screen pos to world pos using camera offset clamped to map boundaries
      const { camX, camY } = getCamPos(
        stateRef.current.player.x,
        stateRef.current.player.y,
        rect.width,
        rect.height
      );

      stateRef.current.mouseWorldPos = {
        x: mouseX + camX,
        y: mouseY + camY,
      };
    };

    const handleMouseDown = (e: MouseEvent) => {
      // STRICT REQUIREMENT: Attack ONLY on Left Mouse Button (e.button === 0)
      if (e.button !== 0) return;

      // STRICT REQUIREMENT: Do NOT attack if any UI modal/window is open
      if (stateRef.current.isAnyWindowOpen) return;

      // Do NOT attack if clicking on interactive UI elements or non-canvas targets
      const targetEl = e.target as HTMLElement | null;
      if (targetEl && targetEl !== canvasRef.current) {
        if (
          targetEl.closest(
            'button, input, select, textarea, [role="button"], [role="dialog"], .pointer-events-auto'
          )
        ) {
          return;
        }
      }

      // If a skill is assigned to hotbar slot 1, cast it on left click
      if (stateRef.current.player.hotbar[0]) {
        executeSkillBySlot(0);
        return;
      }

      const { player, stats, mouseWorldPos } = stateRef.current;
      const now = performance.now() / 1000;

      // Determine MP cost for class skill
      let mpCost = 0;
      if (player.characterClass === 'warrior') mpCost = 20;
      if (player.characterClass === 'mage') mpCost = 15;
      if (player.characterClass === 'rogue') mpCost = 10;

      // Check MP & Cooldown
      if (player.mp < mpCost) {
        stateRef.current.floatingTexts.push({
          id: 'nomp_' + Math.random(),
          x: player.x,
          y: player.y - 30,
          text: 'Недостаточно MP!',
          color: '#38bdf8',
          life: 0.8,
          maxLife: 0.8,
          vy: -25,
        });
        return;
      }

      if (now - player.lastAttackTime < 0.35) return; // Attack cooldown

      // Consume MP & update last attack time
      player.mp -= mpCost;
      player.lastAttackTime = now;
      player.isAttacking = true;
      player.attackProgress = 0;

      // Facing angle towards cursor
      const dx = mouseWorldPos.x - player.x;
      const dy = mouseWorldPos.y - player.y;
      const angle = Math.atan2(dy, dx);
      player.facingX = Math.cos(angle);
      player.facingY = Math.sin(angle);

      // Execute Class Ability
      if (player.characterClass === 'warrior') {
        // WARRIOR: Wide Arc Slash (20 MP)
        // Cleave arc attack in 110px range
        stateRef.current.enemies.forEach((enemy) => {
          const edx = enemy.x - player.x;
          const edy = enemy.y - player.y;
          const dist = Math.hypot(edx, edy);

          if (dist <= 115) {
            const enemyAngle = Math.atan2(edy, edx);
            let angleDiff = Math.abs(enemyAngle - angle);
            if (angleDiff > Math.PI) angleDiff = Math.PI * 2 - angleDiff;

            if (angleDiff <= Math.PI / 1.8) {
              // 180 degree cleave!
              const isCrit = Math.random() < stats.critChance;
              const dmgMult = isCrit ? 1.8 : 1.2;
              const damage = Math.round(stats.damage * dmgMult);

              enemy.hp -= damage;
              enemy.isHit = true;
              enemy.state = 'AGGRO'; // Instantly triggers AGGRO state when hit!

              // Slash spark particles
              for (let p = 0; p < 8; p++) {
                stateRef.current.particles.push({
                  x: enemy.x,
                  y: enemy.y,
                  vx: (Math.random() - 0.5) * 150,
                  vy: (Math.random() - 0.5) * 150,
                  color: isCrit ? '#f59e0b' : '#ef4444',
                  size: 3 + Math.random() * 3,
                  life: 0.3,
                  maxLife: 0.3,
                });
              }

              // Damage floaters
              stateRef.current.floatingTexts.push({
                id: 'dmg_' + Math.random(),
                x: enemy.x + (Math.random() - 0.5) * 20,
                y: enemy.y - 20,
                text: `${damage}${isCrit ? '!' : ''}`,
                color: isCrit ? '#f59e0b' : '#ef4444',
                life: 0.9,
                maxLife: 0.9,
                vy: -35,
              });
            }
          }
        });
      } else if (player.characterClass === 'mage') {
        // MAGE: Fireball Projectile (15 MP)
        const speed = 450;
        stateRef.current.projectiles.push({
          id: 'fireball_' + Math.random(),
          x: player.x,
          y: player.y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          radius: 12,
          damage: Math.round(stats.damage * 1.5),
          isPlayer: true,
          life: 1.5,
          maxLife: 1.5,
          color: '#f97316',
          type: 'fireball',
        });
      } else if (player.characterClass === 'rogue') {
        // ROGUE: Swift Dash Strike (10 MP) with guaranteed high crit opportunity!
        // Dash player forward 80px
        player.x += Math.cos(angle) * 80;
        player.y += Math.sin(angle) * 80;

        // Keep inside map bounds
        player.x = Math.max(50, Math.min(MAP_SIZE - 50, player.x));
        player.y = Math.max(50, Math.min(MAP_SIZE - 50, player.y));

        // Damage enemies in path
        stateRef.current.enemies.forEach((enemy) => {
          const dist = Math.hypot(enemy.x - player.x, enemy.y - player.y);
          if (dist <= 90) {
            const isCrit = Math.random() < Math.max(0.35, stats.critChance);
            const damage = Math.round(stats.damage * (isCrit ? 2.0 : 1.3));

            enemy.hp -= damage;
            enemy.isHit = true;
            enemy.state = 'AGGRO';

            // Dagger trail particles
            for (let p = 0; p < 10; p++) {
              stateRef.current.particles.push({
                x: enemy.x,
                y: enemy.y,
                vx: (Math.random() - 0.5) * 180,
                vy: (Math.random() - 0.5) * 180,
                color: '#a855f7',
                size: 3 + Math.random() * 2,
                life: 0.25,
                maxLife: 0.25,
              });
            }

            stateRef.current.floatingTexts.push({
              id: 'dmg_' + Math.random(),
              x: enemy.x,
              y: enemy.y - 20,
              text: `${damage}${isCrit ? ' КРИТ!' : ''}`,
              color: isCrit ? '#c084fc' : '#38bdf8',
              life: 1.0,
              maxLife: 1.0,
              vy: -40,
            });
          }
        });
      }

      setPlayer({ ...player });
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mousedown', handleMouseDown);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mousedown', handleMouseDown);
    };
  }, [onOpenInventory, setInventory, setPlayer]);

  // Main Game Animation Loop
  useEffect(() => {
    let animId: number;

    const updateAndRender = (now: number) => {
      const dt = Math.min(0.05, (now - stateRef.current.lastTime) / 1000);
      stateRef.current.lastTime = now;

      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      // Handle Canvas Sizing
      if (canvas.width !== canvas.clientWidth || canvas.height !== canvas.clientHeight) {
        canvas.width = canvas.clientWidth;
        canvas.height = canvas.clientHeight;
      }

      const {
        player,
        stats,
        enemies,
        projectiles,
        boulders,
        trees,
        ruinProps,
        waterBodies,
        decorProps,
        grassTufts,
        fireflies,
        droppedItems,
        floatingTexts,
        particles,
        keys,
      } = stateRef.current;

      // ==========================================
      // 1. UPDATE PLAYER MOVEMENT & REGENERATION
      // ==========================================
      let dx = 0;
      let dy = 0;
      if (keys.w) dy -= 1;
      if (keys.s) dy += 1;
      if (keys.a) dx -= 1;
      if (keys.d) dx += 1;

      if (dx !== 0 && dy !== 0) {
        dx *= 0.7071;
        dy *= 0.7071;
      }

      const moveSpeed = stats.speed;
      player.x += dx * moveSpeed * dt;
      player.y += dy * moveSpeed * dt;
      player.vx = dx * moveSpeed;
      player.vy = dy * moveSpeed;

      // Map boundary constraint
      player.x = Math.max(40, Math.min(MAP_SIZE - 40, player.x));
      player.y = Math.max(40, Math.min(MAP_SIZE - 40, player.y));

      // Always fix character facing direction towards cursor (both stationary and moving)
      if (canvasRef.current) {
        const screenW = canvasRef.current.width;
        const screenH = canvasRef.current.height;
        if (stateRef.current.mousePos.x === 0 && stateRef.current.mousePos.y === 0) {
          stateRef.current.mousePos = { x: screenW / 2, y: screenH / 2 };
        }
        const { camX, camY } = getCamPos(player.x, player.y, screenW, screenH);
        const mouseWorldX = stateRef.current.mousePos.x + camX;
        const mouseWorldY = stateRef.current.mousePos.y + camY;
        stateRef.current.mouseWorldPos = { x: mouseWorldX, y: mouseWorldY };

        const mdx = mouseWorldX - player.x;
        const mdy = mouseWorldY - player.y;
        if (mdx !== 0 || mdy !== 0) {
          const angle = Math.atan2(mdy, mdx);
          player.facingX = Math.cos(angle);
          player.facingY = Math.sin(angle);
        }
      }

      // Player-Boulder Circle Collision
      boulders.forEach((b) => {
        const dist = Math.hypot(player.x - b.x, player.y - b.y);
        const minDist = b.radius + 18;
        if (dist < minDist) {
          const overlap = minDist - dist;
          const nx = (player.x - b.x) / (dist || 1);
          const ny = (player.y - b.y) / (dist || 1);
          player.x += nx * overlap;
          player.y += ny * overlap;
        }
      });

      // Passive MP & HP Regen
      // Base MP regen = 4 MP/sec + bonus for Mage
      const mpRegenRate = player.characterClass === 'mage' ? 8 : 4;
      player.mp = Math.min(stats.maxMp, player.mp + mpRegenRate * dt);
      player.hp = Math.min(stats.maxHp, player.hp + 1.5 * dt); // slow ambient health regen

      // Update Fog of War (Explored Grid)
      const GRID_SIZE = 104;
      const CELL_SIZE = 40; // 4160 / 104
      const VISION_RADIUS = 320;
      const pCellX = Math.floor(player.x / CELL_SIZE);
      const pCellY = Math.floor(player.y / CELL_SIZE);
      const rCells = Math.ceil(VISION_RADIUS / CELL_SIZE);

      let newlyExplored = false;
      const { exploredGrid } = stateRef.current;

      for (let gy = Math.max(0, pCellY - rCells); gy <= Math.min(GRID_SIZE - 1, pCellY + rCells); gy++) {
        for (let gx = Math.max(0, pCellX - rCells); gx <= Math.min(GRID_SIZE - 1, pCellX + rCells); gx++) {
          const idx = gy * GRID_SIZE + gx;
          if (exploredGrid[idx] === 0) {
            const cellCenterX = gx * CELL_SIZE + CELL_SIZE / 2;
            const cellCenterY = gy * CELL_SIZE + CELL_SIZE / 2;
            const distSq = (cellCenterX - player.x) ** 2 + (cellCenterY - player.y) ** 2;
            if (distSq <= VISION_RADIUS ** 2) {
              exploredGrid[idx] = 1;
              stateRef.current.exploredCount++;
              newlyExplored = true;
            }
          }
        }
      }

      if (newlyExplored && onExploredPctChange) {
        const pct = Math.min(
          100,
          Math.round((stateRef.current.exploredCount / (GRID_SIZE * GRID_SIZE)) * 100)
        );
        onExploredPctChange(pct);
      }

      // ==========================================
      // 2. UPDATE NEUTRAL ENEMY AI STATE MACHINE
      //    IDLE -> PATROL -> ALERT (?) -> AGGRO (!) -> RETURN
      // ==========================================
      for (let i = enemies.length - 1; i >= 0; i--) {
        const enemy = enemies[i];

        // Check death
        if (enemy.hp <= 0) {
          // Death particle burst
          for (let p = 0; p < 15; p++) {
            particles.push({
              x: enemy.x,
              y: enemy.y,
              vx: (Math.random() - 0.5) * 160,
              vy: (Math.random() - 0.5) * 160,
              color: enemy.type === 'slime' ? '#22c55e' : enemy.type === 'polar_bear' ? '#f1f5f9' : enemy.type === 'goblin' ? '#4ade80' : enemy.type === 'orc' ? '#15803d' : enemy.type === 'skeleton_mage' ? '#c084fc' : enemy.type === 'skeleton_archer' ? '#cbd5e1' : '#b45309',
              size: 4 + Math.random() * 4,
              life: 0.5,
              maxLife: 0.5,
            });
          }

          // Drop Loot (Multiple for Bosses, Guaranteed for Elites)
          const newDrops = generateEnemyDrops(enemy.type, enemy.x, enemy.y, enemy.rank || 'normal');
          newDrops.forEach((d) => droppedItems.push(d));

          // Award Gold & XP based on rank
          let xpGained = 35;
          let goldGained = 15;

          if (enemy.rank === 'boss' || enemy.type.startsWith('boss_')) {
            xpGained = 1100;
            goldGained = 550;
            // Boss bonus rewards: +2 Skill Points, Full Heal
            player.skillPoints += 2;
            player.hp = stats.maxHp;
            player.mp = stats.maxMp;

            // Victory announcement
            floatingTexts.push({
              id: 'boss_vic_' + Math.random(),
              x: player.x,
              y: player.y - 65,
              text: `🏆 ПОБЕДА НАД БОССОМ! +2 SP [K]`,
              color: '#f59e0b',
              life: 3.5,
              maxLife: 3.5,
              vy: -15,
            });
          } else if (enemy.rank === 'elite' || enemy.type.startsWith('elite_')) {
            xpGained = 260;
            goldGained = 130;

            floatingTexts.push({
              id: 'elite_vic_' + Math.random(),
              x: enemy.x,
              y: enemy.y - 50,
              text: `⭐ ЭЛИТНЫЙ ВРАГ ПОВЕРЖЕН!`,
              color: '#38bdf8',
              life: 2.2,
              maxLife: 2.2,
              vy: -25,
            });
          } else {
            xpGained = enemy.type === 'orc' ? 65 : enemy.type === 'polar_bear' ? 55 : enemy.type === 'skeleton_mage' ? 48 : enemy.type === 'skeleton_archer' ? 42 : enemy.type === 'goblin' ? 32 : enemy.type === 'boar' ? 35 : 25;
            goldGained = enemy.type === 'orc' ? Math.floor(20 + Math.random() * 15) : enemy.type === 'polar_bear' ? Math.floor(15 + Math.random() * 12) : enemy.type === 'skeleton_mage' ? Math.floor(14 + Math.random() * 10) : enemy.type === 'skeleton_archer' ? Math.floor(12 + Math.random() * 8) : enemy.type === 'goblin' ? Math.floor(10 + Math.random() * 10) : Math.floor(8 + Math.random() * 12);
          }

          player.gold += goldGained;
          player.xp += xpGained;

          // XP Floater
          floatingTexts.push({
            id: 'xp_' + Math.random(),
            x: enemy.x,
            y: enemy.y - 30,
            text: `+${xpGained} XP  +${goldGained} 🪙`,
            color: enemy.rank === 'boss' ? '#c084fc' : enemy.rank === 'elite' ? '#38bdf8' : '#f59e0b',
            life: 1.5,
            maxLife: 1.5,
            vy: -30,
          });

          // Level Up check
          if (player.xp >= player.maxXp) {
            player.level += 1;
            player.skillPoints += 1;
            player.xp -= player.maxXp;
            player.maxXp = Math.round(player.maxXp * 1.4);
            player.hp = stats.maxHp;
            player.mp = stats.maxMp;

            floatingTexts.push({
              id: 'lvlup_' + Math.random(),
              x: player.x,
              y: player.y - 50,
              text: `УРОВЕНЬ ПОВЫШЕН! (${player.level}) +1 SP [K]`,
              color: '#f59e0b',
              life: 2.2,
              maxLife: 2.2,
              vy: -20,
            });
          }

          enemies.splice(i, 1);
          continue;
        }

        // Distance to Player
        const distToPlayer = Math.hypot(player.x - enemy.x, player.y - enemy.y);

        // State Machine logic
        switch (enemy.state) {
          case 'IDLE': {
            enemy.stateTimer += dt;
            if (enemy.stateTimer >= 2.5) {
              enemy.stateTimer = 0;
              // Transition to PATROL
              enemy.state = 'PATROL';
              const patrolDist = 80 + Math.random() * 100;
              const pAngle = Math.random() * Math.PI * 2;
              enemy.patrolTargetX = enemy.spawnX + Math.cos(pAngle) * patrolDist;
              enemy.patrolTargetY = enemy.spawnY + Math.sin(pAngle) * patrolDist;
            }

            // Transition to ALERT or AGGRO
            if (enemy.isHit) {
              enemy.state = 'AGGRO';
            } else if (distToPlayer <= enemy.agroRadius) {
              enemy.state = 'ALERT';
              enemy.alertTimer = 0;
            }
            break;
          }

          case 'PATROL': {
            const pdx = enemy.patrolTargetX - enemy.x;
            const pdy = enemy.patrolTargetY - enemy.y;
            const pDist = Math.hypot(pdx, pdy);

            if (pDist < 10) {
              enemy.state = 'IDLE';
              enemy.stateTimer = 0;
            } else {
              enemy.vx = (pdx / pDist) * enemy.speed * 0.4;
              enemy.vy = (pdy / pDist) * enemy.speed * 0.4;
              enemy.x += enemy.vx * dt;
              enemy.y += enemy.vy * dt;
              if (enemy.vx !== 0) enemy.facing = enemy.vx > 0 ? 'right' : 'left';
            }

            if (enemy.isHit) {
              enemy.state = 'AGGRO';
            } else if (distToPlayer <= enemy.agroRadius) {
              enemy.state = 'ALERT';
              enemy.alertTimer = 0;
            }
            break;
          }

          case 'ALERT': {
            // Displays '?' icon above head
            enemy.alertTimer += dt;

            // Turn towards player
            enemy.facing = player.x > enemy.x ? 'right' : 'left';

            if (enemy.isHit || enemy.alertTimer >= 0.6) {
              // Transition to full AGGRO
              enemy.state = 'AGGRO';
            } else if (distToPlayer > enemy.agroRadius + 30) {
              // Player backed away, return to IDLE
              enemy.state = 'IDLE';
              enemy.stateTimer = 0;
            }
            break;
          }

          case 'AGGRO': {
            // Displays '!' icon above head
            // Pursue player at full speed
            const adx = player.x - enemy.x;
            const ady = player.y - enemy.y;
            const aDist = Math.hypot(adx, ady);

            if (aDist > 450) {
              // Player escaped too far, return home
              enemy.state = 'RETURN';
              enemy.isHit = false;
            } else {
              if (aDist > enemy.attackRadius * 0.8) {
                enemy.vx = (adx / aDist) * enemy.speed;
                enemy.vy = (ady / aDist) * enemy.speed;
                enemy.x += enemy.vx * dt;
                enemy.y += enemy.vy * dt;
                if (enemy.vx !== 0) enemy.facing = enemy.vx > 0 ? 'right' : 'left';
              }

              // Perform attack if within range & cooldown
              if (now / 1000 - enemy.lastAttackTime >= enemy.attackCooldown) {
                if (aDist <= enemy.attackRadius) {
                  enemy.lastAttackTime = now / 1000;

                  if (enemy.type === 'slime') {
                    // Slime launches poison projectile
                    const sAngle = Math.atan2(ady, adx);
                    projectiles.push({
                      id: 'poison_' + Math.random(),
                      x: enemy.x,
                      y: enemy.y,
                      vx: Math.cos(sAngle) * 220,
                      vy: Math.sin(sAngle) * 220,
                      radius: 8,
                      damage: enemy.damage,
                      isPlayer: false,
                      life: 2.0,
                      maxLife: 2.0,
                      color: '#22c55e',
                      type: 'poison_blob',
                    });
                  } else if (enemy.type === 'skeleton_mage') {
                    // Skeleton Mage launches dark magic orb
                    const sAngle = Math.atan2(ady, adx);
                    projectiles.push({
                      id: 'dark_magic_' + Math.random(),
                      x: enemy.x,
                      y: enemy.y - 12,
                      vx: Math.cos(sAngle) * 250,
                      vy: Math.sin(sAngle) * 250,
                      radius: 9,
                      damage: enemy.damage,
                      isPlayer: false,
                      life: 2.2,
                      maxLife: 2.2,
                      color: '#c084fc',
                      type: 'dark_magic',
                    });
                  } else if (enemy.type === 'skeleton_archer') {
                    // Skeleton Archer shoots bone arrow
                    const sAngle = Math.atan2(ady, adx);
                    projectiles.push({
                      id: 'bone_arrow_' + Math.random(),
                      x: enemy.x,
                      y: enemy.y - 10,
                      vx: Math.cos(sAngle) * 320,
                      vy: Math.sin(sAngle) * 320,
                      radius: 6,
                      damage: enemy.damage,
                      isPlayer: false,
                      life: 1.8,
                      maxLife: 1.8,
                      color: '#f8fafc',
                      type: 'arrow',
                    });
                  } else {
                    // Boar physical charge hit
                    const netDmg = Math.max(2, enemy.damage - stats.defense);
                    player.hp -= netDmg;

                    floatingTexts.push({
                      id: 'p_dmg_' + Math.random(),
                      x: player.x + (Math.random() - 0.5) * 20,
                      y: player.y - 25,
                      text: `-${netDmg}`,
                      color: '#f43f5e',
                      life: 0.9,
                      maxLife: 0.9,
                      vy: -30,
                    });
                  }
                }
              }
            }
            break;
          }

          case 'RETURN': {
            // Move back to spawn position and heal
            const rdx = enemy.spawnX - enemy.x;
            const rdy = enemy.spawnY - enemy.y;
            const rDist = Math.hypot(rdx, rdy);

            enemy.hp = Math.min(enemy.maxHp, enemy.hp + enemy.maxHp * 0.5 * dt);

            if (rDist < 15) {
              enemy.state = 'IDLE';
              enemy.stateTimer = 0;
            } else {
              enemy.vx = (rdx / rDist) * enemy.speed * 1.2;
              enemy.vy = (rdy / rDist) * enemy.speed * 1.2;
              enemy.x += enemy.vx * dt;
              enemy.y += enemy.vy * dt;
            }
            break;
          }
        }

        // Enemy-Boulder Collisions
        boulders.forEach((b) => {
          const bDist = Math.hypot(enemy.x - b.x, enemy.y - b.y);
          const minBDist = b.radius + enemy.size;
          if (bDist < minBDist) {
            const bOverlap = minBDist - bDist;
            const bnx = (enemy.x - b.x) / (bDist || 1);
            const bny = (enemy.y - b.y) / (bDist || 1);
            enemy.x += bnx * bOverlap;
            enemy.y += bny * bOverlap;
          }
        });
      }

      // ==========================================
      // 3. UPDATE PROJECTILES
      // ==========================================
      for (let i = projectiles.length - 1; i >= 0; i--) {
        const proj = projectiles[i];
        proj.x += proj.vx * dt;
        proj.y += proj.vy * dt;
        proj.life -= dt;

        if (proj.life <= 0) {
          projectiles.splice(i, 1);
          continue;
        }

        if (proj.isPlayer) {
          // Hits enemies
          let hit = false;
          for (const enemy of enemies) {
            const pDist = Math.hypot(enemy.x - proj.x, enemy.y - proj.y);
            if (pDist <= enemy.size + proj.radius) {
              hit = true;
              const isCrit = Math.random() < stats.critChance;
              const dmgMult = isCrit ? 1.8 : 1.0;
              const damage = Math.round(proj.damage * dmgMult);

              enemy.hp -= damage;
              enemy.isHit = true;
              enemy.state = 'AGGRO';

              // Fireball explosion particle effect
              for (let p = 0; p < 12; p++) {
                particles.push({
                  x: proj.x,
                  y: proj.y,
                  vx: (Math.random() - 0.5) * 220,
                  vy: (Math.random() - 0.5) * 220,
                  color: proj.color,
                  size: 3 + Math.random() * 4,
                  life: 0.4,
                  maxLife: 0.4,
                });
              }

              floatingTexts.push({
                id: 'proj_dmg_' + Math.random(),
                x: enemy.x,
                y: enemy.y - 20,
                text: `${damage}${isCrit ? '!' : ''}`,
                color: isCrit ? '#f59e0b' : '#f97316',
                life: 0.9,
                maxLife: 0.9,
                vy: -35,
              });

              break;
            }
          }
          if (hit) {
            projectiles.splice(i, 1);
            continue;
          }
        } else {
          // Enemy projectile hits player
          const pDist = Math.hypot(player.x - proj.x, player.y - proj.y);
          if (pDist <= proj.radius + 18) {
            const netDmg = Math.max(2, proj.damage - stats.defense);
            player.hp -= netDmg;

            floatingTexts.push({
              id: 'e_proj_dmg_' + Math.random(),
              x: player.x,
              y: player.y - 25,
              text: `-${netDmg} (Яд)`,
              color: '#22c55e',
              life: 1.0,
              maxLife: 1.0,
              vy: -30,
            });

            projectiles.splice(i, 1);
            continue;
          }
        }
      }

      // Check Player Death & Respawn
      if (player.hp <= 0) {
        player.hp = stats.maxHp;
        player.mp = stats.maxMp;
        player.x = MAP_SIZE / 2;
        player.y = MAP_SIZE / 2;

        floatingTexts.push({
          id: 'death_' + Math.random(),
          x: player.x,
          y: player.y - 40,
          text: 'ВЫ ПОГИБЛИ! ВОЗРОЖДЕНИЕ В ЦЕНТРЕ РУИН',
          color: '#f43f5e',
          life: 2.5,
          maxLife: 2.5,
          vy: -15,
        });
      }

      // Check nearest dropped item for HUD prompt
      let closestItem: DroppedItem | null = null;
      let closestDist = 60;
      droppedItems.forEach((dItem) => {
        const dist = Math.hypot(dItem.x - player.x, dItem.y - player.y);
        if (dist < closestDist) {
          closestDist = dist;
          closestItem = dItem;
        }
      });
      setNearbyItem(closestItem);

      // ==========================================
      // 4. RENDER NIGHT RUINS CANVAS WORLD
      // ==========================================
      const screenW = canvas.width;
      const screenH = canvas.height;

      // Camera Offset (Clamped to map boundaries)
      const { camX, camY } = getCamPos(player.x, player.y, screenW, screenH);

      ctx.save();
      ctx.translate(-camX, -camY);

      const timeSec = now / 1000;

      // 1. Render Biomes, Ground & Water Ponds
      drawBiomeGroundAndPaths(ctx, camX, camY, screenW, screenH, timeSec, waterBodies);

      // 2. Render Ground Decor Props (Flowers, Mushrooms, Bushes, Crates)
      drawDecorProps(ctx, decorProps, timeSec, camX, camY, screenW, screenH);

      // 3. Render Ancient Ruin Structures, Pillars & Braziers
      drawRuinProps(ctx, ruinProps, timeSec, camX, camY, screenW, screenH, particles);

      // Map Outer Boundaries
      ctx.strokeStyle = '#f43f5e';
      ctx.lineWidth = 8;
      ctx.strokeRect(0, 0, MAP_SIZE, MAP_SIZE);

      // Render Grass Tufts with Swaying Animation
      grassTufts.forEach((g) => {
        if (g.x < camX - 50 || g.x > camX + screenW + 50 || g.y < camY - 50 || g.y > camY + screenH + 50) return;

        const sway = Math.sin(timeSec * g.swaySpeed + g.swayOffset) * 2.5;

        // Base contact shadow
        ctx.fillStyle = 'rgba(2, 6, 23, 0.35)';
        ctx.beginPath();
        ctx.ellipse(g.x, g.y + 1, 5, 2, 0, 0, Math.PI * 2);
        ctx.fill();

        // 3 Tapered Grass Blades
        ctx.strokeStyle = g.color;
        ctx.lineWidth = 1.8;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(g.x - 2, g.y);
        ctx.quadraticCurveTo(g.x - 4 + sway * 0.5, g.y - g.size * 0.7, g.x - 5 + sway, g.y - g.size);
        ctx.moveTo(g.x, g.y);
        ctx.quadraticCurveTo(g.x + sway * 0.3, g.y - g.size * 0.9, g.x + sway, g.y - g.size * 1.25);
        ctx.moveTo(g.x + 2, g.y);
        ctx.quadraticCurveTo(g.x + 4 + sway * 0.5, g.y - g.size * 0.7, g.x + 5 + sway, g.y - g.size * 0.9);
        ctx.stroke();
      });

      // Render Boulders (Валуны - Realistic Faceted Stone Geometry)
      boulders.forEach((b) => {
        if (b.x < camX - 100 || b.x > camX + screenW + 100 || b.y < camY - 100 || b.y > camY + screenH + 100) return;

        // 1. Soft Ambient Contact Shadow
        const shadowGrad = ctx.createRadialGradient(b.x, b.y + b.radius * 0.4, 2, b.x, b.y + b.radius * 0.4, b.radius * 1.35);
        shadowGrad.addColorStop(0, 'rgba(2, 6, 23, 0.65)');
        shadowGrad.addColorStop(0.7, 'rgba(2, 6, 23, 0.3)');
        shadowGrad.addColorStop(1, 'transparent');
        ctx.fillStyle = shadowGrad;
        ctx.beginPath();
        ctx.ellipse(b.x, b.y + b.radius * 0.4, b.radius * 1.3, b.radius * 0.65, 0, 0, Math.PI * 2);
        ctx.fill();

        // 2. Base Stone Polygon Shape (Slightly irregular)
        ctx.save();
        ctx.translate(b.x, b.y);

        // Radial shading for 3D depth
        const rockGrad = ctx.createRadialGradient(-b.radius * 0.3, -b.radius * 0.35, b.radius * 0.1, 0, 0, b.radius * 1.1);
        rockGrad.addColorStop(0, '#94a3b8');
        rockGrad.addColorStop(0.4, '#475569');
        rockGrad.addColorStop(0.85, '#1e293b');
        rockGrad.addColorStop(1, '#0f172a');

        ctx.fillStyle = rockGrad;
        ctx.beginPath();
        const r = b.radius;
        ctx.moveTo(-r * 0.8, -r * 0.6);
        ctx.lineTo(-r * 0.2, -r * 0.95);
        ctx.lineTo(r * 0.6, -r * 0.8);
        ctx.lineTo(r * 0.95, -r * 0.1);
        ctx.lineTo(r * 0.8, r * 0.7);
        ctx.lineTo(-r * 0.3, r * 0.95);
        ctx.lineTo(-r * 0.9, r * 0.4);
        ctx.closePath();
        ctx.fill();

        // 3. Facet Highlight Planes (Top-Left Light Source)
        ctx.fillStyle = 'rgba(241, 245, 249, 0.22)';
        ctx.beginPath();
        ctx.moveTo(-r * 0.8, -r * 0.6);
        ctx.lineTo(-r * 0.2, -r * 0.95);
        ctx.lineTo(0, -r * 0.1);
        ctx.lineTo(-r * 0.5, 0);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = 'rgba(241, 245, 249, 0.1)';
        ctx.beginPath();
        ctx.moveTo(-r * 0.2, -r * 0.95);
        ctx.lineTo(r * 0.6, -r * 0.8);
        ctx.lineTo(r * 0.3, -r * 0.2);
        ctx.lineTo(0, -r * 0.1);
        ctx.closePath();
        ctx.fill();

        // 4. Stone Cracks & Texture Lines
        ctx.strokeStyle = '#020617';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(-r * 0.1, -r * 0.6);
        ctx.lineTo(-r * 0.25, -r * 0.1);
        ctx.lineTo(-r * 0.05, r * 0.3);
        ctx.moveTo(r * 0.2, -r * 0.4);
        ctx.lineTo(r * 0.45, 0);
        ctx.stroke();

        // 5. Moss/Lichen Patches
        ctx.fillStyle = '#15803d';
        ctx.beginPath();
        ctx.arc(-r * 0.35, -r * 0.4, r * 0.32, 0, Math.PI * 2);
        ctx.arc(-r * 0.15, -r * 0.5, r * 0.22, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#22c55e';
        ctx.beginPath();
        ctx.arc(-r * 0.35, -r * 0.4, r * 0.18, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
      });

      // Render Dropped Items
      droppedItems.forEach((dItem) => {
        if (dItem.x < camX - 50 || dItem.x > camX + screenW + 50 || dItem.y < camY - 50 || dItem.y > camY + screenH + 50) return;

        const bounceY = Math.sin(timeSec * 3 + dItem.x) * 5;
        const color = RARITY_COLOR[dItem.item.rarity];

        // Glow Aura
        const grad = ctx.createRadialGradient(dItem.x, dItem.y + bounceY, 2, dItem.x, dItem.y + bounceY, 24);
        grad.addColorStop(0, color);
        grad.addColorStop(1, 'transparent');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(dItem.x, dItem.y + bounceY, 24, 0, Math.PI * 2);
        ctx.fill();

        // Item Icon
        ctx.font = '20px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(dItem.item.icon, dItem.x, dItem.y + bounceY);
      });

      // Render Enemies with Detailed Animated Sprites
      enemies.forEach((enemy) => {
        if (enemy.x < camX - 120 || enemy.x > camX + screenW + 120 || enemy.y < camY - 120 || enemy.y > camY + screenH + 120) return;

        drawDetailedAnimatedEnemy(ctx, enemy, timeSec, dt, particles, player);
      });

      // Render Player with Detailed Animated Sprite
      drawDetailedAnimatedPlayer(ctx, player, timeSec, dt, particles);

      // Render Trees (Layered above ground/units for depth)
      drawTrees(ctx, trees, timeSec, camX, camY, screenW, screenH);

      // Render Atmospheric Polish & Ambient Wind Particles
      drawAtmosphericLightingAndWeather(ctx, timeSec, camX, camY, screenW, screenH, particles);

      // Render Projectiles
      projectiles.forEach((proj) => {
        ctx.fillStyle = proj.color;
        ctx.beginPath();
        ctx.arc(proj.x, proj.y, proj.radius, 0, Math.PI * 2);
        ctx.fill();
      });

      // Render Fireflies / Crickets (Светлячки / Сверчки) across Map
      fireflies.forEach((f) => {
        f.x += f.vx * dt;
        f.y += f.vy * dt;

        if (f.x < 0) f.x = MAP_SIZE;
        if (f.x > MAP_SIZE) f.x = 0;
        if (f.y < 0) f.y = MAP_SIZE;
        if (f.y > MAP_SIZE) f.y = 0;

        if (f.x < camX - 50 || f.x > camX + screenW + 50 || f.y < camY - 50 || f.y > camY + screenH + 50) return;

        const alpha = Math.abs(Math.sin(timeSec * 2 + f.pulseOffset));

        const fGrad = ctx.createRadialGradient(f.x, f.y, 1, f.x, f.y, f.glowRadius);
        fGrad.addColorStop(0, `rgba(250, 204, 21, ${alpha * 0.9})`);
        fGrad.addColorStop(1, 'transparent');

        ctx.fillStyle = fGrad;
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.glowRadius, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#fef08a';
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.size, 0, Math.PI * 2);
        ctx.fill();
      });

      // Render Particles
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.life -= dt;

        if (p.life <= 0) {
          particles.splice(i, 1);
          continue;
        }

        ctx.fillStyle = p.color;
        ctx.globalAlpha = p.life / p.maxLife;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1.0;
      }

      // Render Floating Text
      for (let i = floatingTexts.length - 1; i >= 0; i--) {
        const ft = floatingTexts[i];
        ft.y += ft.vy * dt;
        ft.life -= dt;

        if (ft.life <= 0) {
          floatingTexts.splice(i, 1);
          continue;
        }

        ctx.fillStyle = ft.color;
        ctx.font = 'bold 14px sans-serif';
        ctx.textAlign = 'center';
        ctx.globalAlpha = ft.life / ft.maxLife;
        ctx.fillText(ft.text, ft.x, ft.y);
        ctx.globalAlpha = 1.0;
      }

      // Render Minimap Overlay Canvas
      if (minimapCanvasRef.current) {
        const mCtx = minimapCanvasRef.current.getContext('2d');
        if (mCtx) {
          renderMinimapCanvas(
            mCtx,
            minimapCanvasRef.current.width,
            minimapCanvasRef.current.height,
            minimapMode,
            false
          );
        }
      }

      // Render Expanded Map Canvas if open
      if (isMapExpanded && expandedMapCanvasRef.current) {
        const eCtx = expandedMapCanvasRef.current.getContext('2d');
        if (eCtx) {
          renderMinimapCanvas(
            eCtx,
            expandedMapCanvasRef.current.width,
            expandedMapCanvasRef.current.height,
            'world',
            true
          );
        }
      }

      ctx.restore();

      // Automatically sync player stats with React state (HUD) in real-time on HP/MP/XP/Gold/Level/Position updates
      const lastSynced = lastSyncedPlayerRef.current;
      if (
        Math.abs(player.hp - lastSynced.hp) > 0.01 ||
        Math.abs(player.mp - lastSynced.mp) > 0.05 ||
        player.gold !== lastSynced.gold ||
        player.xp !== lastSynced.xp ||
        player.level !== lastSynced.level ||
        player.characterClass !== lastSynced.characterClass ||
        player.x !== lastSynced.x ||
        player.y !== lastSynced.y
      ) {
        lastSyncedPlayerRef.current = { ...player };
        setPlayer({ ...player });
      }

      animId = requestAnimationFrame(updateAndRender);
    };

    animId = requestAnimationFrame(updateAndRender);
    return () => cancelAnimationFrame(animId);
  }, [
    setNearbyItem,
    setInventory,
    setPlayer,
    minimapCanvasRef,
    expandedMapCanvasRef,
    minimapMode,
    isMapExpanded,
    onExploredPctChange,
  ]);

  // Environment Helper Functions - High-Detail Graphics Rendering
  const drawBiomeGroundAndPaths = (
    ctx: CanvasRenderingContext2D,
    camX: number,
    camY: number,
    screenW: number,
    screenH: number,
    timeSec: number,
    waterBodies: WaterBody[]
  ) => {
    const tileSize = 80;
    const startCol = Math.max(0, Math.floor(camX / tileSize));
    const endCol = Math.min(Math.floor(MAP_SIZE / tileSize), Math.ceil((camX + screenW) / tileSize));
    const startRow = Math.max(0, Math.floor(camY / tileSize));
    const endRow = Math.min(Math.floor(MAP_SIZE / tileSize), Math.ceil((camY + screenH) / tileSize));

    const centerAreaRadius = 260;

    for (let r = startRow; r <= endRow; r++) {
      for (let c = startCol; c <= endCol; c++) {
        const tileX = c * tileSize;
        const tileY = r * tileSize;
        const tileCenterX = tileX + 40;
        const tileCenterY = tileY + 40;

        const distToSpawn = Math.hypot(tileCenterX - MAP_SIZE / 2, tileCenterY - MAP_SIZE / 2);

        // 1. Sanctuary Spawn Hub (Circular Stone Sanctuary Area)
        if (distToSpawn < centerAreaRadius + 40) {
          // Render underlying forest grass ground for sanctuary tiles
          ctx.fillStyle = (c + r) % 2 === 0 ? '#143d22' : '#184628';
          ctx.fillRect(tileX, tileY, tileSize, tileSize);
          continue;
        }

        // 2. Cobblestone Roads & Dirt Trails
        const dxFromCenter = Math.abs(tileCenterX - MAP_SIZE / 2);
        const dyFromCenter = Math.abs(tileCenterY - MAP_SIZE / 2);
        const isCrossRoad = dxFromCenter < 55 || dyFromCenter < 55;
        const isDiagonalTrail = Math.abs(dxFromCenter - dyFromCenter) < 45;

        if (isCrossRoad || isDiagonalTrail) {
          ctx.fillStyle = '#1c1917';
          ctx.fillRect(tileX, tileY, tileSize, tileSize);

          // Render individual cobblestone pavers
          const paverCols = 4;
          const paverRows = 4;
          const pw = tileSize / paverCols;
          const ph = tileSize / paverRows;

          for (let pr = 0; pr < paverRows; pr++) {
            for (let pc = 0; pc < paverCols; pc++) {
              const px = tileX + pc * pw;
              const py = tileY + pr * ph;
              const offset = (pr % 2 === 0) ? 0 : pw * 0.3;

              ctx.fillStyle = (pc + pr + c) % 3 === 0 ? '#292524' : (pc + pr) % 2 === 0 ? '#1c1917' : '#382d29';
              ctx.fillRect(px + offset + 1, py + 1, pw - 2, ph - 2);

              ctx.fillStyle = 'rgba(255, 255, 255, 0.05)';
              ctx.fillRect(px + offset + 1, py + 1, pw - 2, 1);
            }
          }

          ctx.strokeStyle = '#0c0a09';
          ctx.lineWidth = 1;
          ctx.strokeRect(tileX, tileY, tileSize, tileSize);
          continue;
        }

        // Deterministic pseudo-random helper per tile
        const getTileRand = (seed: number) => {
          const h = Math.sin(c * 12.9898 + r * 78.233 + seed * 37.719) * 43758.5453;
          return h - Math.floor(h);
        };

        // 3. Biomes Ground Sprites & Textures
        if (tileCenterX < MAP_SIZE / 2 && tileCenterY < MAP_SIZE / 2) {
          // Forest Biome (NW) - Natural Organic Grass & Soil
          ctx.fillStyle = (c + r) % 2 === 0 ? '#143d22' : '#184628';
          ctx.fillRect(tileX, tileY, tileSize, tileSize);

          // Render 2 to 4 grass tufts at pseudo-random positions on the tile
          const tuftCount = 2 + Math.floor(getTileRand(1) * 3); // 2, 3, or 4 tufts
          for (let i = 0; i < tuftCount; i++) {
            const gx = tileX + 10 + getTileRand(i * 3 + 2) * (tileSize - 20);
            const gy = tileY + 12 + getTileRand(i * 3 + 3) * (tileSize - 24);
            const bladeColor = getTileRand(i * 3 + 4) < 0.5 ? '#15803d' : '#22c55e';

            // Draw small grass blades at (gx, gy)
            ctx.strokeStyle = bladeColor;
            ctx.lineWidth = 1.5;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(gx - 2, gy);
            ctx.lineTo(gx - 4, gy - 6);
            ctx.moveTo(gx, gy);
            ctx.lineTo(gx, gy - 8);
            ctx.moveTo(gx + 2, gy);
            ctx.lineTo(gx + 4, gy - 5);
            ctx.stroke();
          }

          // Scattered tiny wildflower dots on ~30% of tiles
          if (getTileRand(15) < 0.3) {
            const fx = tileX + 12 + getTileRand(16) * (tileSize - 24);
            const fy = tileY + 12 + getTileRand(17) * (tileSize - 24);
            ctx.fillStyle = getTileRand(18) < 0.5 ? '#f43f5e' : '#f59e0b';
            ctx.beginPath();
            ctx.arc(fx, fy, 2, 0, Math.PI * 2);
            ctx.fill();
          }
        } else if (tileCenterX >= MAP_SIZE / 2 && tileCenterY < MAP_SIZE / 2) {
          // Frost Ruins / Winter Biome (NE) - Polished Slate with Organic Snow Patches
          ctx.fillStyle = (c + r) % 2 === 0 ? '#1b2333' : '#212a3d';
          ctx.fillRect(tileX, tileY, tileSize, tileSize);

          // Clean stone mortar border
          ctx.strokeStyle = '#0f172a';
          ctx.lineWidth = 1.5;
          ctx.strokeRect(tileX, tileY, tileSize, tileSize);

          // Beveled stone inner highlight (frost sheen)
          ctx.fillStyle = 'rgba(224, 242, 254, 0.05)';
          ctx.fillRect(tileX + 1, tileY + 1, tileSize - 2, 2);
          ctx.fillRect(tileX + 1, tileY + 1, 2, tileSize - 2);

          // Render 2 to 4 soft organic snow patches/drifts at pseudo-random tile positions
          const snowPatchCount = 2 + Math.floor(getTileRand(60) * 3);
          for (let i = 0; i < snowPatchCount; i++) {
            const snx = tileX + 12 + getTileRand(i * 5 + 61) * (tileSize - 24);
            const sny = tileY + 12 + getTileRand(i * 5 + 62) * (tileSize - 24);
            const rx = 5 + getTileRand(i * 5 + 63) * 7;
            const ry = 3 + getTileRand(i * 5 + 64) * 4;
            const angle = getTileRand(i * 5 + 65) * Math.PI;

            // Snow drift shadow/base
            ctx.fillStyle = 'rgba(148, 163, 184, 0.3)';
            ctx.beginPath();
            ctx.ellipse(snx, sny + 1, rx, ry, angle, 0, Math.PI * 2);
            ctx.fill();

            // Bright white/cyan snow patch
            ctx.fillStyle = 'rgba(241, 245, 249, 0.82)';
            ctx.beginPath();
            ctx.ellipse(snx, sny, rx * 0.9, ry * 0.9, angle, 0, Math.PI * 2);
            ctx.fill();
          }

          // Scattered tiny white snow specks on the tile surface
          const speckCount = 3 + Math.floor(getTileRand(70) * 4);
          for (let j = 0; j < speckCount; j++) {
            const px = tileX + 6 + getTileRand(j * 3 + 71) * (tileSize - 12);
            const py = tileY + 6 + getTileRand(j * 3 + 72) * (tileSize - 12);
            ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
            ctx.beginPath();
            ctx.arc(px, py, 1.2, 0, Math.PI * 2);
            ctx.fill();
          }
        } else if (tileCenterX < MAP_SIZE / 2 && tileCenterY >= MAP_SIZE / 2) {
          // Yellow Grass / Autumn Wasteland Biome (SW) - Dry Soil & Yellow Grass
          ctx.fillStyle = (c + r) % 2 === 0 ? '#1f1c16' : '#26221a';
          ctx.fillRect(tileX, tileY, tileSize, tileSize);

          // Render 2 to 4 yellow/golden grass tufts at pseudo-random tile positions
          const yellowTuftCount = 2 + Math.floor(getTileRand(30) * 3);
          for (let i = 0; i < yellowTuftCount; i++) {
            const ygx = tileX + 10 + getTileRand(i * 4 + 31) * (tileSize - 20);
            const ygy = tileY + 12 + getTileRand(i * 4 + 32) * (tileSize - 24);
            const grassColor =
              getTileRand(i * 4 + 33) < 0.45
                ? '#eab308'
                : getTileRand(i * 4 + 33) < 0.8
                ? '#ca8a04'
                : '#d97706';

            // Draw 3 yellow grass blades at (ygx, ygy)
            ctx.strokeStyle = grassColor;
            ctx.lineWidth = 1.5;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(ygx - 2, ygy);
            ctx.lineTo(ygx - 4, ygy - 7);
            ctx.moveTo(ygx, ygy);
            ctx.lineTo(ygx, ygy - 9);
            ctx.moveTo(ygx + 2, ygy);
            ctx.lineTo(ygx + 4, ygy - 6);
            ctx.stroke();
          }

          // Scattered tiny golden/amber dots on ~35% of tiles
          if (getTileRand(40) < 0.35) {
            const ax = tileX + 10 + getTileRand(41) * (tileSize - 20);
            const ay = tileY + 10 + getTileRand(42) * (tileSize - 20);
            ctx.fillStyle = '#f59e0b';
            ctx.beginPath();
            ctx.arc(ax, ay, 1.8, 0, Math.PI * 2);
            ctx.fill();
          }
        } else {
          // Scorched / Autumn Dry Plains (SE) - Dark Earth with Yellow Grass Tufts
          ctx.fillStyle = (c + r) % 2 === 0 ? '#1f1c19' : '#26221f';
          ctx.fillRect(tileX, tileY, tileSize, tileSize);

          ctx.strokeStyle = '#14110f';
          ctx.lineWidth = 1;
          ctx.strokeRect(tileX, tileY, tileSize, tileSize);

          // Render 2 to 4 yellow/golden grass tufts at pseudo-random positions on the tile
          const yellowGrassCount = 2 + Math.floor(getTileRand(50) * 3);
          for (let i = 0; i < yellowGrassCount; i++) {
            const ygx = tileX + 10 + getTileRand(i * 4 + 51) * (tileSize - 20);
            const ygy = tileY + 12 + getTileRand(i * 4 + 52) * (tileSize - 24);
            const yColor = ['#eab308', '#f59e0b', '#d97706', '#ca8a04'][Math.floor(getTileRand(i * 4 + 53) * 4)];

            // Small shadow under grass base
            ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
            ctx.beginPath();
            ctx.ellipse(ygx, ygy + 1, 4, 1.5, 0, 0, Math.PI * 2);
            ctx.fill();

            // 3 yellow grass blades
            ctx.strokeStyle = yColor;
            ctx.lineWidth = 1.5;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(ygx - 2, ygy);
            ctx.lineTo(ygx - 4, ygy - 7);
            ctx.moveTo(ygx, ygy);
            ctx.lineTo(ygx + 1, ygy - 9);
            ctx.moveTo(ygx + 2, ygy);
            ctx.lineTo(ygx + 4, ygy - 6);
            ctx.stroke();
          }

          // Scattered tiny golden ember / dry leaf specks on ~25% of tiles
          if (getTileRand(60) < 0.25) {
            const ex = tileX + 10 + getTileRand(61) * (tileSize - 20);
            const ey = tileY + 10 + getTileRand(62) * (tileSize - 20);
            ctx.fillStyle = '#f59e0b';
            ctx.beginPath();
            ctx.arc(ex, ey, 1.5, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }
    }

    // Render Circular Sanctuary Plaza at Spawn
    const spawnX = MAP_SIZE / 2;
    const spawnY = MAP_SIZE / 2;
    if (
      spawnX >= camX - 350 &&
      spawnX <= camX + screenW + 350 &&
      spawnY >= camY - 350 &&
      spawnY <= camY + screenH + 350
    ) {
      drawSanctuaryPlaza(ctx, spawnX, spawnY, timeSec);
    }

    // 4. Render Water Bodies (Ponds, Poison Bogs, Magma Lakes)
    waterBodies.forEach((wb) => {
      if (
        wb.x < camX - wb.radiusX - 50 ||
        wb.x > camX + screenW + wb.radiusX + 50 ||
        wb.y < camY - wb.radiusY - 50 ||
        wb.y > camY + screenH + wb.radiusY + 50
      ) {
        return;
      }

      if (wb.type === 'clear_pond') {
        // Deep aquatic gradient
        const grad = ctx.createRadialGradient(wb.x, wb.y, 10, wb.x, wb.y, wb.radiusX);
        grad.addColorStop(0, '#0284c7');
        grad.addColorStop(0.5, '#0369a1');
        grad.addColorStop(0.85, '#0c4a6e');
        grad.addColorStop(1, '#082f49');

        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.ellipse(wb.x, wb.y, wb.radiusX, wb.radiusY, 0, 0, Math.PI * 2);
        ctx.fill();

        // Shore foam edge
        ctx.strokeStyle = 'rgba(186, 230, 253, 0.45)';
        ctx.lineWidth = 3;
        ctx.stroke();

        // Animated water caustics / ripples
        const ripple1 = (timeSec * 28) % (wb.radiusX * 0.85);
        const ripple2 = (timeSec * 28 + wb.radiusX * 0.4) % (wb.radiusX * 0.85);

        ctx.strokeStyle = 'rgba(224, 242, 254, 0.35)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.ellipse(wb.x, wb.y, ripple1, ripple1 * (wb.radiusY / wb.radiusX), 0, 0, Math.PI * 2);
        ctx.ellipse(wb.x, wb.y, ripple2, ripple2 * (wb.radiusY / wb.radiusX), 0, 0, Math.PI * 2);
        ctx.stroke();

        // Detailed Lily Pads & Lotus Flowers
        const lilyPads = [
          { x: wb.x - 35, y: wb.y - 15, r: 13 },
          { x: wb.x + 28, y: wb.y + 12, r: 15 },
          { x: wb.x - 12, y: wb.y + 28, r: 11 },
        ];
        lilyPads.forEach((lp) => {
          // Shadow beneath pad
          ctx.fillStyle = 'rgba(2, 6, 23, 0.4)';
          ctx.beginPath();
          ctx.arc(lp.x + 1, lp.y + 2, lp.r, 0, Math.PI * 2);
          ctx.fill();

          // Green leaf with notch
          ctx.fillStyle = '#15803d';
          ctx.beginPath();
          ctx.arc(lp.x, lp.y, lp.r, 0.25, Math.PI * 1.8);
          ctx.lineTo(lp.x, lp.y);
          ctx.closePath();
          ctx.fill();

          ctx.fillStyle = '#22c55e';
          ctx.beginPath();
          ctx.arc(lp.x, lp.y, lp.r * 0.6, 0.25, Math.PI * 1.8);
          ctx.lineTo(lp.x, lp.y);
          ctx.closePath();
          ctx.fill();

          // Blooming Water Lily Flower
          if (lp.r > 12) {
            ctx.fillStyle = '#f472b6';
            ctx.beginPath();
            ctx.arc(lp.x, lp.y - 2, 5, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = '#fef08a';
            ctx.beginPath();
            ctx.arc(lp.x, lp.y - 2, 2, 0, Math.PI * 2);
            ctx.fill();
          }
        });
      } else if (wb.type === 'poison_bog') {
        const grad = ctx.createRadialGradient(wb.x, wb.y, 10, wb.x, wb.y, wb.radiusX);
        grad.addColorStop(0, '#581c87');
        grad.addColorStop(0.5, '#14532d');
        grad.addColorStop(0.85, '#052e16');
        grad.addColorStop(1, '#02180e');

        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.ellipse(wb.x, wb.y, wb.radiusX, wb.radiusY, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = '#c084fc';
        ctx.lineWidth = 2.5;
        ctx.stroke();

        // Bubbling gas boils
        const bubblePhase = Math.sin(timeSec * 3.5);
        ctx.fillStyle = 'rgba(74, 222, 128, 0.75)';
        ctx.beginPath();
        ctx.arc(wb.x - 22, wb.y - 12, Math.max(1, 4 + bubblePhase * 2), 0, Math.PI * 2);
        ctx.arc(wb.x + 32, wb.y + 16, Math.max(1, 3 - bubblePhase * 1.5), 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
        ctx.beginPath();
        ctx.arc(wb.x - 23, wb.y - 14, Math.max(0.5, 1.5 + bubblePhase * 0.8), 0, Math.PI * 2);
        ctx.fill();
      } else if (wb.type === 'magma_pool') {
        const grad = ctx.createRadialGradient(wb.x, wb.y, 10, wb.x, wb.y, wb.radiusX);
        grad.addColorStop(0, '#fef08a');
        grad.addColorStop(0.25, '#f97316');
        grad.addColorStop(0.65, '#dc2626');
        grad.addColorStop(1, '#450a0a');

        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.ellipse(wb.x, wb.y, wb.radiusX, wb.radiusY, 0, 0, Math.PI * 2);
        ctx.fill();

        // Dark obsidian shoreline
        ctx.strokeStyle = '#09090b';
        ctx.lineWidth = 7;
        ctx.stroke();

        ctx.strokeStyle = '#ea580c';
        ctx.lineWidth = 2;
        ctx.stroke();

        // Floating basalt crusts
        ctx.fillStyle = '#18181b';
        ctx.beginPath();
        ctx.ellipse(wb.x - 28, wb.y - 12, 22, 12, 0.3, 0, Math.PI * 2);
        ctx.ellipse(wb.x + 22, wb.y + 16, 26, 14, -0.2, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = '#f97316';
        ctx.lineWidth = 1;
        ctx.stroke();
      }
    });
  };

  const drawTrees = (
    ctx: CanvasRenderingContext2D,
    trees: Tree[],
    timeSec: number,
    camX: number,
    camY: number,
    screenW: number,
    screenH: number
  ) => {
    trees.forEach((t) => {
      if (t.x < camX - 100 || t.x > camX + screenW + 100 || t.y < camY - 100 || t.y > camY + screenH + 100) return;

      const sway = Math.sin(timeSec * 1.8 + t.x * 0.05) * 3;

      // Drop Shadow
      ctx.fillStyle = 'rgba(2, 6, 23, 0.55)';
      ctx.beginPath();
      ctx.ellipse(t.x, t.y + 12, 24 * t.scale, 11 * t.scale, 0, 0, Math.PI * 2);
      ctx.fill();

      if (t.type === 'pine') {
        // Detailed Pine Trunk with Bark Texture
        ctx.fillStyle = '#451a03';
        ctx.fillRect(t.x - 5 * t.scale, t.y - 12 * t.scale, 10 * t.scale, 24 * t.scale);

        ctx.fillStyle = '#271002';
        ctx.fillRect(t.x - 2 * t.scale, t.y - 12 * t.scale, 3 * t.scale, 24 * t.scale);

        // 3-Tiered Conical Pine Needles with Highlights & Shadows
        const tiers = [
          { yOffset: -10, size: 38, baseColor: '#064e3b', topColor: '#047857' },
          { yOffset: -32, size: 30, baseColor: '#047857', topColor: '#059669' },
          { yOffset: -52, size: 22, baseColor: '#059669', topColor: '#10b981' },
        ];

        tiers.forEach((tier) => {
          // Dark Shadow Base Tier
          ctx.fillStyle = tier.baseColor;
          ctx.beginPath();
          ctx.moveTo(t.x + sway, t.y + tier.yOffset * t.scale - tier.size * t.scale);
          ctx.lineTo(t.x - tier.size * t.scale, t.y + tier.yOffset * t.scale);
          ctx.lineTo(t.x + tier.size * t.scale, t.y + tier.yOffset * t.scale);
          ctx.closePath();
          ctx.fill();

          // Left Sunlight Highlight Face
          ctx.fillStyle = tier.topColor;
          ctx.beginPath();
          ctx.moveTo(t.x + sway, t.y + tier.yOffset * t.scale - tier.size * t.scale);
          ctx.lineTo(t.x - tier.size * t.scale, t.y + tier.yOffset * t.scale);
          ctx.lineTo(t.x + sway, t.y + tier.yOffset * t.scale);
          ctx.closePath();
          ctx.fill();
        });
      } else if (t.type === 'oak') {
        // Detailed Oak Trunk & Roots
        ctx.fillStyle = '#78350f';
        ctx.beginPath();
        ctx.moveTo(t.x - 8 * t.scale, t.y + 12 * t.scale);
        ctx.lineTo(t.x - 5 * t.scale, t.y - 18 * t.scale);
        ctx.lineTo(t.x + 5 * t.scale, t.y - 18 * t.scale);
        ctx.lineTo(t.x + 8 * t.scale, t.y + 12 * t.scale);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = '#451a03';
        ctx.fillRect(t.x - 1 * t.scale, t.y - 18 * t.scale, 3 * t.scale, 30 * t.scale);

        // Multi-Layered Volumetric Canopy (Sunlight top-left, Shadow bottom-right)
        // Deep Shadow Base
        ctx.fillStyle = '#14532d';
        ctx.beginPath();
        ctx.arc(t.x + sway + 4, t.y - 32 * t.scale, 34 * t.scale, 0, Math.PI * 2);
        ctx.fill();

        // Main Foliage Body
        ctx.fillStyle = '#15803d';
        ctx.beginPath();
        ctx.arc(t.x + sway, t.y - 36 * t.scale, 32 * t.scale, 0, Math.PI * 2);
        ctx.fill();

        // Top-Left Highlights
        ctx.fillStyle = '#22c55e';
        ctx.beginPath();
        ctx.arc(t.x - 10 + sway, t.y - 44 * t.scale, 22 * t.scale, 0, Math.PI * 2);
        ctx.arc(t.x + 12 + sway, t.y - 40 * t.scale, 18 * t.scale, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#4ade80';
        ctx.beginPath();
        ctx.arc(t.x - 14 + sway, t.y - 48 * t.scale, 12 * t.scale, 0, Math.PI * 2);
        ctx.fill();
      } else if (t.type === 'dead_swamp') {
        // Twisted Gnarled Trunk
        ctx.strokeStyle = '#27272a';
        ctx.lineWidth = 7 * t.scale;
        ctx.beginPath();
        ctx.moveTo(t.x, t.y + 5);
        ctx.lineTo(t.x - 2, t.y - 35 * t.scale);
        ctx.lineTo(t.x - 20 * t.scale + sway, t.y - 58 * t.scale);
        ctx.moveTo(t.x - 2, t.y - 25 * t.scale);
        ctx.lineTo(t.x + 22 * t.scale + sway, t.y - 50 * t.scale);
        ctx.stroke();

        ctx.strokeStyle = '#52525b';
        ctx.lineWidth = 3 * t.scale;
        ctx.stroke();

        // Spanish Moss Hanging Drapes
        ctx.strokeStyle = '#4d7c0f';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(t.x - 14 * t.scale, t.y - 50 * t.scale);
        ctx.lineTo(t.x - 14 * t.scale + sway * 0.5, t.y - 28 * t.scale);
        ctx.moveTo(t.x + 16 * t.scale, t.y - 42 * t.scale);
        ctx.lineTo(t.x + 16 * t.scale + sway * 0.5, t.y - 20 * t.scale);
        ctx.stroke();
      } else if (t.type === 'crystal_pine') {
        // Crystalline Tree Trunk
        ctx.fillStyle = '#1e1b4b';
        ctx.fillRect(t.x - 5 * t.scale, t.y - 10 * t.scale, 10 * t.scale, 20 * t.scale);

        // Translucent Crystal Needle Pyramid
        const cryGrad = ctx.createLinearGradient(t.x - 26 * t.scale, 0, t.x + 26 * t.scale, 0);
        cryGrad.addColorStop(0, '#2563eb');
        cryGrad.addColorStop(0.5, '#60a5fa');
        cryGrad.addColorStop(1, '#1d4ed8');

        ctx.fillStyle = cryGrad;
        ctx.beginPath();
        ctx.moveTo(t.x + sway, t.y - 60 * t.scale);
        ctx.lineTo(t.x - 28 * t.scale, t.y - 15 * t.scale);
        ctx.lineTo(t.x + 28 * t.scale, t.y - 15 * t.scale);
        ctx.closePath();
        ctx.fill();

        // Crystal Facet Specular Reflection
        ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
        ctx.beginPath();
        ctx.moveTo(t.x + sway, t.y - 60 * t.scale);
        ctx.lineTo(t.x - 28 * t.scale, t.y - 15 * t.scale);
        ctx.lineTo(t.x + sway, t.y - 15 * t.scale);
        ctx.closePath();
        ctx.fill();

        // Glowing Mana Star Tip
        ctx.fillStyle = '#bfdbfe';
        ctx.beginPath();
        ctx.arc(t.x + sway, t.y - 60 * t.scale, 6, 0, Math.PI * 2);
        ctx.fill();
      }
    });
  };

  // Helper function to render Circular Stone Sanctuary Plaza
  const drawSanctuaryPlaza = (
    ctx: CanvasRenderingContext2D,
    spawnX: number,
    spawnY: number,
    timeSec: number
  ) => {
    ctx.save();

    const innerRadius = 200;
    const moatOuterRadius = 248;
    const totalRadius = 280;

    // 1. Soft Ambient Shadow under Sanctuary Structure
    const groundShadow = ctx.createRadialGradient(spawnX, spawnY, innerRadius, spawnX, spawnY, totalRadius + 25);
    groundShadow.addColorStop(0, 'rgba(2, 6, 23, 0.55)');
    groundShadow.addColorStop(0.8, 'rgba(2, 6, 23, 0.2)');
    groundShadow.addColorStop(1, 'transparent');
    ctx.fillStyle = groundShadow;
    ctx.beginPath();
    ctx.arc(spawnX, spawnY, totalRadius + 25, 0, Math.PI * 2);
    ctx.fill();

    // 2. Gnarled Ancient Tree Roots & Ferns on Outer Bank Rim
    const rootAngles = [0.15, 0.65, 1.15, 1.7, 2.2, 2.75, 3.3, 3.85, 4.35, 4.9, 5.45, 6.0];
    rootAngles.forEach((angle) => {
      const rx = spawnX + Math.cos(angle) * 252;
      const ry = spawnY + Math.sin(angle) * 252;

      // Twisted Root
      ctx.strokeStyle = '#27170a';
      ctx.lineWidth = 10;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.quadraticCurveTo(
        rx + Math.cos(angle + 0.3) * 25,
        ry + Math.sin(angle + 0.3) * 25,
        rx + Math.cos(angle + 0.5) * 45,
        ry + Math.sin(angle + 0.5) * 45
      );
      ctx.stroke();

      ctx.strokeStyle = '#452209';
      ctx.lineWidth = 6;
      ctx.stroke();

      // Fern Foliage over Roots
      ctx.fillStyle = '#15803d';
      ctx.beginPath();
      ctx.arc(rx, ry, 13, 0, Math.PI * 2);
      ctx.arc(rx + 8, ry - 5, 9, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#22c55e';
      ctx.beginPath();
      ctx.arc(rx - 3, ry - 3, 8, 0, Math.PI * 2);
      ctx.fill();
    });

    // 3. Water Moat / Canal Ring
    ctx.fillStyle = '#24342a';
    ctx.beginPath();
    ctx.arc(spawnX, spawnY, moatOuterRadius + 5, 0, Math.PI * 2);
    ctx.fill();

    const waterGrad = ctx.createRadialGradient(spawnX, spawnY, innerRadius, spawnX, spawnY, moatOuterRadius);
    waterGrad.addColorStop(0, '#112b28');
    waterGrad.addColorStop(0.35, '#19443e');
    waterGrad.addColorStop(0.75, '#133934');
    waterGrad.addColorStop(1, '#0c2220');

    ctx.fillStyle = waterGrad;
    ctx.beginPath();
    ctx.arc(spawnX, spawnY, moatOuterRadius, 0, Math.PI * 2);
    ctx.arc(spawnX, spawnY, innerRadius, 0, Math.PI * 2, true);
    ctx.fill();

    // Animated Water Ripples
    const rPulse1 = innerRadius + 6 + ((timeSec * 16) % 36);
    const rPulse2 = innerRadius + 6 + ((timeSec * 16 + 18) % 36);
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.28)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(spawnX, spawnY, rPulse1, 0, Math.PI * 2);
    ctx.arc(spawnX, spawnY, rPulse2, 0, Math.PI * 2);
    ctx.stroke();

    // Inner Stone Bank Rim
    ctx.strokeStyle = '#1b2721';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(spawnX, spawnY, innerRadius + 2, 0, Math.PI * 2);
    ctx.stroke();

    // 4. Four Stone Arch Bridges crossing the moat
    const bridgeW = 68;
    const bridgeDirs = [
      { x1: spawnX - bridgeW / 2, y1: spawnY - moatOuterRadius - 6, w: bridgeW, h: moatOuterRadius - innerRadius + 12 },
      { x1: spawnX - bridgeW / 2, y1: spawnY + innerRadius - 6, w: bridgeW, h: moatOuterRadius - innerRadius + 12 },
      { x1: spawnX - moatOuterRadius - 6, y1: spawnY - bridgeW / 2, w: moatOuterRadius - innerRadius + 12, h: bridgeW },
      { x1: spawnX + innerRadius - 6, y1: spawnY - bridgeW / 2, w: moatOuterRadius - innerRadius + 12, h: bridgeW },
    ];

    bridgeDirs.forEach((b) => {
      ctx.fillStyle = '#394b3e';
      ctx.fillRect(b.x1, b.y1, b.w, b.h);

      ctx.strokeStyle = '#1b261f';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(b.x1, b.y1, b.w, b.h);

      ctx.fillStyle = '#4f6354';
      if (b.w > b.h) {
        ctx.fillRect(b.x1, b.y1, b.w, 6);
        ctx.fillRect(b.x1, b.y1 + b.h - 6, b.w, 6);
        ctx.fillStyle = '#6b8271';
        ctx.fillRect(b.x1, b.y1, b.w, 2);
        ctx.fillRect(b.x1, b.y1 + b.h - 6, b.w, 2);
      } else {
        ctx.fillRect(b.x1, b.y1, 6, b.h);
        ctx.fillRect(b.x1 + b.w - 6, b.y1, 6, b.h);
        ctx.fillStyle = '#6b8271';
        ctx.fillRect(b.x1, b.y1, 2, b.h);
        ctx.fillRect(b.x1 + b.w - 6, b.y1, 2, b.h);
      }
    });

    // 5. Inner Circular Stone Platform
    ctx.fillStyle = '#2e3d33';
    ctx.beginPath();
    ctx.arc(spawnX, spawnY, innerRadius, 0, Math.PI * 2);
    ctx.fill();

    // Concentric Decorative Stone Ring Inlays
    ctx.strokeStyle = '#1d2721';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(spawnX, spawnY, innerRadius - 2, 0, Math.PI * 2);
    ctx.arc(spawnX, spawnY, innerRadius - 38, 0, Math.PI * 2);
    ctx.arc(spawnX, spawnY, 82, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = '#435648';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(spawnX, spawnY, innerRadius - 4, 0, Math.PI * 2);
    ctx.arc(spawnX, spawnY, innerRadius - 36, 0, Math.PI * 2);
    ctx.stroke();

    // Stone Slabs Grid Pattern inside innerRadius
    const slabSize = 38;
    const minX = Math.floor((spawnX - innerRadius) / slabSize) * slabSize;
    const maxX = Math.ceil((spawnX + innerRadius) / slabSize) * slabSize;
    const minY = Math.floor((spawnY - innerRadius) / slabSize) * slabSize;
    const maxY = Math.ceil((spawnY + innerRadius) / slabSize) * slabSize;

    for (let sx = minX; sx < maxX; sx += slabSize) {
      for (let sy = minY; sy < maxY; sy += slabSize) {
        const scx = sx + slabSize / 2;
        const scy = sy + slabSize / 2;
        if (Math.hypot(scx - spawnX, scy - spawnY) <= innerRadius - 4) {
          const colorIndex = Math.abs(Math.floor(sx * 13.1 + sy * 37.3)) % 3;
          ctx.fillStyle = ['#344339', '#2c3a30', '#3c4d41'][colorIndex];
          ctx.fillRect(sx + 1, sy + 1, slabSize - 2, slabSize - 2);

          ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
          ctx.fillRect(sx + 1, sy + 1, slabSize - 2, 2);
          ctx.fillRect(sx + 1, sy + 1, 2, slabSize - 2);

          ctx.strokeStyle = '#17221b';
          ctx.lineWidth = 1.5;
          ctx.strokeRect(sx, sy, slabSize, slabSize);

          if (colorIndex === 0) {
            ctx.fillStyle = '#16a34a';
            ctx.fillRect(sx + 2, sy + 2, 5, 3);
            ctx.fillRect(sx + slabSize - 7, sy + slabSize - 5, 4, 3);
          }
        }
      }
    }

    // 6. Overgrown Vines & Moss Creeping In From Edges
    for (let a = 0; a < Math.PI * 2; a += 0.3) {
      const vx = spawnX + Math.cos(a) * (innerRadius - 8);
      const vy = spawnY + Math.sin(a) * (innerRadius - 8);

      ctx.fillStyle = '#15803d';
      ctx.beginPath();
      ctx.arc(vx, vy, 7 + (Math.sin(a * 5) + 1) * 3, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#166534';
      ctx.beginPath();
      ctx.arc(vx + 2, vy + 2, 5 + (Math.cos(a * 4) + 1) * 2.5, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  };

  const drawRuinProps = (
    ctx: CanvasRenderingContext2D,
    ruinProps: RuinProp[],
    timeSec: number,
    camX: number,
    camY: number,
    screenW: number,
    screenH: number,
    particles: Particle[]
  ) => {
    // 1. Sanctuary Props at Spawn (Clean Plaza)
    // Props (torches, campfire, crates, signpost) removed per user request.

    // 2. Ruin Props
    ruinProps.forEach((rp) => {
      if (rp.x < camX - 80 || rp.x > camX + screenW + 80 || rp.y < camY - 80 || rp.y > camY + screenH + 80) return;

      if (rp.type === 'pillar_intact') {
        // Shadow
        ctx.fillStyle = 'rgba(2, 6, 23, 0.45)';
        ctx.beginPath();
        ctx.ellipse(rp.x, rp.y + 6, 18 * rp.scale, 8 * rp.scale, 0, 0, Math.PI * 2);
        ctx.fill();

        // Pillar Body
        ctx.fillStyle = '#334155';
        ctx.fillRect(rp.x - 12 * rp.scale, rp.y - 48 * rp.scale, 24 * rp.scale, 52 * rp.scale);

        // Fluting lines
        ctx.strokeStyle = '#1e293b';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(rp.x - 5 * rp.scale, rp.y - 44 * rp.scale);
        ctx.lineTo(rp.x - 5 * rp.scale, rp.y + 2 * rp.scale);
        ctx.moveTo(rp.x + 5 * rp.scale, rp.y - 44 * rp.scale);
        ctx.lineTo(rp.x + 5 * rp.scale, rp.y + 2 * rp.scale);
        ctx.stroke();

        // Plinth base & Capital top
        ctx.fillStyle = '#64748b';
        ctx.fillRect(rp.x - 16 * rp.scale, rp.y - 54 * rp.scale, 32 * rp.scale, 8 * rp.scale);
        ctx.fillRect(rp.x - 16 * rp.scale, rp.y + 2 * rp.scale, 32 * rp.scale, 8 * rp.scale);

        // Ivy vines
        ctx.strokeStyle = '#16a34a';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(rp.x - 12 * rp.scale, rp.y - 10 * rp.scale);
        ctx.quadraticCurveTo(rp.x, rp.y - 25 * rp.scale, rp.x + 12 * rp.scale, rp.y - 38 * rp.scale);
        ctx.stroke();
      } else if (rp.type === 'pillar_broken') {
        ctx.fillStyle = 'rgba(2, 6, 23, 0.45)';
        ctx.beginPath();
        ctx.ellipse(rp.x, rp.y + 6, 18 * rp.scale, 8 * rp.scale, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#334155';
        ctx.fillRect(rp.x - 12 * rp.scale, rp.y - 20 * rp.scale, 24 * rp.scale, 24 * rp.scale);

        ctx.fillStyle = '#64748b';
        ctx.fillRect(rp.x - 16 * rp.scale, rp.y + 2 * rp.scale, 32 * rp.scale, 8 * rp.scale);

        // Jagged broken top
        ctx.fillStyle = '#1e293b';
        ctx.beginPath();
        ctx.moveTo(rp.x - 12 * rp.scale, rp.y - 20 * rp.scale);
        ctx.lineTo(rp.x - 4 * rp.scale, rp.y - 26 * rp.scale);
        ctx.lineTo(rp.x + 4 * rp.scale, rp.y - 18 * rp.scale);
        ctx.lineTo(rp.x + 12 * rp.scale, rp.y - 24 * rp.scale);
        ctx.lineTo(rp.x + 12 * rp.scale, rp.y - 20 * rp.scale);
        ctx.closePath();
        ctx.fill();
      } else if (rp.type === 'brazier') {
        // Iron Stand Base
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(rp.x - 8, rp.y - 12, 16, 16);

        ctx.strokeStyle = '#475569';
        ctx.lineWidth = 3;
        ctx.strokeRect(rp.x - 10, rp.y - 16, 20, 8);

        // Brazier Flame & Radial Aura
        const fColor = rp.brazierColor || '#f59e0b';
        const pulse = Math.sin(timeSec * 10 + rp.x) * 3;
        const grad = ctx.createRadialGradient(rp.x, rp.y - 20, 2, rp.x, rp.y - 20, Math.max(2, 18 + pulse));
        grad.addColorStop(0, '#ffffff');
        grad.addColorStop(0.4, fColor);
        grad.addColorStop(1, 'transparent');

        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(rp.x, rp.y - 20, Math.max(2, 18 + pulse), 0, Math.PI * 2);
        ctx.fill();
      } else if (rp.type === 'runic_slab') {
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(rp.x - 22 * rp.scale, rp.y - 22 * rp.scale, 44 * rp.scale, 44 * rp.scale);

        ctx.strokeStyle = '#3b82f6';
        ctx.lineWidth = 2;
        ctx.strokeRect(rp.x - 18 * rp.scale, rp.y - 18 * rp.scale, 36 * rp.scale, 36 * rp.scale);

        const pulseAlpha = 0.45 + Math.sin(timeSec * 4 + rp.x) * 0.4;
        ctx.strokeStyle = `rgba(96, 165, 250, ${pulseAlpha})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(rp.x, rp.y, 10 * rp.scale, 0, Math.PI * 2);
        ctx.moveTo(rp.x - 14 * rp.scale, rp.y);
        ctx.lineTo(rp.x + 14 * rp.scale, rp.y);
        ctx.stroke();
      } else if (rp.type === 'statue') {
        // Statue Pedestal & Chiseled Figure
        ctx.fillStyle = '#334155';
        ctx.fillRect(rp.x - 16 * rp.scale, rp.y - 10 * rp.scale, 32 * rp.scale, 16 * rp.scale);

        ctx.fillStyle = '#475569';
        ctx.beginPath();
        ctx.arc(rp.x, rp.y - 38 * rp.scale, 12 * rp.scale, 0, Math.PI * 2);
        ctx.fillRect(rp.x - 10 * rp.scale, rp.y - 28 * rp.scale, 20 * rp.scale, 20 * rp.scale);
        ctx.fill();

        ctx.fillStyle = '#64748b';
        ctx.beginPath();
        ctx.arc(rp.x - 3, rp.y - 41 * rp.scale, 4 * rp.scale, 0, Math.PI * 2);
        ctx.fill();
      }
    });
  };

  const drawDecorProps = (
    ctx: CanvasRenderingContext2D,
    decorProps: DecorProp[],
    timeSec: number,
    camX: number,
    camY: number,
    screenW: number,
    screenH: number
  ) => {
    decorProps.forEach((dp) => {
      if (dp.x < camX - 40 || dp.x > camX + screenW + 40 || dp.y < camY - 40 || dp.y > camY + screenH + 40) return;

      const sway = Math.sin(timeSec * 2.5 + (dp.swayOffset || 0)) * 2;

      if (dp.type === 'flower_red' || dp.type === 'flower_blue' || dp.type === 'flower_lavender') {
        // Stem
        ctx.strokeStyle = '#15803d';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(dp.x, dp.y);
        ctx.lineTo(dp.x + sway, dp.y - 12 * dp.scale);
        ctx.stroke();

        const petalColor =
          dp.type === 'flower_red' ? '#ef4444' : dp.type === 'flower_blue' ? '#3b82f6' : '#c084fc';

        // 5 Petal Blossom
        ctx.fillStyle = petalColor;
        for (let a = 0; a < 5; a++) {
          const pAngle = (a * Math.PI * 2) / 5;
          const px = dp.x + sway + Math.cos(pAngle) * 4 * dp.scale;
          const py = dp.y - 12 * dp.scale + Math.sin(pAngle) * 4 * dp.scale;
          ctx.beginPath();
          ctx.arc(px, py, 3 * dp.scale, 0, Math.PI * 2);
          ctx.fill();
        }

        // Pistil Center
        ctx.fillStyle = '#fef08a';
        ctx.beginPath();
        ctx.arc(dp.x + sway, dp.y - 12 * dp.scale, 2 * dp.scale, 0, Math.PI * 2);
        ctx.fill();
      } else if (dp.type === 'shroom_glow' || dp.type === 'shroom_poison') {
        const haloColor = dp.type === 'shroom_glow' ? 'rgba(56, 189, 248, 0.4)' : 'rgba(192, 132, 252, 0.4)';
        const capColor = dp.type === 'shroom_glow' ? '#38bdf8' : '#a855f7';

        // Luminous Light Aura
        const grad = ctx.createRadialGradient(dp.x, dp.y - 6, 1, dp.x, dp.y - 6, Math.max(1, 16 * dp.scale));
        grad.addColorStop(0, haloColor);
        grad.addColorStop(1, 'transparent');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(dp.x, dp.y - 6, Math.max(1, 16 * dp.scale), 0, Math.PI * 2);
        ctx.fill();

        // Stalk
        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(dp.x - 2, dp.y - 7, 4, 7);

        // Cap
        ctx.fillStyle = capColor;
        ctx.beginPath();
        ctx.arc(dp.x, dp.y - 7, 7 * dp.scale, Math.PI, Math.PI * 2);
        ctx.fill();

        // Cap Spots
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(dp.x - 3, dp.y - 10, 1.2, 0, Math.PI * 2);
        ctx.arc(dp.x + 2, dp.y - 11, 1.2, 0, Math.PI * 2);
        ctx.fill();
      } else if (dp.type === 'bush') {
        // Bush Shadow
        ctx.fillStyle = 'rgba(2, 6, 23, 0.35)';
        ctx.beginPath();
        ctx.ellipse(dp.x, dp.y + 4, 16 * dp.scale, 7 * dp.scale, 0, 0, Math.PI * 2);
        ctx.fill();

        // Leaf Clumps
        ctx.fillStyle = '#166534';
        ctx.beginPath();
        ctx.arc(dp.x, dp.y - 2, 14 * dp.scale, 0, Math.PI * 2);
        ctx.arc(dp.x - 9 * dp.scale, dp.y + 2, 10 * dp.scale, 0, Math.PI * 2);
        ctx.arc(dp.x + 9 * dp.scale, dp.y + 2, 10 * dp.scale, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#22c55e';
        ctx.beginPath();
        ctx.arc(dp.x - 4, dp.y - 6, 8 * dp.scale, 0, Math.PI * 2);
        ctx.fill();

        // Wild Berries
        ctx.fillStyle = '#dc2626';
        ctx.beginPath();
        ctx.arc(dp.x - 5, dp.y - 4, 2.5, 0, Math.PI * 2);
        ctx.arc(dp.x + 6, dp.y - 2, 2.5, 0, Math.PI * 2);
        ctx.arc(dp.x, dp.y + 3, 2.5, 0, Math.PI * 2);
        ctx.fill();
      } else if (dp.type === 'crate') {
        // Wooden Plank Crate with Iron Brackets
        ctx.fillStyle = '#78350f';
        ctx.fillRect(dp.x - 11 * dp.scale, dp.y - 11 * dp.scale, 22 * dp.scale, 22 * dp.scale);

        // Plank Dividers
        ctx.strokeStyle = '#451a03';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(dp.x - 11 * dp.scale, dp.y - 4 * dp.scale);
        ctx.lineTo(dp.x + 11 * dp.scale, dp.y - 4 * dp.scale);
        ctx.moveTo(dp.x - 11 * dp.scale, dp.y + 3 * dp.scale);
        ctx.lineTo(dp.x + 11 * dp.scale, dp.y + 3 * dp.scale);
        ctx.stroke();

        // Iron Frame & Cross Brace
        ctx.strokeStyle = '#f59e0b';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(dp.x - 11 * dp.scale, dp.y - 11 * dp.scale, 22 * dp.scale, 22 * dp.scale);
        ctx.beginPath();
        ctx.moveTo(dp.x - 11 * dp.scale, dp.y - 11 * dp.scale);
        ctx.lineTo(dp.x + 11 * dp.scale, dp.y + 11 * dp.scale);
        ctx.stroke();
      } else if (dp.type === 'magma_crystal') {
        // Glowing Volcanic Crystal Spikes
        ctx.fillStyle = '#f97316';
        ctx.beginPath();
        ctx.moveTo(dp.x, dp.y - 18 * dp.scale);
        ctx.lineTo(dp.x - 8 * dp.scale, dp.y);
        ctx.lineTo(dp.x + 8 * dp.scale, dp.y);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = '#fef08a';
        ctx.beginPath();
        ctx.moveTo(dp.x + 3 * dp.scale, dp.y - 14 * dp.scale);
        ctx.lineTo(dp.x, dp.y);
        ctx.lineTo(dp.x + 8 * dp.scale, dp.y);
        ctx.closePath();
        ctx.fill();
      }
    });
  };

  const drawAtmosphericLightingAndWeather = (
    ctx: CanvasRenderingContext2D,
    timeSec: number,
    camX: number,
    camY: number,
    screenW: number,
    screenH: number,
    particles: Particle[]
  ) => {
    // Ambient Atmosphere Particles (Pollen / Mana Motes)
    if (Math.random() < 0.35) {
      const px = camX + Math.random() * screenW;
      const py = camY + Math.random() * screenH;
      particles.push({
        x: px,
        y: py,
        vx: 12 + Math.random() * 18,
        vy: -5 + Math.random() * 10,
        life: 1.8,
        maxLife: 1.8,
        size: 1.5 + Math.random() * 1.5,
        color: Math.random() < 0.5 ? '#4ade80' : Math.random() < 0.8 ? '#60a5fa' : '#fef08a',
      });
    }

    // Screen Edge Vignette Overlay
    const vignetteGrad = ctx.createRadialGradient(
      camX + screenW / 2,
      camY + screenH / 2,
      Math.max(screenW, screenH) * 0.45,
      camX + screenW / 2,
      camY + screenH / 2,
      Math.max(screenW, screenH) * 0.75
    );
    vignetteGrad.addColorStop(0, 'transparent');
    vignetteGrad.addColorStop(1, 'rgba(2, 6, 23, 0.42)');

    ctx.fillStyle = vignetteGrad;
    ctx.fillRect(camX, camY, screenW, screenH);
  };

  const drawDetailedAnimatedEnemy = (
    ctx: CanvasRenderingContext2D,
    enemy: Enemy,
    timeSec: number,
    dt: number,
    particles: Particle[],
    player: Player
  ) => {
    const ex = enemy.x;
    const ey = enemy.y;
    const speed = Math.hypot(enemy.vx, enemy.vy);
    const isMoving = speed > 5;
    const facingRight = enemy.facing === 'right';
    const scaleX = facingRight ? 1 : -1;

    // Angle towards player for eye targeting
    const angleToPlayer = Math.atan2(player.y - ey, player.x - ex);

    // Hit flash / Squish effect
    let squishScaleX = 1;
    let squishScaleY = 1;
    if (enemy.isHit) {
      squishScaleX = 1.22;
      squishScaleY = 0.82;
      // Reset isHit flag smoothly
      if (Math.random() < 0.3) enemy.isHit = false;
    }

    ctx.save();

    // 1. DYNAMIC SHADOW
    ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
    ctx.beginPath();
    ctx.ellipse(
      ex,
      ey + enemy.size * 0.45,
      enemy.size * 0.95 * squishScaleX,
      enemy.size * 0.42 * squishScaleY,
      0,
      0,
      Math.PI * 2
    );
    ctx.fill();

    // 2. ENEMY BODY RENDERING
    if (enemy.type === 'slime') {
      // =====================================
      // SLIME (СЛИЗЕНЬ) - ANIMATED GELATINOUS CREATURE
      // =====================================
      const bounceFreq = isMoving ? 12 : 5;
      const bounce = Math.sin(timeSec * bounceFreq + ex * 0.1);
      const walkSquishX = isMoving ? 1 + bounce * 0.15 : 1 + bounce * 0.05;
      const walkSquishY = isMoving ? 1 - bounce * 0.15 : 1 - bounce * 0.05;

      const bodyRadius = enemy.size;

      // Slime Trail Gel Particles
      if (isMoving && Math.random() < 0.2) {
        particles.push({
          x: ex + (Math.random() - 0.5) * bodyRadius,
          y: ey + bodyRadius * 0.3 + (Math.random() - 0.5) * 4,
          vx: (Math.random() - 0.5) * 10,
          vy: (Math.random() - 0.5) * 10,
          life: 0.3,
          maxLife: 0.3,
          size: 2 + Math.random() * 2.5,
          color: 'rgba(34, 197, 94, 0.7)',
        });
      }

      ctx.save();
      ctx.translate(ex, ey);
      ctx.scale(walkSquishX * squishScaleX, walkSquishY * squishScaleY);

      // A. Outer Gel Body (Radial Gradient for 3D Specular Shading)
      const gelGrad = ctx.createRadialGradient(
        -bodyRadius * 0.3,
        -bodyRadius * 0.3,
        2,
        0,
        0,
        bodyRadius * 1.1
      );
      gelGrad.addColorStop(0, '#bfe89d');
      gelGrad.addColorStop(0.35, '#4ade80');
      gelGrad.addColorStop(0.75, '#22c55e');
      gelGrad.addColorStop(1, '#15803d');

      ctx.fillStyle = gelGrad;
      ctx.beginPath();
      // Organic rounded dome shape
      ctx.moveTo(-bodyRadius, bodyRadius * 0.2);
      ctx.bezierCurveTo(
        -bodyRadius * 1.1, -bodyRadius * 0.8,
        bodyRadius * 1.1, -bodyRadius * 0.8,
        bodyRadius, bodyRadius * 0.2
      );
      ctx.bezierCurveTo(
        bodyRadius * 0.8, bodyRadius * 0.6,
        -bodyRadius * 0.8, bodyRadius * 0.6,
        -bodyRadius, bodyRadius * 0.2
      );
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = enemy.isHit ? '#ffffff' : '#166534';
      ctx.lineWidth = enemy.isHit ? 3 : 2;
      ctx.stroke();

      // B. Specular Gloss Curve Reflection
      ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
      ctx.beginPath();
      ctx.ellipse(
        -bodyRadius * 0.35,
        -bodyRadius * 0.35,
        bodyRadius * 0.35,
        bodyRadius * 0.18,
        -Math.PI / 4,
        0,
        Math.PI * 2
      );
      ctx.fill();

      // C. Floating Inner Core Nucleus
      const coreY = Math.sin(timeSec * 3 + ex) * 2;
      ctx.fillStyle = '#bef264';
      ctx.beginPath();
      ctx.arc(0, coreY, bodyRadius * 0.32, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#86efac';
      ctx.beginPath();
      ctx.arc(1, coreY - 1, bodyRadius * 0.18, 0, Math.PI * 2);
      ctx.fill();

      // D. Slime Face / Eyes
      const eyeOffset = bodyRadius * 0.32;
      const eyeY = -bodyRadius * 0.1;
      const pupilLookX = Math.cos(angleToPlayer) * 2.5;
      const pupilLookY = Math.sin(angleToPlayer) * 2.5;

      if (enemy.state === 'AGGRO') {
        // Angry Slanted Eyes
        ctx.fillStyle = '#022c22';

        // Left & Right Eye
        ctx.beginPath();
        ctx.arc(-eyeOffset, eyeY, 4.5, 0, Math.PI * 2);
        ctx.arc(eyeOffset, eyeY, 4.5, 0, Math.PI * 2);
        ctx.fill();

        // Red glowing pupils
        ctx.fillStyle = '#ef4444';
        ctx.beginPath();
        ctx.arc(-eyeOffset + pupilLookX, eyeY + pupilLookY, 2.2, 0, Math.PI * 2);
        ctx.arc(eyeOffset + pupilLookX, eyeY + pupilLookY, 2.2, 0, Math.PI * 2);
        ctx.fill();

        // Angry Slanted Eyebrows
        ctx.strokeStyle = '#022c22';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-eyeOffset - 5, eyeY - 6);
        ctx.lineTo(-eyeOffset + 3, eyeY - 2);
        ctx.moveTo(eyeOffset + 5, eyeY - 6);
        ctx.lineTo(eyeOffset - 3, eyeY - 2);
        ctx.stroke();

        // Jagged mouth
        ctx.fillStyle = '#022c22';
        ctx.beginPath();
        ctx.moveTo(-4, eyeY + 8);
        ctx.lineTo(0, eyeY + 11);
        ctx.lineTo(4, eyeY + 8);
        ctx.lineTo(2, eyeY + 12);
        ctx.lineTo(-2, eyeY + 12);
        ctx.closePath();
        ctx.fill();
      } else {
        // Cute Expressive Eyes
        ctx.fillStyle = '#022c22';
        ctx.beginPath();
        ctx.arc(-eyeOffset, eyeY, 4, 0, Math.PI * 2);
        ctx.arc(eyeOffset, eyeY, 4, 0, Math.PI * 2);
        ctx.fill();

        // Pupil Glint
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(-eyeOffset - 1, eyeY - 1, 1.8, 0, Math.PI * 2);
        ctx.arc(eyeOffset - 1, eyeY - 1, 1.8, 0, Math.PI * 2);
        ctx.fill();

        // Smile
        ctx.strokeStyle = '#022c22';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(0, eyeY + 6, 4, 0, Math.PI);
        ctx.stroke();
      }

      ctx.restore();
    } else if (enemy.type === 'polar_bear') {
      // =====================================
      // POLAR BEAR (БЕЛЫЙ МЕДВЕДЬ) - NORTHERN FROST BEAST
      // =====================================
      const size = enemy.size;
      const runTime = timeSec * (isMoving ? 14 : 3);
      const legCycle = Math.sin(runTime) * (isMoving ? 11 : 2.5);
      const bodyBob = Math.abs(Math.sin(runTime)) * (isMoving ? 3.5 : 1);

      // Cold Frost Breath / Snow Motes when moving or AGGRO
      if (enemy.state === 'AGGRO' || (isMoving && Math.random() < 0.25)) {
        particles.push({
          x: ex + scaleX * size * 0.7 + (Math.random() - 0.5) * 6,
          y: ey - size * 0.1 + (Math.random() - 0.5) * 6,
          vx: scaleX * (20 + Math.random() * 15),
          vy: -10 - Math.random() * 12,
          life: 0.35,
          maxLife: 0.35,
          size: 2 + Math.random() * 2.5,
          color: 'rgba(224, 242, 254, 0.75)',
        });
      }

      // Snow footprints dust when moving
      if (isMoving && Math.random() < 0.25) {
        particles.push({
          x: ex - scaleX * size * 0.5 + (Math.random() - 0.5) * 8,
          y: ey + size * 0.5 + (Math.random() - 0.5) * 4,
          vx: (Math.random() - 0.5) * 10,
          vy: -8 - Math.random() * 8,
          life: 0.3,
          maxLife: 0.3,
          size: 2.5 + Math.random() * 2,
          color: 'rgba(241, 245, 249, 0.65)',
        });
      }

      ctx.save();
      ctx.translate(ex, ey - bodyBob);
      ctx.scale(scaleX * squishScaleX, squishScaleY);

      // A. HEAVY FURRY LEGS & PAWS (4 legs trotting)
      const legColor = '#e2e8f0';
      const shadowLegColor = '#cbd5e1';
      const clawColor = '#334155';

      // Back Legs
      ctx.fillStyle = shadowLegColor;
      ctx.fillRect(-size * 0.55 - legCycle * 0.5, size * 0.1, 9, size * 0.55);
      ctx.fillRect(size * 0.15 + legCycle * 0.5, size * 0.1, 9, size * 0.55);

      // Front Legs
      ctx.fillStyle = legColor;
      ctx.fillRect(-size * 0.35 + legCycle * 0.5, size * 0.15, 10, size * 0.52);
      ctx.fillRect(size * 0.35 - legCycle * 0.5, size * 0.15, 10, size * 0.52);

      // Claws / Paws Pads
      ctx.fillStyle = clawColor;
      ctx.fillRect(-size * 0.55 - legCycle * 0.5, size * 0.62, 9, 3.5);
      ctx.fillRect(size * 0.15 + legCycle * 0.5, size * 0.62, 9, 3.5);
      ctx.fillRect(-size * 0.35 + legCycle * 0.5, size * 0.64, 10, 3.5);
      ctx.fillRect(size * 0.35 - legCycle * 0.5, size * 0.64, 10, 3.5);

      // B. STUBBY POLAR BEAR TAIL
      const tailWag = Math.sin(timeSec * 8) * 0.2;
      ctx.fillStyle = '#f1f5f9';
      ctx.beginPath();
      ctx.arc(-size * 0.85, -size * 0.1 + tailWag * 4, 6, 0, Math.PI * 2);
      ctx.fill();

      // C. MASSIVE POLAR BEAR TORSO & SHOULDER HUMP
      const bodyGrad = ctx.createLinearGradient(-size * 0.8, -size * 0.6, size * 0.8, size * 0.4);
      bodyGrad.addColorStop(0, '#f8fafc');
      bodyGrad.addColorStop(0.5, '#f1f5f9');
      bodyGrad.addColorStop(1, '#cbd5e1');

      ctx.fillStyle = bodyGrad;
      ctx.beginPath();
      ctx.moveTo(-size * 0.7, size * 0.2);
      ctx.bezierCurveTo(-size * 0.9, -size * 0.3, -size * 0.5, -size * 0.65, -size * 0.1, -size * 0.6);
      ctx.bezierCurveTo(size * 0.15, -size * 0.65, size * 0.5, -size * 0.45, size * 0.65, -size * 0.1);
      ctx.bezierCurveTo(size * 0.75, size * 0.2, size * 0.4, size * 0.45, -size * 0.2, size * 0.45);
      ctx.bezierCurveTo(-0.6 * size, size * 0.45, -size * 0.8, size * 0.35, -size * 0.7, size * 0.2);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = enemy.isHit ? '#ffffff' : '#94a3b8';
      ctx.lineWidth = enemy.isHit ? 3 : 1.5;
      ctx.stroke();

      // Fluffy Back Fur Sheen Highlight
      ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
      ctx.beginPath();
      ctx.ellipse(-size * 0.2, -size * 0.4, size * 0.35, size * 0.15, -0.2, 0, Math.PI * 2);
      ctx.fill();

      // D. LARGE BEAR HEAD & MUZZLE
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.arc(size * 0.55, -size * 0.15, size * 0.38, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = enemy.isHit ? '#ffffff' : '#94a3b8';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Round Fluffy Bear Ears
      ctx.fillStyle = '#e2e8f0';
      ctx.beginPath();
      ctx.arc(size * 0.45, -size * 0.48, size * 0.13, 0, Math.PI * 2);
      ctx.arc(size * 0.65, -size * 0.48, size * 0.12, 0, Math.PI * 2);
      ctx.fill();

      // Inner Ear Shadow
      ctx.fillStyle = '#94a3b8';
      ctx.beginPath();
      ctx.arc(size * 0.45, -size * 0.48, size * 0.06, 0, Math.PI * 2);
      ctx.arc(size * 0.65, -size * 0.48, size * 0.05, 0, Math.PI * 2);
      ctx.fill();

      // Snout / Muzzle
      ctx.fillStyle = '#f1f5f9';
      ctx.beginPath();
      ctx.ellipse(size * 0.78, -size * 0.1, size * 0.22, size * 0.16, 0, 0, Math.PI * 2);
      ctx.fill();

      // Black Nose
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(size * 0.92, -size * 0.14, 3.5, 0, Math.PI * 2);
      ctx.fill();

      // E. EYES & EXPRESSIONS
      const eyeX = size * 0.62;
      const eyeY = -size * 0.22;

      if (enemy.state === 'AGGRO') {
        // Glowing Ice Blue / Fierce Aggro Eyes
        ctx.fillStyle = '#38bdf8';
        ctx.beginPath();
        ctx.arc(eyeX, eyeY, 4, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#0284c7';
        ctx.beginPath();
        ctx.arc(eyeX + 1, eyeY, 2, 0, Math.PI * 2);
        ctx.fill();

        // Angry Brow
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(eyeX - 4, eyeY - 5);
        ctx.lineTo(eyeX + 3, eyeY - 2);
        ctx.stroke();

        // Open Roaring Mouth with Fangs
        ctx.fillStyle = '#0f172a';
        ctx.beginPath();
        ctx.arc(size * 0.82, -size * 0.05, 4, 0, Math.PI);
        ctx.fill();

        // White Sharp Fangs
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(size * 0.78, -size * 0.05, 2, 3);
        ctx.fillRect(size * 0.84, -size * 0.05, 2, 3);
      } else {
        // Calm Dark Eyes
        ctx.fillStyle = '#0f172a';
        ctx.beginPath();
        ctx.arc(eyeX, eyeY, 3.5, 0, Math.PI * 2);
        ctx.fill();

        // Pupil Glint
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(eyeX + 1, eyeY - 1, 1.2, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    } else if (enemy.type === 'goblin') {
      // =====================================
      // GOBLIN (ГОБЛИН) - NIMBLE GREEN ROGUE
      // =====================================
      const size = enemy.size;
      const runTime = timeSec * (isMoving ? 18 : 4);
      const legCycle = Math.sin(runTime) * (isMoving ? 10 : 2);
      const bodyBob = Math.abs(Math.sin(runTime)) * (isMoving ? 3 : 1);

      ctx.save();
      ctx.translate(ex, ey - bodyBob);
      ctx.scale(scaleX * squishScaleX, squishScaleY);

      // A. Legs
      ctx.fillStyle = '#15803d'; // Green skin
      ctx.fillRect(-size * 0.3 + legCycle, size * 0.1, 6, size * 0.45);
      ctx.fillRect(size * 0.1 - legCycle, size * 0.1, 6, size * 0.45);

      // Brown Boots
      ctx.fillStyle = '#78350f';
      ctx.fillRect(-size * 0.35 + legCycle, size * 0.4, 8, 4);
      ctx.fillRect(size * 0.05 - legCycle, size * 0.4, 8, 4);

      // B. Torso (Leather Harness / Vest)
      ctx.fillStyle = '#16a34a'; // Goblin Green Skin
      ctx.beginPath();
      ctx.ellipse(0, 0, size * 0.45, size * 0.35, 0, 0, Math.PI * 2);
      ctx.fill();

      // Brown Tattered Vest
      ctx.fillStyle = '#854d0e';
      ctx.beginPath();
      ctx.rect(-size * 0.3, -size * 0.2, size * 0.6, size * 0.38);
      ctx.fill();

      // C. Pointy Goblin Ears & Head
      ctx.fillStyle = '#16a34a';
      // Head
      ctx.beginPath();
      ctx.arc(size * 0.2, -size * 0.35, size * 0.3, 0, Math.PI * 2);
      ctx.fill();

      // Left Pointy Ear
      ctx.beginPath();
      ctx.moveTo(-size * 0.05, -size * 0.4);
      ctx.lineTo(-size * 0.45, -size * 0.6);
      ctx.lineTo(-size * 0.05, -size * 0.25);
      ctx.closePath();
      ctx.fill();

      // Right Pointy Ear
      ctx.beginPath();
      ctx.moveTo(size * 0.25, -size * 0.45);
      ctx.lineTo(size * 0.45, -size * 0.65);
      ctx.lineTo(size * 0.35, -size * 0.28);
      ctx.closePath();
      ctx.fill();

      // D. Cunning Eyes & Mouth
      const eyeX = size * 0.3;
      const eyeY = -size * 0.4;
      ctx.fillStyle = enemy.state === 'AGGRO' ? '#ef4444' : '#facc15';
      ctx.beginPath();
      ctx.arc(eyeX, eyeY, 3, 0, Math.PI * 2);
      ctx.fill();

      // Small fangs / Grin
      ctx.strokeStyle = '#052e16';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(size * 0.32, -size * 0.28, 3, 0, Math.PI);
      ctx.stroke();

      // Sharp Dagger in Hand
      ctx.fillStyle = '#94a3b8';
      ctx.beginPath();
      ctx.moveTo(size * 0.4, -size * 0.1);
      ctx.lineTo(size * 0.75, -size * 0.25);
      ctx.lineTo(size * 0.45, 0);
      ctx.closePath();
      ctx.fill();

      ctx.restore();
    } else if (enemy.type === 'skeleton_mage') {
      // =====================================
      // SKELETON MAGE (СКЕЛЕТ-МАГ)
      // =====================================
      const size = enemy.size;
      const runTime = timeSec * (isMoving ? 14 : 3);
      const legCycle = Math.sin(runTime) * (isMoving ? 8 : 2);
      const floatBob = Math.sin(timeSec * 4) * 4;

      ctx.save();
      ctx.translate(ex, ey - floatBob);
      ctx.scale(scaleX * squishScaleX, squishScaleY);

      // Arcane Shadow beneath feet
      ctx.fillStyle = 'rgba(168, 85, 247, 0.25)';
      ctx.beginPath();
      ctx.ellipse(0, size * 0.45, size * 0.5, size * 0.2, 0, 0, Math.PI * 2);
      ctx.fill();

      // Dark Indigo Robe
      ctx.fillStyle = '#1e1b4b';
      ctx.beginPath();
      ctx.moveTo(-size * 0.35, -size * 0.1);
      ctx.lineTo(size * 0.35, -size * 0.1);
      ctx.lineTo(size * 0.4, size * 0.45 + legCycle * 0.3);
      ctx.lineTo(-size * 0.4, size * 0.45 - legCycle * 0.3);
      ctx.closePath();
      ctx.fill();

      // Slender Spine & Ribs
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(0, -size * 0.3);
      ctx.lineTo(0, size * 0.05);
      ctx.moveTo(-size * 0.2, -size * 0.2);
      ctx.lineTo(size * 0.2, -size * 0.2);
      ctx.moveTo(-size * 0.18, -size * 0.1);
      ctx.lineTo(size * 0.18, -size * 0.1);
      ctx.stroke();

      // Deep Hood
      ctx.fillStyle = '#312e81';
      ctx.beginPath();
      ctx.arc(0, -size * 0.4, size * 0.35, Math.PI, 0);
      ctx.fill();

      // Skull
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.arc(size * 0.1, -size * 0.35, size * 0.26, 0, Math.PI * 2);
      ctx.fill();

      // Eye Sockets & Glowing Purple Eye
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(size * 0.2, -size * 0.38, 3.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#c084fc';
      ctx.beginPath();
      ctx.arc(size * 0.22, -size * 0.38, 2, 0, Math.PI * 2);
      ctx.fill();

      // Wooden Staff with Arcane Crystal
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(size * 0.3, size * 0.35);
      ctx.lineTo(size * 0.65, -size * 0.75);
      ctx.stroke();

      // Glowing Orb on Staff Tip
      const orbPulse = Math.sin(timeSec * 8) * 2;
      const orbGrad = ctx.createRadialGradient(size * 0.65, -size * 0.75, 1, size * 0.65, -size * 0.75, 10 + orbPulse);
      orbGrad.addColorStop(0, '#f0abfc');
      orbGrad.addColorStop(0.5, '#c084fc');
      orbGrad.addColorStop(1, 'rgba(147, 51, 234, 0)');
      ctx.fillStyle = orbGrad;
      ctx.beginPath();
      ctx.arc(size * 0.65, -size * 0.75, 10 + orbPulse, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    } else if (enemy.type === 'skeleton_archer') {
      // =====================================
      // SKELETON ARCHER (СКЕЛЕТ-ЛУЧНИК)
      // =====================================
      const size = enemy.size;
      const runTime = timeSec * (isMoving ? 16 : 4);
      const legCycle = Math.sin(runTime) * (isMoving ? 10 : 2);
      const bodyBob = Math.abs(Math.sin(runTime)) * (isMoving ? 3 : 1);

      ctx.save();
      ctx.translate(ex, ey - bodyBob);
      ctx.scale(scaleX * squishScaleX, squishScaleY);

      // Skeleton Legs (Bone White)
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(-size * 0.25 + legCycle, size * 0.05, 5, size * 0.45);
      ctx.fillRect(size * 0.08 - legCycle, size * 0.05, 5, size * 0.45);

      // Ribcage & Spine
      ctx.strokeStyle = '#f8fafc';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, -size * 0.35);
      ctx.lineTo(0, size * 0.1);
      ctx.moveTo(-size * 0.25, -size * 0.25);
      ctx.lineTo(size * 0.25, -size * 0.25);
      ctx.moveTo(-size * 0.22, -size * 0.15);
      ctx.lineTo(size * 0.22, -size * 0.15);
      ctx.moveTo(-size * 0.18, -size * 0.05);
      ctx.lineTo(size * 0.18, -size * 0.05);
      ctx.stroke();

      // Leather Quiver
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-size * 0.25, -size * 0.3);
      ctx.lineTo(size * 0.15, size * 0.05);
      ctx.stroke();

      ctx.fillStyle = '#451a03';
      ctx.fillRect(-size * 0.35, -size * 0.45, 7, 18);
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(-size * 0.35, -size * 0.45);
      ctx.lineTo(-size * 0.42, -size * 0.58);
      ctx.moveTo(-size * 0.31, -size * 0.45);
      ctx.lineTo(-size * 0.38, -size * 0.58);
      ctx.stroke();

      // Skull
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.arc(size * 0.1, -size * 0.4, size * 0.28, 0, Math.PI * 2);
      ctx.fill();

      // Eye Sockets & Glowing Eye
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(size * 0.22, -size * 0.42, 3.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = enemy.state === 'AGGRO' ? '#ef4444' : '#f59e0b';
      ctx.beginPath();
      ctx.arc(size * 0.24, -size * 0.42, 2, 0, Math.PI * 2);
      ctx.fill();

      // Wooden Recurve Bow
      ctx.strokeStyle = '#b45309';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(size * 0.55, -size * 0.15, size * 0.45, -Math.PI * 0.4, Math.PI * 0.4);
      ctx.stroke();

      // Bowstring
      ctx.strokeStyle = '#f1f5f9';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(size * 0.55 + Math.cos(-Math.PI * 0.4) * size * 0.45, -size * 0.15 + Math.sin(-Math.PI * 0.4) * size * 0.45);
      ctx.lineTo(size * 0.2, -size * 0.15);
      ctx.lineTo(size * 0.55 + Math.cos(Math.PI * 0.4) * size * 0.45, -size * 0.15 + Math.sin(Math.PI * 0.4) * size * 0.45);
      ctx.stroke();

      // Bone Arrow when AGGRO
      if (enemy.state === 'AGGRO') {
        ctx.strokeStyle = '#f8fafc';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(size * 0.18, -size * 0.15);
        ctx.lineTo(size * 0.75, -size * 0.15);
        ctx.stroke();

        ctx.fillStyle = '#94a3b8';
        ctx.beginPath();
        ctx.moveTo(size * 0.75, -size * 0.15);
        ctx.lineTo(size * 0.65, -size * 0.22);
        ctx.lineTo(size * 0.65, -size * 0.08);
        ctx.closePath();
        ctx.fill();
      }

      ctx.restore();
    } else if (enemy.type === 'orc') {
      // =====================================
      // ORC (ОРК-ВОИН) - BRUTAL HEAVY WARRIOR
      // =====================================
      const size = enemy.size;
      const runTime = timeSec * (isMoving ? 12 : 3);
      const legCycle = Math.sin(runTime) * (isMoving ? 10 : 2);
      const bodyBob = Math.abs(Math.sin(runTime)) * (isMoving ? 4 : 1);

      ctx.save();
      ctx.translate(ex, ey - bodyBob);
      ctx.scale(scaleX * squishScaleX, squishScaleY);

      // A. Heavy Muscular Legs
      ctx.fillStyle = '#14532d';
      ctx.fillRect(-size * 0.35 + legCycle, size * 0.1, 10, size * 0.5);
      ctx.fillRect(size * 0.1 - legCycle, size * 0.1, 10, size * 0.5);

      // Iron Boots
      ctx.fillStyle = '#334155';
      ctx.fillRect(-size * 0.4 + legCycle, size * 0.45, 12, 6);
      ctx.fillRect(size * 0.05 - legCycle, size * 0.45, 12, 6);

      // B. Massive Torso & Spiked Iron Armor
      const bodyGrad = ctx.createLinearGradient(-size * 0.5, -size * 0.5, size * 0.5, size * 0.3);
      bodyGrad.addColorStop(0, '#15803d');
      bodyGrad.addColorStop(1, '#14532d');
      ctx.fillStyle = bodyGrad;
      ctx.beginPath();
      ctx.ellipse(0, -size * 0.05, size * 0.55, size * 0.45, 0, 0, Math.PI * 2);
      ctx.fill();

      // Iron Chestplate
      ctx.fillStyle = '#475569';
      ctx.beginPath();
      ctx.moveTo(-size * 0.35, -size * 0.3);
      ctx.lineTo(size * 0.35, -size * 0.3);
      ctx.lineTo(size * 0.25, size * 0.15);
      ctx.lineTo(-size * 0.25, size * 0.15);
      ctx.closePath();
      ctx.fill();

      // Spiked Pauldron
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.arc(-size * 0.4, -size * 0.3, size * 0.22, 0, Math.PI * 2);
      ctx.fill();
      // Shoulder Spike
      ctx.fillStyle = '#cbd5e1';
      ctx.beginPath();
      ctx.moveTo(-size * 0.45, -size * 0.45);
      ctx.lineTo(-size * 0.65, -size * 0.65);
      ctx.lineTo(-size * 0.3, -size * 0.5);
      ctx.closePath();
      ctx.fill();

      // C. Heavy Orc Head, Tusks & Helmet
      ctx.fillStyle = '#15803d';
      ctx.beginPath();
      ctx.arc(size * 0.25, -size * 0.35, size * 0.35, 0, Math.PI * 2);
      ctx.fill();

      // Iron Horned Helmet
      ctx.fillStyle = '#334155';
      ctx.beginPath();
      ctx.arc(size * 0.25, -size * 0.45, size * 0.32, Math.PI, Math.PI * 2);
      ctx.fill();

      // Helmet Spike
      ctx.fillStyle = '#94a3b8';
      ctx.beginPath();
      ctx.moveTo(size * 0.2, -size * 0.72);
      ctx.lineTo(size * 0.25, -size * 0.95);
      ctx.lineTo(size * 0.3, -size * 0.72);
      ctx.closePath();
      ctx.fill();

      // Sharp Tusks
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.moveTo(size * 0.4, -size * 0.22);
      ctx.lineTo(size * 0.48, -size * 0.42);
      ctx.lineTo(size * 0.34, -size * 0.28);
      ctx.closePath();
      ctx.fill();

      // D. Fierce Glowing Red Eyes
      ctx.fillStyle = '#dc2626';
      ctx.beginPath();
      ctx.arc(size * 0.38, -size * 0.38, 3.5, 0, Math.PI * 2);
      ctx.fill();

      // E. Massive Battle Axe
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(size * 0.3, size * 0.2);
      ctx.lineTo(size * 0.8, -size * 0.55);
      ctx.stroke();

      ctx.fillStyle = '#94a3b8';
      ctx.beginPath();
      ctx.arc(size * 0.8, -size * 0.55, size * 0.32, -Math.PI * 0.5, Math.PI * 0.5);
      ctx.fill();

      ctx.restore();
    } else {
      // =====================================
      // BOAR & BOSS BOAR (КАБАН / БОСС ВЕПРЬ)
      // =====================================
      const isBoss = enemy.type === 'boss_boar';
      const size = enemy.size;

      const runTime = timeSec * (isMoving ? 16 : 4);
      const legCycle = Math.sin(runTime) * (isMoving ? 12 : 3);
      const bodyBob = Math.abs(Math.sin(runTime)) * (isMoving ? 3 : 1);

      // Boss Fiery Aura & Embers
      if (isBoss) {
        // Swirling Purple/Flame Aura Ring
        const auraPulse = Math.sin(timeSec * 5) * 3;
        ctx.strokeStyle = 'rgba(168, 85, 247, 0.35)';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(ex, ey + 4, size * 1.3 + auraPulse, 0, Math.PI * 2);
        ctx.stroke();

        // Spawn Flame Embers
        if (Math.random() < 0.3) {
          particles.push({
            x: ex + (Math.random() - 0.5) * size * 1.5,
            y: ey + (Math.random() - 0.5) * size,
            vx: (Math.random() - 0.5) * 15,
            vy: -20 - Math.random() * 20,
            life: 0.4,
            maxLife: 0.4,
            size: 2 + Math.random() * 2.5,
            color: Math.random() < 0.5 ? '#a855f7' : '#ef4444',
          });
        }
      }

      // Hooves Dust
      if (isMoving && Math.random() < 0.25) {
        particles.push({
          x: ex - scaleX * size * 0.6 + (Math.random() - 0.5) * 8,
          y: ey + size * 0.5 + (Math.random() - 0.5) * 4,
          vx: -scaleX * 20 + (Math.random() - 0.5) * 10,
          vy: -10 - Math.random() * 10,
          life: 0.3,
          maxLife: 0.3,
          size: 2.5 + Math.random() * 2,
          color: 'rgba(180, 83, 9, 0.55)',
        });
      }

      ctx.save();
      ctx.translate(ex, ey - bodyBob);
      ctx.scale(scaleX * squishScaleX, squishScaleY);

      // A. LEGS & HOOVES (4 legs trotting)
      const hoofColor = isBoss ? '#1e1b4b' : '#271003';
      const legColor = isBoss ? '#3b0764' : '#451a03';

      ctx.fillStyle = legColor;
      // Back Legs
      ctx.fillRect(-size * 0.5 - legCycle * 0.5, size * 0.1, 6, size * 0.55);
      ctx.fillRect(size * 0.2 + legCycle * 0.5, size * 0.1, 6, size * 0.55);

      // Front Legs
      ctx.fillStyle = isBoss ? '#581c87' : '#78350f';
      ctx.fillRect(-size * 0.3 + legCycle * 0.5, size * 0.15, 6, size * 0.5);
      ctx.fillRect(size * 0.4 - legCycle * 0.5, size * 0.15, 6, size * 0.5);

      // Hooves caps
      ctx.fillStyle = hoofColor;
      ctx.fillRect(-size * 0.5 - legCycle * 0.5, size * 0.55, 6, 4);
      ctx.fillRect(size * 0.2 + legCycle * 0.5, size * 0.55, 6, 4);
      ctx.fillRect(-size * 0.3 + legCycle * 0.5, size * 0.55, 6, 4);
      ctx.fillRect(size * 0.4 - legCycle * 0.5, size * 0.55, 6, 4);

      // B. WAGGING BUSHY TAIL
      const tailWag = Math.sin(timeSec * 10) * 0.3;
      ctx.save();
      ctx.translate(-size * 0.7, -size * 0.1);
      ctx.rotate(tailWag);
      ctx.strokeStyle = isBoss ? '#581c87' : '#451a03';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(-8, -6, -12, 2);
      ctx.stroke();
      ctx.restore();

      // C. MAIN BODY TORSO
      const bodyGrad = ctx.createLinearGradient(0, -size, 0, size);
      if (isBoss) {
        bodyGrad.addColorStop(0, '#6821a8');
        bodyGrad.addColorStop(0.5, '#4c1d95');
        bodyGrad.addColorStop(1, '#2e1065');
      } else {
        bodyGrad.addColorStop(0, '#b45309');
        bodyGrad.addColorStop(0.5, '#78350f');
        bodyGrad.addColorStop(1, '#451a03');
      }

      ctx.fillStyle = bodyGrad;
      ctx.beginPath();
      ctx.ellipse(0, 0, size * 0.85, size * 0.6, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = enemy.isHit ? '#ffffff' : isBoss ? '#a855f7' : '#271003';
      ctx.lineWidth = enemy.isHit ? 3 : 2;
      ctx.stroke();

      // D. SPINAL BRISTLES / ARMOR SPIKES
      const spikeCount = isBoss ? 6 : 5;
      ctx.fillStyle = isBoss ? '#f97316' : '#271003';
      for (let s = 0; s < spikeCount; s++) {
        const sx = -size * 0.6 + s * (size * 0.22);
        const sy = -size * 0.42 - Math.sin((s / spikeCount) * Math.PI) * 4;
        const spikeH = isBoss ? 10 + s * 2 : 6 + s;

        ctx.beginPath();
        ctx.moveTo(sx - 3, sy);
        ctx.lineTo(sx, sy - spikeH);
        ctx.lineTo(sx + 3, sy);
        ctx.closePath();
        ctx.fill();
      }

      // E. HEAD & SNOUT
      const headX = size * 0.55;
      const headY = -size * 0.1;

      ctx.fillStyle = isBoss ? '#581c87' : '#78350f';
      ctx.beginPath();
      ctx.ellipse(headX, headY, size * 0.42, size * 0.38, 0, 0, Math.PI * 2);
      ctx.fill();

      // Pinkish Snout Disk
      const snoutX = headX + size * 0.32;
      const snoutY = headY + size * 0.08;
      ctx.fillStyle = isBoss ? '#9333ea' : '#fca5a5';
      ctx.beginPath();
      ctx.ellipse(snoutX, snoutY, 5, 7, 0, 0, Math.PI * 2);
      ctx.fill();

      // Nostrils
      ctx.fillStyle = '#1e1b4b';
      ctx.beginPath();
      ctx.arc(snoutX + 1, snoutY - 2, 1.5, 0, Math.PI * 2);
      ctx.arc(snoutX + 1, snoutY + 2, 1.5, 0, Math.PI * 2);
      ctx.fill();

      // Steam from nostrils when AGGRO
      if ((enemy.state === 'AGGRO' || enemy.state === 'ALERT') && Math.random() < 0.25) {
        particles.push({
          x: ex + scaleX * (snoutX + 6),
          y: ey + snoutY - bodyBob,
          vx: scaleX * (20 + Math.random() * 20),
          vy: -10 + (Math.random() - 0.5) * 10,
          life: 0.3,
          maxLife: 0.3,
          size: 2.5 + Math.random() * 2,
          color: isBoss ? 'rgba(239, 68, 68, 0.7)' : 'rgba(241, 245, 249, 0.65)',
        });
      }

      // F. TUSKS (Giant curved ivory tusks)
      const tuskX = headX + size * 0.18;
      const tuskY = headY + size * 0.15;

      ctx.fillStyle = '#f8fafc';
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 1;

      // Primary Tusk
      ctx.beginPath();
      ctx.moveTo(tuskX, tuskY);
      ctx.quadraticCurveTo(tuskX + size * 0.3, tuskY - size * 0.2, tuskX + size * 0.45, tuskY - size * 0.45);
      ctx.quadraticCurveTo(tuskX + size * 0.25, tuskY - size * 0.2, tuskX + 4, tuskY + 2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      if (isBoss) {
        // Secondary Boss Tusk
        ctx.fillStyle = '#fbbf24';
        ctx.beginPath();
        ctx.moveTo(tuskX - 4, tuskY + 2);
        ctx.quadraticCurveTo(tuskX + size * 0.2, tuskY, tuskX + size * 0.32, tuskY - size * 0.25);
        ctx.quadraticCurveTo(tuskX + size * 0.15, tuskY, tuskX - 2, tuskY + 4);
        ctx.closePath();
        ctx.fill();
      }

      // G. EARS (Twitching)
      const earTwitch = Math.sin(timeSec * 8) * 0.15;
      ctx.save();
      ctx.translate(headX - size * 0.1, headY - size * 0.28);
      ctx.rotate(earTwitch);
      ctx.fillStyle = isBoss ? '#3b0764' : '#451a03';
      ctx.beginPath();
      ctx.ellipse(0, 0, 7, 4, -Math.PI / 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // H. ANGRY EYES
      const eyeX = headX + size * 0.1;
      const eyeY = headY - size * 0.1;

      ctx.fillStyle = isBoss ? '#ef4444' : enemy.state === 'AGGRO' ? '#f43f5e' : '#f59e0b';
      ctx.beginPath();
      ctx.arc(eyeX, eyeY, isBoss ? 4.5 : 3.5, 0, Math.PI * 2);
      ctx.fill();

      // Black Slanted Brow
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(eyeX - 5, eyeY - 4);
      ctx.lineTo(eyeX + 4, eyeY - 1);
      ctx.stroke();

      ctx.restore();
    }

    ctx.restore();

    // 3. OVERHEAD HEALTH BAR & STATUS INDICATOR (World Space)
    const isBossRank = enemy.rank === 'boss' || enemy.type.startsWith('boss_');
    const isEliteRank = enemy.rank === 'elite' || enemy.type.startsWith('elite_');

    const barW = Math.max(38, enemy.size * 2.2);
    const barH = isBossRank ? 8 : isEliteRank ? 6 : 5;
    const barX = ex - barW / 2;
    const barY = ey - enemy.size - (isBossRank ? 24 : isEliteRank ? 20 : 16);

    // Title / Badge Text above Health Bar
    ctx.font = isBossRank ? 'bold 13px sans-serif' : isEliteRank ? 'bold 11px sans-serif' : '10px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';

    if (isBossRank) {
      ctx.fillStyle = '#f59e0b';
      ctx.fillText(`💀 [БОСС] ${enemy.name}`, ex, barY - 2);
    } else if (isEliteRank) {
      ctx.fillStyle = '#38bdf8';
      ctx.fillText(`⭐ [ЭЛИТА] ${enemy.name}`, ex, barY - 2);
    }

    // Dark Background Box
    ctx.fillStyle = 'rgba(3, 7, 18, 0.85)';
    ctx.fillRect(barX - 1, barY - 1, barW + 2, barH + 2);

    // Health Fill Gradient
    const hpPct = Math.max(0, enemy.hp / enemy.maxHp);
    const barGrad = ctx.createLinearGradient(barX, 0, barX + barW, 0);
    if (isBossRank) {
      barGrad.addColorStop(0, '#f59e0b');
      barGrad.addColorStop(0.5, '#c084fc');
      barGrad.addColorStop(1, '#7e22ce');
    } else if (isEliteRank) {
      barGrad.addColorStop(0, '#38bdf8');
      barGrad.addColorStop(1, '#0284c7');
    } else {
      barGrad.addColorStop(0, '#f43f5e');
      barGrad.addColorStop(1, '#be123c');
    }

    ctx.fillStyle = barGrad;
    ctx.fillRect(barX, barY, barW * hpPct, barH);

    ctx.strokeStyle = isBossRank ? '#f59e0b' : isEliteRank ? '#38bdf8' : '#0f172a';
    ctx.lineWidth = isBossRank ? 1.5 : 1;
    ctx.strokeRect(barX, barY, barW, barH);

    // State Indicator floating above head
    if (enemy.state === 'ALERT') {
      const pulse = Math.sin(timeSec * 8) * 2;
      ctx.fillStyle = '#f59e0b';
      ctx.font = 'bold 18px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.fillText('?', ex, barY - 14 + pulse);
    } else if (enemy.state === 'AGGRO') {
      const pulse = Math.sin(timeSec * 10) * 2.5;
      ctx.fillStyle = '#ef4444';
      ctx.font = 'bold 22px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.fillText('!', ex, barY - 14 + pulse);
    }
  };

  const drawDetailedAnimatedPlayer = (
    ctx: CanvasRenderingContext2D,
    player: Player,
    timeSec: number,
    dt: number,
    particles: Particle[]
  ) => {
    const px = player.x;
    const py = player.y;
    const speed = Math.hypot(player.vx, player.vy);
    const isMoving = speed > 8;
    const facingAngle = Math.atan2(player.facingY, player.facingX);

    // Procedural Animation Timers
    const walkTime = timeSec * (isMoving ? 14 : 0);
    const idleBreathe = Math.sin(timeSec * 3) * 1.5;
    const walkBob = isMoving ? Math.abs(Math.sin(walkTime)) * 3.5 : 0;
    const legStride = isMoving ? Math.sin(walkTime) * 7.5 : 0;

    // Footstep Dust Particles when running
    if (isMoving && Math.random() < 0.22) {
      particles.push({
        x: px - player.facingX * 14 + (Math.random() - 0.5) * 8,
        y: py - player.facingY * 14 + (Math.random() - 0.5) * 8,
        vx: -player.facingX * 18 + (Math.random() - 0.5) * 12,
        vy: -player.facingY * 18 + (Math.random() - 0.5) * 12,
        life: 0.35,
        maxLife: 0.35,
        size: 2 + Math.random() * 2.5,
        color: 'rgba(148, 163, 184, 0.6)',
      });
    }

    // Ambient Class Sparkles / Aura Dust
    if (Math.random() < 0.15) {
      const pColor =
        player.characterClass === 'warrior'
          ? '#f59e0b'
          : player.characterClass === 'mage'
          ? '#38bdf8'
          : '#10b981';
      particles.push({
        x: px + (Math.random() - 0.5) * 22,
        y: py + (Math.random() - 0.5) * 22,
        vx: (Math.random() - 0.5) * 8,
        vy: -12 - Math.random() * 12,
        life: 0.4,
        maxLife: 0.4,
        size: 1.5 + Math.random() * 2,
        color: pColor,
      });
    }

    // 1. DYNAMIC SHADOW (World Space)
    ctx.save();
    ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
    ctx.beginPath();
    ctx.ellipse(px, py + 18, 20 + walkBob * 0.5, 10 - walkBob * 0.3, 0, 0, Math.PI * 2);
    ctx.fill();

    // 2. GROUND CLASS AURA (World Space)
    const auraColor =
      player.characterClass === 'warrior'
        ? 'rgba(245, 158, 11, 0.25)'
        : player.characterClass === 'mage'
        ? 'rgba(168, 85, 247, 0.28)'
        : 'rgba(16, 185, 129, 0.25)';

    const auraRadius = 24 + Math.sin(timeSec * 4) * 2.5;
    ctx.strokeStyle = auraColor;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(px, py + 4, auraRadius, 0, Math.PI * 2);
    ctx.stroke();

    if (player.characterClass === 'mage') {
      // Rotating Arcane Runes Ring
      ctx.save();
      ctx.translate(px, py + 4);
      ctx.rotate(timeSec * 0.8);
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
      ctx.beginPath();
      ctx.arc(0, 0, auraRadius + 4, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // 3. ENTER LOCAL COORDINATE SPACE
    // Origin (0,0) at player center, X-axis along facing angle
    ctx.translate(px, py - idleBreathe + walkBob);
    ctx.rotate(facingAngle);

    // A. FEET / BOOTS
    const bootColor =
      player.characterClass === 'warrior'
        ? '#475569'
        : player.characterClass === 'mage'
        ? '#3b82f6'
        : '#78350f';

    ctx.fillStyle = bootColor;
    ctx.beginPath();
    ctx.ellipse(-2 + legStride, -10, 6, 4, 0, 0, Math.PI * 2);
    ctx.ellipse(-2 - legStride, 10, 6, 4, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1;
    ctx.stroke();

    // B. CAPE / CLOAK (Flowing behind -X direction)
    const capeWave = Math.sin(timeSec * 6 + legStride * 0.5) * 4;
    ctx.beginPath();
    ctx.moveTo(-10, -12);
    ctx.quadraticCurveTo(-24, -16 + capeWave, -28 - (isMoving ? 8 : 2), -10 + capeWave);
    ctx.lineTo(-28 - (isMoving ? 8 : 2), 10 + capeWave);
    ctx.quadraticCurveTo(-24, 16 + capeWave, -10, 12);
    ctx.closePath();

    const capeGrad = ctx.createLinearGradient(-10, 0, -32, 0);
    if (player.characterClass === 'warrior') {
      capeGrad.addColorStop(0, '#dc2626');
      capeGrad.addColorStop(1, '#7f1d1d');
    } else if (player.characterClass === 'mage') {
      capeGrad.addColorStop(0, '#6d28d9');
      capeGrad.addColorStop(1, '#2e1065');
    } else {
      capeGrad.addColorStop(0, '#047857');
      capeGrad.addColorStop(1, '#022c22');
    }
    ctx.fillStyle = capeGrad;
    ctx.fill();

    ctx.strokeStyle = player.characterClass === 'warrior' ? '#f59e0b' : '#38bdf8';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // C. TORSO / BODY ARMOR
    if (player.characterClass === 'warrior') {
      // Warrior Steel Armor
      ctx.fillStyle = '#64748b';
      ctx.beginPath();
      if (ctx.roundRect) {
        ctx.roundRect(-12, -12, 22, 24, 6);
      } else {
        ctx.rect(-12, -12, 22, 24);
      }
      ctx.fill();

      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Golden Lion Emblem
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(-6, -8, 12, 16);

      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(-2, -6, 4, 12);
      ctx.fillRect(-5, -3, 10, 4);

      // Pauldrons (Shoulder Guards)
      ctx.fillStyle = '#475569';
      ctx.beginPath();
      ctx.arc(-2, -14, 7, 0, Math.PI * 2);
      ctx.arc(-2, 14, 7, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    } else if (player.characterClass === 'mage') {
      // Mage Robes
      ctx.fillStyle = '#1e3a8a';
      ctx.beginPath();
      if (ctx.roundRect) {
        ctx.roundRect(-12, -12, 22, 24, 6);
      } else {
        ctx.rect(-12, -12, 22, 24);
      }
      ctx.fill();

      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-10, -12);
      ctx.lineTo(8, 0);
      ctx.lineTo(-10, 12);
      ctx.stroke();

      // Mana Gem
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.arc(2, 0, 4, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Rogue Leather
      ctx.fillStyle = '#451a03';
      ctx.beginPath();
      if (ctx.roundRect) {
        ctx.roundRect(-12, -11, 22, 22, 5);
      } else {
        ctx.rect(-12, -11, 22, 22);
      }
      ctx.fill();

      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-10, -10);
      ctx.lineTo(8, 10);
      ctx.moveTo(-10, 10);
      ctx.lineTo(8, -10);
      ctx.stroke();

      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(-1, -2, 4, 4);
    }

    // D. HEAD & HELMET / HAT
    const headRadius = 11;
    ctx.fillStyle = '#fed7aa';
    ctx.beginPath();
    ctx.arc(0, 0, headRadius, 0, Math.PI * 2);
    ctx.fill();

    if (player.characterClass === 'warrior') {
      // Knight Helmet
      ctx.fillStyle = '#334155';
      ctx.beginPath();
      ctx.arc(0, 0, headRadius + 1, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Glowing Visor
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(3, -5, 4, 10);

      // Red Feather Plume
      const plumeWave = Math.sin(timeSec * 8) * 3;
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.moveTo(-4, 0);
      ctx.quadraticCurveTo(-12, -8 + plumeWave, -20, -4 + plumeWave);
      ctx.quadraticCurveTo(-12, 4 + plumeWave, -4, 0);
      ctx.fill();
    } else if (player.characterClass === 'mage') {
      // Wizard Hat
      ctx.fillStyle = '#312e81';
      ctx.beginPath();
      ctx.ellipse(0, 0, 16, 14, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.fillStyle = '#4338ca';
      ctx.beginPath();
      ctx.moveTo(-2, -8);
      ctx.lineTo(-20, -2);
      ctx.lineTo(-2, 8);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#f59e0b';
      ctx.beginPath();
      ctx.arc(-20, -2, 3, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#c084fc';
      ctx.beginPath();
      ctx.arc(5, -4, 2, 0, Math.PI * 2);
      ctx.arc(5, 4, 2, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Rogue Assassin Hood
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(0, 0, headRadius + 1.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.arc(2, 0, headRadius, -Math.PI / 2, Math.PI / 2);
      ctx.fill();

      ctx.fillStyle = '#10b981';
      ctx.beginPath();
      ctx.arc(4, -3.5, 2, 0, Math.PI * 2);
      ctx.arc(4, 3.5, 2, 0, Math.PI * 2);
      ctx.fill();
    }

    // E. WEAPONS & SWING ANIMATIONS
    let mainWeaponAngle = 0;
    let offHandAngle = 0;

    if (player.isAttacking) {
      player.attackProgress += dt * 5;
      if (player.attackProgress >= 1) {
        player.isAttacking = false;
        player.attackProgress = 0;
      } else {
        mainWeaponAngle = -1.2 + player.attackProgress * 2.4;
        offHandAngle = 0.4 - player.attackProgress * 0.8;
      }
    } else {
      mainWeaponAngle = Math.sin(timeSec * 3) * 0.15;
      offHandAngle = Math.cos(timeSec * 3) * 0.1;
    }

    if (player.characterClass === 'warrior') {
      // Shield
      ctx.save();
      ctx.translate(4, -14);
      ctx.rotate(offHandAngle);

      ctx.fillStyle = '#334155';
      ctx.beginPath();
      if (ctx.roundRect) {
        ctx.roundRect(-4, -10, 18, 10, 3);
      } else {
        ctx.rect(-4, -10, 18, 10);
      }
      ctx.fill();

      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = '#f59e0b';
      ctx.beginPath();
      ctx.arc(5, -5, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Greatsword
      ctx.save();
      ctx.translate(6, 12);
      ctx.rotate(mainWeaponAngle);

      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(-4, -1, 6, 2);
      ctx.fillRect(2, -6, 3, 12);

      const bladeGrad = ctx.createLinearGradient(5, 0, 32, 0);
      bladeGrad.addColorStop(0, '#94a3b8');
      bladeGrad.addColorStop(0.5, '#f8fafc');
      bladeGrad.addColorStop(1, '#cbd5e1');

      ctx.fillStyle = bladeGrad;
      ctx.beginPath();
      ctx.moveTo(5, -3);
      ctx.lineTo(34, -1);
      ctx.lineTo(38, 0);
      ctx.lineTo(34, 1);
      ctx.lineTo(5, 3);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 1;
      ctx.stroke();

      if (player.isAttacking) {
        ctx.strokeStyle = 'rgba(245, 158, 11, 0.8)';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.arc(0, 0, 42, -1.2, mainWeaponAngle);
        ctx.stroke();

        ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
        ctx.lineWidth = 2;
        ctx.stroke();

        if (Math.random() < 0.6) {
          const sparkAngle = facingAngle + mainWeaponAngle;
          particles.push({
            x: px + Math.cos(sparkAngle) * 36,
            y: py + Math.sin(sparkAngle) * 36,
            vx: Math.cos(sparkAngle) * 60 + (Math.random() - 0.5) * 20,
            vy: Math.sin(sparkAngle) * 60 + (Math.random() - 0.5) * 20,
            life: 0.25,
            maxLife: 0.25,
            size: 2 + Math.random() * 2,
            color: '#fbbf24',
          });
        }
      }
      ctx.restore();
    } else if (player.characterClass === 'mage') {
      // Orb
      const orbFloat = Math.sin(timeSec * 4) * 4;
      ctx.fillStyle = '#a855f7';
      ctx.beginPath();
      ctx.arc(-2, -16 + orbFloat, 5, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = '#e0e7ff';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      const orbGrad = ctx.createRadialGradient(-2, -16 + orbFloat, 1, -2, -16 + orbFloat, 10);
      orbGrad.addColorStop(0, 'rgba(168, 85, 247, 0.8)');
      orbGrad.addColorStop(1, 'transparent');
      ctx.fillStyle = orbGrad;
      ctx.beginPath();
      ctx.arc(-2, -16 + orbFloat, 10, 0, Math.PI * 2);
      ctx.fill();

      // Staff
      ctx.save();
      ctx.translate(6, 12);
      ctx.rotate(mainWeaponAngle * 0.7);

      ctx.fillStyle = '#451a03';
      ctx.fillRect(-2, -2, 28, 4);

      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(26, -5, 5, 10);

      const gemGlow = Math.sin(timeSec * 6) * 1.5;
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.moveTo(31, 0);
      ctx.lineTo(36, -5);
      ctx.lineTo(42 + gemGlow, 0);
      ctx.lineTo(36, 5);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1;
      ctx.stroke();

      if (Math.random() < 0.4) {
        const crystalAngle = facingAngle + mainWeaponAngle * 0.7;
        particles.push({
          x: px + Math.cos(crystalAngle) * 38,
          y: py + Math.sin(crystalAngle) * 38,
          vx: (Math.random() - 0.5) * 15,
          vy: -15 - Math.random() * 10,
          life: 0.35,
          maxLife: 0.35,
          size: 2 + Math.random() * 2,
          color: '#38bdf8',
        });
      }

      if (player.isAttacking) {
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.8)';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(38, 0, 16 * player.attackProgress, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    } else {
      // Daggers
      ctx.save();
      ctx.translate(6, -12);
      ctx.rotate(-offHandAngle * 1.5);

      ctx.fillStyle = '#78350f';
      ctx.fillRect(-2, -1, 5, 2);
      ctx.fillStyle = '#10b981';
      ctx.beginPath();
      ctx.moveTo(3, -2);
      ctx.lineTo(18, 0);
      ctx.lineTo(3, 2);
      ctx.fill();
      ctx.restore();

      ctx.save();
      ctx.translate(6, 12);
      ctx.rotate(mainWeaponAngle * 1.5);

      ctx.fillStyle = '#78350f';
      ctx.fillRect(-2, -1, 5, 2);
      ctx.fillStyle = '#10b981';
      ctx.beginPath();
      ctx.moveTo(3, -2);
      ctx.lineTo(20, 0);
      ctx.lineTo(3, 2);
      ctx.fill();

      if (player.isAttacking) {
        ctx.strokeStyle = 'rgba(34, 197, 94, 0.85)';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(0, 0, 36, -1.2, mainWeaponAngle * 1.5);
        ctx.stroke();

        if (Math.random() < 0.6) {
          const sparkAngle = facingAngle + mainWeaponAngle;
          particles.push({
            x: px + Math.cos(sparkAngle) * 30,
            y: py + Math.sin(sparkAngle) * 30,
            vx: Math.cos(sparkAngle) * 50,
            vy: Math.sin(sparkAngle) * 50,
            life: 0.25,
            maxLife: 0.25,
            size: 2,
            color: '#4ade80',
          });
        }
      }
      ctx.restore();
    }

    ctx.restore();

    // Render Overhead Health Bar for Player when damaged
    const currentStats = stateRef.current.stats;
    if (player.hp < currentStats.maxHp) {
      const barW = 38;
      const barH = 5;
      const barX = px - barW / 2;
      const barY = py - 40;
      const hpPct = Math.max(0, Math.min(1, player.hp / currentStats.maxHp));

      ctx.fillStyle = '#0f172a';
      ctx.fillRect(barX - 1, barY - 1, barW + 2, barH + 2);

      ctx.fillStyle = hpPct > 0.5 ? '#22c55e' : hpPct > 0.25 ? '#eab308' : '#ef4444';
      ctx.fillRect(barX, barY, barW * hpPct, barH);

      ctx.strokeStyle = '#020617';
      ctx.lineWidth = 1;
      ctx.strokeRect(barX, barY, barW, barH);
    }
  };

  const renderMinimapCanvas = (
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    mode: 'radar' | 'world',
    isExpanded: boolean
  ) => {
    const { player, enemies, boulders, droppedItems, exploredGrid } = stateRef.current;
    const now = performance.now() / 1000;
    const MAP_SIZE = 4160;
    const GRID_SIZE = 104;
    const CELL_SIZE = 40;

    ctx.save();
    // Clear Background
    ctx.fillStyle = '#030712';
    ctx.fillRect(0, 0, width, height);

    let scale = 1;
    let offsetX = 0;
    let offsetY = 0;

    if (mode === 'radar' && !isExpanded) {
      const radarRange = 640;
      scale = width / radarRange;
      offsetX = width / 2 - player.x * scale;
      offsetY = height / 2 - player.y * scale;
    } else {
      scale = width / MAP_SIZE;
      offsetX = 0;
      offsetY = 0;
    }

    // 1. Draw Explored Grid Tiles
    const cellW = CELL_SIZE * scale;
    const cellH = CELL_SIZE * scale;

    for (let gy = 0; gy < GRID_SIZE; gy++) {
      for (let gx = 0; gx < GRID_SIZE; gx++) {
        const idx = gy * GRID_SIZE + gx;
        if (exploredGrid[idx] === 1) {
          const x = gx * CELL_SIZE * scale + offsetX;
          const y = gy * CELL_SIZE * scale + offsetY;

          if (x + cellW < 0 || x > width || y + cellH < 0 || y > height) continue;

          ctx.fillStyle = (gx + gy) % 2 === 0 ? '#111827' : '#0f172a';
          ctx.fillRect(x, y, cellW + 0.5, cellH + 0.5);
        }
      }
    }

    // 2. Draw World Boundary Box
    ctx.strokeStyle = 'rgba(244, 63, 94, 0.6)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(offsetX, offsetY, MAP_SIZE * scale, MAP_SIZE * scale);

    // 3. Draw Explored Boulders
    boulders.forEach((b) => {
      const gx = Math.floor(b.x / CELL_SIZE);
      const gy = Math.floor(b.y / CELL_SIZE);
      if (gx >= 0 && gx < GRID_SIZE && gy >= 0 && gy < GRID_SIZE) {
        if (exploredGrid[gy * GRID_SIZE + gx] === 1) {
          const bx = b.x * scale + offsetX;
          const by = b.y * scale + offsetY;
          if (bx >= -10 && bx <= width + 10 && by >= -10 && by <= height + 10) {
            ctx.fillStyle = '#475569';
            ctx.beginPath();
            ctx.arc(bx, by, Math.max(1.5, b.radius * scale * 0.7), 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }
    });

    // 4. Draw Dropped Loot
    droppedItems.forEach((dItem) => {
      const gx = Math.floor(dItem.x / CELL_SIZE);
      const gy = Math.floor(dItem.y / CELL_SIZE);
      if (gx >= 0 && gx < GRID_SIZE && gy >= 0 && gy < GRID_SIZE) {
        if (exploredGrid[gy * GRID_SIZE + gx] === 1) {
          const ix = dItem.x * scale + offsetX;
          const iy = dItem.y * scale + offsetY;
          if (ix >= 0 && ix <= width && iy >= 0 && iy <= height) {
            ctx.fillStyle = '#f59e0b';
            ctx.beginPath();
            ctx.arc(ix, iy, 2.5, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }
    });

    // 5. Draw Enemies (Highlighting active AGGRO / ALERT & Boss)
    enemies.forEach((enemy) => {
      const distToPlayer = Math.hypot(enemy.x - player.x, enemy.y - player.y);
      const gx = Math.floor(enemy.x / CELL_SIZE);
      const gy = Math.floor(enemy.y / CELL_SIZE);
      const isExplored =
        gx >= 0 && gx < GRID_SIZE && gy >= 0 && gy < GRID_SIZE && exploredGrid[gy * GRID_SIZE + gx] === 1;

      // Show enemy if within vision distance OR if AGGRO/ALERT OR if cell is explored
      if (distToPlayer < 400 || enemy.state === 'AGGRO' || enemy.state === 'ALERT' || isExplored) {
        const ex = enemy.x * scale + offsetX;
        const ey = enemy.y * scale + offsetY;

        if (ex >= -10 && ex <= width + 10 && ey >= -10 && ey <= height + 10) {
          if (enemy.type === 'boss_boar') {
            // Boss Boar Marker
            const pulse = Math.sin(now * 6) * 2;
            ctx.fillStyle = '#a855f7';
            ctx.beginPath();
            ctx.arc(ex, ey, 5.5 + pulse, 0, Math.PI * 2);
            ctx.fill();

            ctx.strokeStyle = '#f59e0b';
            ctx.lineWidth = 1.5;
            ctx.stroke();
          } else if (enemy.state === 'AGGRO') {
            // Active AGGRO Enemy: Red Pulsing Danger Ring
            const pulse = Math.sin(now * 8) * 2;
            ctx.fillStyle = 'rgba(239, 68, 68, 0.35)';
            ctx.beginPath();
            ctx.arc(ex, ey, 7.5 + pulse, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = '#f43f5e';
            ctx.beginPath();
            ctx.arc(ex, ey, 3.5, 0, Math.PI * 2);
            ctx.fill();
          } else if (enemy.state === 'ALERT') {
            // ALERT Enemy: Amber Marker
            ctx.fillStyle = '#f59e0b';
            ctx.beginPath();
            ctx.arc(ex, ey, 3, 0, Math.PI * 2);
            ctx.fill();
          } else {
            // Idle / Patrol Enemy
            ctx.fillStyle = enemy.type === 'slime' ? '#22c55e' : enemy.type === 'polar_bear' ? '#38bdf8' : enemy.type === 'goblin' ? '#4ade80' : enemy.type === 'orc' ? '#166534' : enemy.type === 'skeleton_mage' ? '#c084fc' : enemy.type === 'skeleton_archer' ? '#94a3b8' : '#ea580c';
            ctx.beginPath();
            ctx.arc(ex, ey, 2.5, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }
    });

    // 6. Draw Player Marker & Heading Vector
    const px = player.x * scale + offsetX;
    const py = player.y * scale + offsetY;

    // Radar Pulse
    const pPulse = (Math.sin(now * 4) + 1) * 2.5;
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(px, py, 10 + pPulse, 0, Math.PI * 2);
    ctx.stroke();

    // Cyan Player Dot
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.arc(px, py, 4, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Heading Arrow
    const arrowLen = 11;
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(px + player.facingX * arrowLen, py + player.facingY * arrowLen);
    ctx.stroke();

    ctx.restore();
  };

  return (
    <div className="relative h-full w-full overflow-hidden bg-slate-950">
      <canvas ref={canvasRef} className="h-full w-full cursor-crosshair block" />
    </div>
  );
};
