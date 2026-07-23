import React, { useState, useEffect, useRef } from 'react';
import { Player, Item, Rarity } from '../types';
import { ITEM_DATABASE, createInstancedItem, RARITY_BG, RARITY_COLOR } from '../data/items';
import {
  Coins,
  X,
  Package,
  Sparkles,
  Gift,
  Crown,
  Flame,
  Award,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  ShieldAlert,
} from 'lucide-react';

export type LootboxType = 'common' | 'uncommon' | 'rare';

export interface LootboxConfig {
  type: LootboxType;
  name: string;
  price: number;
  icon: string;
  color: string;
  borderColor: string;
  bgGradient: string;
  glowColor: string;
  description: string;
  previewRewards: string[];
}

export const LOOTBOXES: LootboxConfig[] = [
  {
    type: 'common',
    name: 'Простой Лутбокс',
    price: 100,
    icon: '📦',
    color: '#38bdf8',
    borderColor: 'border-sky-500/50',
    bgGradient: 'from-slate-900 via-sky-950/40 to-slate-900',
    glowColor: 'rgba(56, 189, 248, 0.25)',
    description: 'Надежный сундук с базовым снаряжением, полезными зельями и небольшим опытом.',
    previewRewards: ['🗡️ Обычное / Необычное снаряжение', '✨ +75 ... +200 XP', '🧪 Полезные Зелья', '💨 Сектор Ничего (15%)'],
  },
  {
    type: 'uncommon',
    name: 'Необычный Лутбокс',
    price: 300,
    icon: '🎁',
    color: '#a855f7',
    borderColor: 'border-purple-500/60',
    bgGradient: 'from-slate-900 via-purple-950/40 to-slate-900',
    glowColor: 'rgba(168, 85, 247, 0.3)',
    description: 'Магический ларец со снаряжением повышенного качества и щедрым запасом опыта.',
    previewRewards: ['💎 Необычное / Редкое снаряжение', '✨ +300 ... +800 XP', '🧪 Эликсиры маны и здоровья', '💨 Сектор Ничего (12%)'],
  },
  {
    type: 'rare',
    name: 'Редкий Лутбокс',
    price: 750,
    icon: '👑',
    color: '#f59e0b',
    borderColor: 'border-amber-400/80',
    bgGradient: 'from-slate-900 via-amber-950/50 to-slate-900',
    glowColor: 'rgba(245, 158, 11, 0.4)',
    description: 'Сокровищница древних королей с редкими, эпическими и даже легендарными артефактами!',
    previewRewards: ['👑 Редкое / Эпическое / Легендарное оружие', '✨ +1000 ... +2500 XP', '🧪 Эпические Зелья', '💨 Сектор Ничего (8%)'],
  },
];

export interface WheelSlice {
  id: string;
  label: string;
  subLabel?: string;
  icon: string;
  type: 'item' | 'xp' | 'nothing' | 'consumable';
  rarity?: Rarity;
  itemData?: Item;
  xpAmount?: number;
  color: string;
  textColor: string;
}

interface ShopModalProps {
  isOpen: boolean;
  onClose: () => void;
  player: Player;
  inventory: (Item | null)[];
  onPurchaseAndSpin: (box: LootboxConfig) => void;
}

