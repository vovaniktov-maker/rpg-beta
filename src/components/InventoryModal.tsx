import React, { useState } from 'react';
import { Item, EquipmentSlots, CalculatedStats, Player } from '../types';
import { RARITY_BG, RARITY_COLOR, RARITY_LABEL } from '../data/items';
import { X, Shield, Sword, Heart, Sparkles, Footprints, Zap, Package, MousePointerClick } from 'lucide-react';

interface InventoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  inventory: (Item | null)[];
  equipment: EquipmentSlots;
  stats: CalculatedStats;
  player: Player;
  onEquipItem: (item: Item, inventoryIndex: number) => void;
  onUnequipItem: (slot: keyof EquipmentSlots) => void;
  onUseConsumable: (item: Item, inventoryIndex: number) => void;
  onDropItem: (inventoryIndex: number) => void;
}

interface HoveredTooltipData {
  item: Item;
  slotType: 'inventory' | 'equipment';
  x: number;
  y: number;
}

export const InventoryModal: React.FC<InventoryModalProps> = ({
  isOpen,
  onClose,
  inventory,
  equipment,
  stats,
  player,
  onEquipItem,
  onUnequipItem,
  onUseConsumable,
  onDropItem,
}) => {
  const [hoveredTooltip, setHoveredTooltip] = useState<HoveredTooltipData | null>(null);

  if (!isOpen) return null;

  const handleMouseEnter = (
    e: React.MouseEvent,
    item: Item | null,
    slotType: 'inventory' | 'equipment'
  ) => {
    if (!item) {
      setHoveredTooltip(null);
      return;
    }
    setHoveredTooltip({
      item,
      slotType,
      x: e.clientX,
      y: e.clientY,
    });
  };

  const handleMouseMove = (e: React.MouseEvent, item: Item | null) => {
    if (hoveredTooltip && item) {
      setHoveredTooltip({
        ...hoveredTooltip,
        x: e.clientX,
        y: e.clientY,
      });
    }
  };

  const handleMouseLeave = () => {
    setHoveredTooltip(null);
  };

  const handleInventorySlotClick = (item: Item | null, idx: number) => {
    if (!item) return;
    if (item.type === 'consumable') {
      onUseConsumable(item, idx);
    } else {
      onEquipItem(item, idx);
    }
  };

  const handleInventorySlotContextMenu = (e: React.MouseEvent, item: Item | null, idx: number) => {
    e.preventDefault();
    if (!item) return;
    onDropItem(idx);
    setHoveredTooltip(null);
  };

  const handleEquipmentSlotClick = (slotKey: keyof EquipmentSlots, equipped: Item | null) => {
    if (!equipped) return;
    onUnequipItem(slotKey);
    setHoveredTooltip(null);
  };

  const equipmentSlotLabels: Record<keyof EquipmentSlots, { label: string; icon: string }> = {
    weapon: { label: 'Оружие', icon: '🗡️' },
    armor: { label: 'Броня', icon: '🛡️' },
    helmet: { label: 'Шлем', icon: '🪖' },
    boots: { label: 'Сапоги', icon: '👢' },
    ring: { label: 'Кольцо', icon: '💍' },
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-xl font-sans">
      <div className="relative flex w-full max-w-4xl flex-col rounded-3xl border border-white/20 bg-slate-900/90 shadow-[0_8px_32px_0_rgba(0,0,0,0.6)] backdrop-blur-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 bg-white/5 px-5 py-3">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-400/20 text-xl border border-amber-300/30">
              🎒
            </div>
            <div>
              <h2 className="text-base md:text-lg font-bold text-slate-100">Инвентарь и Экипировка</h2>
              <p className="text-[11px] text-slate-300">Наведите на предмет для просмотра статов. [I] / [Esc] для закрытия</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-xl border border-white/10 bg-white/10 p-1.5 text-slate-300 hover:bg-white/20 hover:text-white transition"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Content Body */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 p-4 md:p-5 overflow-hidden">
          {/* Left Column: Equipment & Stats (6 cols) */}
          <div className="md:col-span-6 flex flex-col gap-3">
            {/* Equipment Grid */}
            <div className="rounded-2xl border border-white/10 bg-white/5 p-3 backdrop-blur-md">
              <h3 className="mb-2 text-[11px] font-bold uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
                <Shield className="h-3.5 w-3.5 text-amber-300" />
                Слоты снаряжения
              </h3>
              <div className="grid grid-cols-5 gap-2">
                {(Object.keys(equipmentSlotLabels) as (keyof EquipmentSlots)[]).map((slotKey) => {
                  const equipped = equipment[slotKey];
                  const info = equipmentSlotLabels[slotKey];

                  return (
                    <button
                      key={slotKey}
                      onClick={() => handleEquipmentSlotClick(slotKey, equipped)}
                      onMouseEnter={(e) => handleMouseEnter(e, equipped, 'equipment')}
                      onMouseMove={(e) => handleMouseMove(e, equipped)}
                      onMouseLeave={handleMouseLeave}
                      className={`relative flex flex-col items-center justify-center h-14 rounded-xl border transition p-1 ${
                        equipped
                          ? `${RARITY_BG[equipped.rarity]} backdrop-blur-md hover:brightness-125 cursor-pointer shadow-md`
                          : 'border-white/10 bg-white/5 cursor-default'
                      }`}
                    >
                      <span className="text-xl">{equipped ? equipped.icon : info.icon}</span>
                      <span className="mt-0.5 text-[8px] font-medium text-slate-300 truncate w-full text-center">
                        {equipped ? equipped.name : info.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Calculated Character Stats */}
            <div className="rounded-2xl border border-white/10 bg-white/5 p-3 backdrop-blur-md">
              <h3 className="mb-2 text-[11px] font-bold uppercase tracking-wider text-slate-200 flex items-center gap-1.5">
                <Zap className="h-3.5 w-3.5 text-amber-300" />
                Характеристики персонажа
              </h3>
              <div className="grid grid-cols-2 gap-1.5 text-[11px]">
                <div className="flex items-center justify-between rounded-xl bg-white/5 p-2 border border-white/10">
                  <span className="flex items-center gap-1.5 text-slate-300">
                    <Heart className="h-3 w-3 text-rose-400" /> Здоровье HP
                  </span>
                  <span className="font-bold text-rose-300">{stats.maxHp}</span>
                </div>
                <div className="flex items-center justify-between rounded-xl bg-white/5 p-2 border border-white/10">
                  <span className="flex items-center gap-1.5 text-slate-300">
                    <Sparkles className="h-3 w-3 text-cyan-400" /> Мана MP
                  </span>
                  <span className="font-bold text-cyan-300">{stats.maxMp}</span>
                </div>
                <div className="flex items-center justify-between rounded-xl bg-white/5 p-2 border border-white/10">
                  <span className="flex items-center gap-1.5 text-slate-300">
                    <Sword className="h-3 w-3 text-amber-300" /> Урон
                  </span>
                  <span className="font-bold text-amber-300">{stats.damage}</span>
                </div>
                <div className="flex items-center justify-between rounded-xl bg-white/5 p-2 border border-white/10">
                  <span className="flex items-center gap-1.5 text-slate-300">
                    <Shield className="h-3 w-3 text-blue-400" /> Защита
                  </span>
                  <span className="font-bold text-blue-300">{stats.defense}</span>
                </div>
                <div className="flex items-center justify-between rounded-xl bg-white/5 p-2 border border-white/10">
                  <span className="flex items-center gap-1.5 text-slate-300">
                    <Footprints className="h-3 w-3 text-emerald-400" /> Скорость
                  </span>
                  <span className="font-bold text-emerald-300">{stats.speed}</span>
                </div>
                <div className="flex items-center justify-between rounded-xl bg-white/5 p-2 border border-white/10">
                  <span className="flex items-center gap-1.5 text-slate-300">
                    <Zap className="h-3 w-3 text-purple-400" /> Шанс крита
                  </span>
                  <span className="font-bold text-purple-300">
                    {Math.round(stats.critChance * 100)}%
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Right Column: 4x4 Inventory Grid (6 cols) */}
          <div className="md:col-span-6 flex flex-col gap-3">
            <div className="rounded-2xl border border-white/10 bg-white/5 p-3 backdrop-blur-md flex-1 flex flex-col justify-between">
              <div>
                <h3 className="mb-2 text-[11px] font-bold uppercase tracking-wider text-slate-200 flex items-center justify-between">
                  <span className="flex items-center gap-1.5">
                    <Package className="h-3.5 w-3.5 text-amber-300" />
                    Рюкзак (4x4)
                  </span>
                  <span className="text-[10px] font-normal text-slate-400">
                    Занято: {inventory.filter(Boolean).length} / 16
                  </span>
                </h3>

                {/* 4x4 Inventory Grid */}
                <div className="grid grid-cols-4 gap-2">
                  {inventory.map((item, idx) => (
                    <button
                      key={idx}
                      onClick={() => handleInventorySlotClick(item, idx)}
                      onContextMenu={(e) => handleInventorySlotContextMenu(e, item, idx)}
                      onMouseEnter={(e) => handleMouseEnter(e, item, 'inventory')}
                      onMouseMove={(e) => handleMouseMove(e, item)}
                      onMouseLeave={handleMouseLeave}
                      className={`relative flex flex-col items-center justify-center h-14 md:h-16 rounded-xl border transition p-1 ${
                        item
                          ? `${RARITY_BG[item.rarity]} backdrop-blur-md shadow-lg hover:brightness-125 cursor-pointer`
                          : 'border-white/10 bg-white/5 hover:border-white/20 hover:bg-white/10 cursor-default'
                      }`}
                    >
                      {item ? (
                        <>
                          <span className="text-2xl drop-shadow">{item.icon}</span>
                          <span className="mt-0.5 text-[8px] font-semibold text-slate-100 truncate w-full text-center">
                            {item.name}
                          </span>
                        </>
                      ) : (
                        <span className="text-[10px] font-mono text-slate-500">{idx + 1}</span>
                      )}
                    </button>
                  ))}
                </div>
              </div>

              {/* Action hints */}
              <div className="mt-2.5 rounded-xl border border-amber-500/20 bg-amber-500/10 p-2 text-[11px] text-amber-200 flex items-center gap-2">
                <MousePointerClick className="h-3.5 w-3.5 text-amber-400 shrink-0" />
                <span>
                  <strong>Управление:</strong> ЛКМ — надеть/пить. ПКМ — выбросить.
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Floating Hover Tooltip */}
      {hoveredTooltip && (
        <div
          className="fixed z-[100] w-72 pointer-events-none rounded-2xl border border-white/20 bg-slate-900/95 p-4 shadow-2xl backdrop-blur-xl transition-opacity duration-150 animate-in fade-in"
          style={{
            left: Math.min(hoveredTooltip.x + 16, window.innerWidth - 305),
            top: Math.min(hoveredTooltip.y + 16, window.innerHeight - 280),
          }}
        >
          {/* Header */}
          <div className="flex items-center gap-3 mb-2.5">
            <div
              className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-2xl border ${
                RARITY_BG[hoveredTooltip.item.rarity]
              }`}
            >
              {hoveredTooltip.item.icon}
            </div>
            <div>
              <div
                className="font-bold text-sm leading-tight"
                style={{ color: RARITY_COLOR[hoveredTooltip.item.rarity] }}
              >
                {hoveredTooltip.item.name}
              </div>
              <div className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider mt-0.5">
                {RARITY_LABEL[hoveredTooltip.item.rarity]} • {hoveredTooltip.item.type.toUpperCase()}
              </div>
            </div>
          </div>

          {/* Description */}
          <p className="text-xs text-slate-300 leading-snug mb-3">
            {hoveredTooltip.item.description}
          </p>

          {/* Stat Bonuses */}
          <div className="flex flex-wrap gap-1.5 text-[11px] mb-3">
            {hoveredTooltip.item.stats.damage && (
              <span className="rounded-lg bg-amber-950/80 border border-amber-500/30 px-2 py-0.5 text-amber-300 font-semibold">
                +{hoveredTooltip.item.stats.damage} Урон
              </span>
            )}
            {hoveredTooltip.item.stats.defense && (
              <span className="rounded-lg bg-blue-950/80 border border-blue-500/30 px-2 py-0.5 text-blue-300 font-semibold">
                +{hoveredTooltip.item.stats.defense} Защита
              </span>
            )}
            {hoveredTooltip.item.stats.hp && (
              <span className="rounded-lg bg-rose-950/80 border border-rose-500/30 px-2 py-0.5 text-rose-300 font-semibold">
                +{hoveredTooltip.item.stats.hp} HP
              </span>
            )}
            {hoveredTooltip.item.stats.healHp && (
              <span className="rounded-lg bg-emerald-950/80 border border-emerald-500/30 px-2 py-0.5 text-emerald-300 font-semibold">
                +{hoveredTooltip.item.stats.healHp} Лечение HP
              </span>
            )}
            {hoveredTooltip.item.stats.mp && (
              <span className="rounded-lg bg-cyan-950/80 border border-cyan-500/30 px-2 py-0.5 text-cyan-300 font-semibold">
                +{hoveredTooltip.item.stats.mp} MP
              </span>
            )}
            {hoveredTooltip.item.stats.healMp && (
              <span className="rounded-lg bg-cyan-950/80 border border-cyan-500/30 px-2 py-0.5 text-cyan-300 font-semibold">
                +{hoveredTooltip.item.stats.healMp} Восст. MP
              </span>
            )}
            {hoveredTooltip.item.stats.speed && (
              <span className="rounded-lg bg-emerald-950/80 border border-emerald-500/30 px-2 py-0.5 text-emerald-300 font-semibold">
                +{hoveredTooltip.item.stats.speed} Скорость
              </span>
            )}
            {hoveredTooltip.item.stats.critChance && (
              <span className="rounded-lg bg-purple-950/80 border border-purple-500/30 px-2 py-0.5 text-purple-300 font-semibold">
                +{Math.round(hoveredTooltip.item.stats.critChance * 100)}% Крит
              </span>
            )}
            {hoveredTooltip.item.bonusEffect && (
              <span className="rounded-lg bg-indigo-950/80 border border-indigo-500/30 px-2 py-0.5 text-indigo-300 font-bold w-full">
                ★ {hoveredTooltip.item.bonusEffect}
              </span>
            )}
          </div>

          {/* Action Hint */}
          <div className="border-t border-white/10 pt-2 text-[10px] text-amber-300 font-medium">
            {hoveredTooltip.slotType === 'inventory' ? (
              <span>
                💡 <strong>ЛКМ</strong>: {hoveredTooltip.item.type === 'consumable' ? 'Использовать' : 'Надеть'} | <strong>ПКМ</strong>: Выбросить
              </span>
            ) : (
              <span>
                💡 <strong>ЛКМ</strong>: Снять снаряжение
              </span>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

