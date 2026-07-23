import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Player, EquipmentSlots, Item, DroppedItem, CharacterClass } from './types';
import {
  calculateStats,
  getBaseStatsForClass,
  getInitialEquipment,
  getInitialInventory,
} from './utils/characterUtils';
import { SKILLS_DATABASE, getSkillById } from './data/skills';
import { CanvasGame } from './components/CanvasGame';
import { HUD } from './components/HUD';
import { InventoryModal } from './components/InventoryModal';
import { CharacterSelectModal } from './components/CharacterSelectModal';
import { GameControlsHelp } from './components/GameControlsHelp';
import { SkillTreeModal } from './components/SkillTreeModal';
import { ShopModal, LootboxConfig } from './components/ShopModal';
import { WheelOfFortuneModal } from './components/WheelOfFortuneModal';

export default function App() {
  const [characterClass, setCharacterClass] = useState<CharacterClass>('warrior');

  // Mini-map State & Refs
  const [minimapMode, setMinimapMode] = useState<'radar' | 'world'>('radar');
  const [isMapExpanded, setIsMapExpanded] = useState(false);
  const [exploredPct, setExploredPct] = useState(0);

  const minimapCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const expandedMapCanvasRef = useRef<HTMLCanvasElement | null>(null);

  // Shop & Fortune Wheel State
  const [isShopOpen, setIsShopOpen] = useState(false);
  const [isWheelOpen, setIsWheelOpen] = useState(false);
  const [activeLootbox, setActiveLootbox] = useState<LootboxConfig | null>(null);

  // Player state
  const [player, setPlayer] = useState<Player>(() => {
    const base = getBaseStatsForClass('warrior');
    return {
      x: 2080,
      y: 2080,
      vx: 0,
      vy: 0,
      baseHp: base.baseHp,
      hp: base.baseHp,
      maxHp: base.baseHp,
      baseMp: base.baseMp,
      mp: base.baseMp,
      maxMp: base.baseMp,
      baseDamage: base.baseDamage,
      baseDefense: base.baseDefense,
      baseSpeed: base.baseSpeed,
      baseCritChance: base.baseCritChance,
      characterClass: 'warrior',
      level: 1,
      xp: 0,
      maxXp: 100,
      facingX: 1,
      facingY: 0,
      isAttacking: false,
      attackProgress: 0,
      lastAttackTime: 0,
      abilityCooldown: 0.5,
      lastAbilityTime: 0,
      gold: 50,
      skillPoints: 1,
      unlockedSkills: ['warrior_mortal_strike'],
      skillLevels: { warrior_mortal_strike: 1 },
      hotbar: ['warrior_mortal_strike', null, null, null],
      skillCooldowns: {},
    };
  });

  // Equipment & Inventory State
  const [equipment, setEquipment] = useState<EquipmentSlots>(() =>
    getInitialEquipment('warrior')
  );
  const [inventory, setInventory] = useState<(Item | null)[]>(() =>
    getInitialInventory()
  );

  // UI Modals
  const [isInventoryOpen, setIsInventoryOpen] = useState(false);
  const [isSkillTreeOpen, setIsSkillTreeOpen] = useState(false);
  const [isClassSelectOpen, setIsClassSelectOpen] = useState(true);
  const [hasSelectedInitialClass, setHasSelectedInitialClass] = useState(false);
  const [isControlsHelpOpen, setIsControlsHelpOpen] = useState(false);

  // Ref to trigger skill cast from HUD clicks
  const castHotbarSkillRef = useRef<((slotIndex: number) => void) | null>(null);

  // Nearby dropped item
  const [nearbyItem, setNearbyItem] = useState<DroppedItem | null>(null);

  // Calculated Stats
  const stats = useMemo(
    () => calculateStats(player, equipment),
    [player, equipment]
  );

  // Keep player max HP & MP updated with calculated stats
  useEffect(() => {
    setPlayer((prev) => ({
      ...prev,
      maxHp: stats.maxHp,
      maxMp: stats.maxMp,
    }));
  }, [stats.maxHp, stats.maxMp]);

  // Handle Class Switch
  const handleSelectClass = (c: CharacterClass) => {
    setCharacterClass(c);
    const base = getBaseStatsForClass(c);
    const newEq = getInitialEquipment(c);

    const initialSkill =
      c === 'warrior'
        ? 'warrior_mortal_strike'
        : c === 'mage'
        ? 'mage_ignite'
        : 'rogue_cold_blood';

    setEquipment(newEq);
    setPlayer((prev) => ({
      ...prev,
      characterClass: c,
      baseHp: base.baseHp,
      hp: base.baseHp,
      baseMp: base.baseMp,
      mp: base.baseMp,
      baseDamage: base.baseDamage,
      baseDefense: base.baseDefense,
      baseSpeed: base.baseSpeed,
      baseCritChance: base.baseCritChance,
      unlockedSkills: [initialSkill],
      skillLevels: { [initialSkill]: 1 },
      hotbar: [initialSkill, null, null, null],
    }));
  };

  const handleConfirmClassSelect = () => {
    setHasSelectedInitialClass(true);
    setIsClassSelectOpen(false);
  };

  // Skill Tree Handlers
  const handleUnlockSkill = (skillId: string) => {
    setPlayer((prev) => {
      if (prev.skillPoints <= 0) return prev;
      const currentLevels = prev.skillLevels || {};
      const currentRank = currentLevels[skillId] || (prev.unlockedSkills.includes(skillId) ? 1 : 0);
      if (currentRank >= 5) return prev;

      const skill = getSkillById(skillId);
      if (!skill) return prev;

      const newRank = currentRank + 1;
      const nextLevels = { ...currentLevels, [skillId]: newRank };
      const nextUnlocked = prev.unlockedSkills.includes(skillId)
        ? prev.unlockedSkills
        : [...prev.unlockedSkills, skillId];
      let nextHotbar = [...prev.hotbar];

      // Auto-assign active skill to empty slot if available on first unlock
      if (skill.type === 'active' && currentRank === 0) {
        const emptyIdx = nextHotbar.findIndex((s) => s === null);
        if (emptyIdx !== -1) {
          nextHotbar[emptyIdx] = skillId;
        }
      }

      return {
        ...prev,
        skillPoints: prev.skillPoints - 1,
        skillLevels: nextLevels,
        unlockedSkills: nextUnlocked,
        hotbar: nextHotbar,
      };
    });
  };

  const handleAssignToHotbar = (skillId: string, slotIndex: number) => {
    setPlayer((prev) => {
      const nextHotbar = [...prev.hotbar];
      // Clear if already assigned elsewhere
      const existingIdx = nextHotbar.indexOf(skillId);
      if (existingIdx !== -1) {
        nextHotbar[existingIdx] = null;
      }
      nextHotbar[slotIndex] = skillId;
      return {
        ...prev,
        hotbar: nextHotbar,
      };
    });
  };

  // Equip item from inventory
  const handleEquipItem = (item: Item, inventoryIndex: number) => {
    if (item.type === 'consumable') return;

    const targetSlot = item.type as keyof EquipmentSlots;
    const currentEquipped = equipment[targetSlot];

    const nextEquipment = { ...equipment, [targetSlot]: item };
    const nextInventory = [...inventory];

    nextInventory[inventoryIndex] = currentEquipped;

    setEquipment(nextEquipment);
    setInventory(nextInventory);
  };

  // Unequip item from slot back to inventory
  const handleUnequipItem = (slot: keyof EquipmentSlots) => {
    const itemToUnequip = equipment[slot];
    if (!itemToUnequip) return;

    const emptySlotIdx = inventory.findIndex((i) => i === null);
    if (emptySlotIdx === -1) {
      alert('Инвентарь полон! Освободите место, чтобы снять предмет.');
      return;
    }

    const nextEquipment = { ...equipment, [slot]: null };
    const nextInventory = [...inventory];
    nextInventory[emptySlotIdx] = itemToUnequip;

    setEquipment(nextEquipment);
    setInventory(nextInventory);
  };

  // Consumable item usage (Potions/Meat/Goo)
  const handleUseConsumable = (item: Item, inventoryIndex: number) => {
    if (item.type !== 'consumable') return;

    setPlayer((prev) => {
      let newHp = prev.hp;
      let newMp = prev.mp;

      if (item.stats.healHp) {
        newHp = Math.min(stats.maxHp, prev.hp + item.stats.healHp);
      }
      if (item.stats.healMp) {
        newMp = Math.min(stats.maxMp, prev.mp + item.stats.healMp);
      }

      return {
        ...prev,
        hp: newHp,
        mp: newMp,
      };
    });

    const nextInventory = [...inventory];
    nextInventory[inventoryIndex] = null;
    setInventory(nextInventory);
  };

  // Global Keyboard Shortcuts (B = Shop, I = Inventory, K = Skills, H = Help)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;

      const key = e.key.toLowerCase();
      if (key === 'b' || key === 'и') {
        setIsShopOpen((prev) => !prev);
      } else if (key === 'i' || key === 'ш') {
        setIsInventoryOpen((prev) => !prev);
      } else if (key === 'k' || key === 'л') {
        setIsSkillTreeOpen((prev) => !prev);
      } else if (key === 'h' || key === 'р') {
        setIsControlsHelpOpen((prev) => !prev);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Purchase Lootbox & Open Fortune Wheel
  const handlePurchaseAndSpin = (box: LootboxConfig) => {
    if (player.gold < box.price) return;

    // Deduct Gold from player
    setPlayer((prev) => ({
      ...prev,
      gold: prev.gold - box.price,
    }));

    // Close shop, open Wheel of Fortune
    setIsShopOpen(false);
    setActiveLootbox(box);
    setIsWheelOpen(true);
  };

  // Grant reward from Wheel of Fortune
  const handleRewardWon = (reward: {
    type: 'item' | 'xp' | 'nothing';
    item?: Item;
    xpAmount?: number;
  }) => {
    if (reward.type === 'item' && reward.item) {
      setInventory((prev) => {
        const emptyIdx = prev.findIndex((slot) => slot === null);
        if (emptyIdx !== -1) {
          const next = [...prev];
          next[emptyIdx] = reward.item!;
          return next;
        }
        return prev;
      });
    } else if (reward.type === 'xp' && reward.xpAmount) {
      setPlayer((prev) => {
        let newXp = prev.xp + reward.xpAmount!;
        let newLevel = prev.level;
        let newMaxXp = prev.maxXp;
        let newSkillPoints = prev.skillPoints;

        while (newXp >= newMaxXp) {
          newXp -= newMaxXp;
          newLevel += 1;
          newSkillPoints += 1;
          newMaxXp = Math.round(newMaxXp * 1.5);
        }

        return {
          ...prev,
          xp: newXp,
          level: newLevel,
          maxXp: newMaxXp,
          skillPoints: newSkillPoints,
          hp: stats.maxHp,
          mp: stats.maxMp,
        };
      });
    }
  };

  // Drop item from inventory
  const handleDropItem = (inventoryIndex: number) => {
    const nextInventory = [...inventory];
    nextInventory[inventoryIndex] = null;
    setInventory(nextInventory);
  };

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-slate-950 font-sans select-none">
      {/* HTML5 Canvas RPG Engine */}
      <CanvasGame
        player={player}
        setPlayer={setPlayer}
        equipment={equipment}
        inventory={inventory}
        setInventory={setInventory}
        stats={stats}
        onOpenInventory={() => setIsInventoryOpen(true)}
        onOpenSkillTree={() => setIsSkillTreeOpen(true)}
        setNearbyItem={setNearbyItem}
        minimapCanvasRef={minimapCanvasRef}
        expandedMapCanvasRef={expandedMapCanvasRef}
        minimapMode={minimapMode}
        isMapExpanded={isMapExpanded}
        setIsMapExpanded={setIsMapExpanded}
        onExploredPctChange={setExploredPct}
        isInventoryOpen={isInventoryOpen}
        isSkillTreeOpen={isSkillTreeOpen}
        isClassSelectOpen={isClassSelectOpen}
        isControlsHelpOpen={isControlsHelpOpen}
        castHotbarSkillRef={castHotbarSkillRef}
      />

      {/* HUD Layer */}
      <HUD
        player={player}
        stats={stats}
        nearbyItem={nearbyItem}
        onOpenInventory={() => setIsInventoryOpen(true)}
        onOpenSkillTree={() => setIsSkillTreeOpen(true)}
        onOpenShop={() => setIsShopOpen(true)}
        onOpenControlsHelp={() => setIsControlsHelpOpen(true)}
        onCastHotbarSkill={(slotIndex) => {
          if (castHotbarSkillRef.current) {
            castHotbarSkillRef.current(slotIndex);
          }
        }}
        minimapCanvasRef={minimapCanvasRef}
        expandedMapCanvasRef={expandedMapCanvasRef}
        minimapMode={minimapMode}
        setMinimapMode={setMinimapMode}
        isMapExpanded={isMapExpanded}
        setIsMapExpanded={setIsMapExpanded}
        exploredPct={exploredPct}
      />

      {/* Shop Modal */}
      <ShopModal
        isOpen={isShopOpen}
        onClose={() => setIsShopOpen(false)}
        player={player}
        inventory={inventory}
        onPurchaseAndSpin={handlePurchaseAndSpin}
      />

      {/* Fortune Wheel Modal */}
      <WheelOfFortuneModal
        isOpen={isWheelOpen}
        box={activeLootbox}
        onClose={() => setIsWheelOpen(false)}
        onRewardWon={handleRewardWon}
      />

      {/* Inventory Modal */}
      <InventoryModal
        isOpen={isInventoryOpen}
        onClose={() => setIsInventoryOpen(false)}
        inventory={inventory}
        equipment={equipment}
        stats={stats}
        player={player}
        onEquipItem={handleEquipItem}
        onUnequipItem={handleUnequipItem}
        onUseConsumable={handleUseConsumable}
        onDropItem={handleDropItem}
      />

      {/* Skill Tree Modal */}
      <SkillTreeModal
        isOpen={isSkillTreeOpen}
        onClose={() => setIsSkillTreeOpen(false)}
        player={player}
        onUnlockSkill={handleUnlockSkill}
        onAssignToHotbar={handleAssignToHotbar}
      />

      {/* Class Selection Modal */}
      <CharacterSelectModal
        isOpen={isClassSelectOpen}
        currentClass={characterClass}
        onSelectClass={handleSelectClass}
        onClose={handleConfirmClassSelect}
        isInitialSelection={!hasSelectedInitialClass}
      />

      {/* Controls & AI Rules Modal */}
      <GameControlsHelp
        isOpen={isControlsHelpOpen}
        onClose={() => setIsControlsHelpOpen(false)}
      />
    </div>
  );
}