export const ShopModal: React.FC<ShopModalProps> = ({
  isOpen,
  onClose,
  player,
  inventory,
  onPurchaseAndSpin,
}) => {
  if (!isOpen) return null;

  const emptySlotsCount = inventory.filter((slot) => slot === null).length;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-md font-sans">
      <div className="relative flex w-full max-w-4xl flex-col rounded-3xl border border-amber-500/30 bg-slate-900/95 p-5 md:p-6 shadow-[0_0_50px_rgba(245,158,11,0.15)] backdrop-blur-2xl overflow-hidden max-h-[90vh] overflow-y-auto custom-scrollbar">
        {/* Background ambient glow */}
        <div className="pointer-events-none absolute -top-32 -left-32 h-64 w-64 rounded-full bg-amber-500/10 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-32 -right-32 h-64 w-64 rounded-full bg-purple-500/10 blur-3xl" />

        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-white/10 pb-4 mb-5">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-500/20 text-3xl border border-amber-400/40 shadow-inner">
              🪙
            </div>
            <div>
              <h2 className="text-xl font-extrabold text-amber-300 flex items-center gap-2">
                <span>Магазин за Монеты</span>
                <span className="rounded-full bg-amber-400/20 px-2.5 py-0.5 text-xs font-bold text-amber-200 border border-amber-300/30">
                  Лутбоксы & Колесо Фортуны
                </span>
              </h2>
              <p className="text-xs text-slate-300">
                Покупайте сундуки и испытывайте удачу на Колесе Фортуны!
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {/* Player Balance Card */}
            <div className="flex items-center gap-2 rounded-2xl border border-amber-400/40 bg-amber-500/10 px-4 py-2 shadow-inner">
              <Coins className="h-5 w-5 text-amber-400 animate-pulse" />
              <div className="flex flex-col">
                <span className="text-[10px] font-bold uppercase text-amber-300/80 tracking-wider">Баланс</span>
                <span className="text-base font-black text-amber-300 font-mono leading-none">
                  {player.gold} 🪙
                </span>
              </div>
            </div>

            {/* Close Button */}
            <button
              onClick={onClose}
              className="flex h-10 w-10 items-center justify-center rounded-2xl border border-white/15 bg-white/5 text-slate-300 hover:bg-white/10 hover:text-white transition active:scale-95"
              title="Закрыть [ESC / B]"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Inventory Warning Notice if inventory is nearly full */}
        {emptySlotsCount === 0 && (
          <div className="mb-4 flex items-center gap-2.5 rounded-2xl border border-rose-500/50 bg-rose-950/40 p-3 text-xs text-rose-200">
            <ShieldAlert className="h-5 w-5 text-rose-400 shrink-0" />
            <span>
              <strong>Внимание! Инвентарь заполнен (0 свободных слотов).</strong> Выигранное снаряжение будет упадет на землю рядом с вашим персонажем!
            </span>
          </div>
        )}

        {/* Lootboxes Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {LOOTBOXES.map((box) => {
            const canAfford = player.gold >= box.price;

            return (
              <div
                key={box.type}
                className={`group relative flex flex-col justify-between rounded-3xl border bg-gradient-to-b ${box.bgGradient} ${box.borderColor} p-5 shadow-xl transition-all duration-300 hover:scale-[1.02] hover:shadow-2xl overflow-hidden`}
                style={{
                  boxShadow: `0 10px 30px ${box.glowColor}`,
                }}
              >
                {/* Top Corner Badge */}
                <div className="absolute top-3 right-3 flex items-center gap-1 rounded-full border border-white/10 bg-slate-950/70 px-2.5 py-1 text-[10px] font-bold text-slate-300">
                  <Sparkles className="h-3 w-3 text-amber-300" />
                  <span>Колесо 6-8 секторов</span>
                </div>

                {/* Box Icon & Header */}
                <div className="flex flex-col items-center text-center mt-2">
                  <div
                    className="relative mb-3 flex h-20 w-20 items-center justify-center rounded-3xl bg-slate-950/60 text-5xl border border-white/15 shadow-inner transition group-hover:scale-110 duration-300"
                    style={{ color: box.color }}
                  >
                    <span>{box.icon}</span>
                    <div
                      className="absolute inset-0 rounded-3xl opacity-20 blur-md pointer-events-none"
                      style={{ backgroundColor: box.color }}
                    />
                  </div>

                  <h3 className="text-lg font-black text-white group-hover:text-amber-200 transition">
                    {box.name}
                  </h3>

                  <p className="mt-1 text-xs text-slate-300 leading-relaxed min-h-[36px]">
                    {box.description}
                  </p>
                </div>

                {/* Preview Rewards List */}
                <div className="my-4 rounded-2xl border border-white/10 bg-slate-950/50 p-3 text-xs space-y-1.5">
                  <div className="text-[10px] font-extrabold uppercase text-slate-400 tracking-wider mb-1">
                    Возможные награды:
                  </div>
                  {box.previewRewards.map((reward, idx) => (
                    <div key={idx} className="flex items-center gap-1.5 text-slate-200 text-[11px]">
                      <span className="h-1.5 w-1.5 rounded-full bg-amber-400 shrink-0" />
                      <span>{reward}</span>
                    </div>
                  ))}
                </div>

                {/* Buy Button */}
                <button
                  onClick={() => onPurchaseAndSpin(box)}
                  disabled={!canAfford}
                  className={`flex w-full items-center justify-center gap-2 rounded-2xl py-3 px-4 font-bold text-sm shadow-lg transition-all duration-150 active:scale-95 ${
                    canAfford
                      ? 'bg-gradient-to-r from-amber-500 via-amber-400 to-yellow-500 text-slate-950 hover:from-amber-400 hover:to-yellow-400 hover:shadow-amber-500/25 border border-amber-300'
                      : 'bg-slate-800 text-slate-500 border border-slate-700 cursor-not-allowed opacity-60'
                  }`}
                >
                  <Coins className="h-4 w-4" />
                  <span>
                    {canAfford ? `Купить и Вращать (${box.price} 🪙)` : `Не хватает монет (${box.price} 🪙)`}
                  </span>
                </button>
              </div>
            );
          })}
        </div>

        {/* Footer info */}
        <div className="mt-6 flex flex-wrap items-center justify-between border-t border-white/10 pt-4 text-xs text-slate-400">
          <div className="flex items-center gap-2">
            <Award className="h-4 w-4 text-amber-400" />
            <span>Каждое вращение колеса гарантирует один случайный сектор!</span>
          </div>
          <div className="text-[11px] text-slate-500 font-mono">
            Горячая клавиша: <span className="text-amber-300 font-bold">[B]</span>
          </div>
        </div>
      </div>
    </div>
  );
};
