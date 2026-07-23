import React from 'react';
import { Player, CalculatedStats, DroppedItem, CharacterClass } from '../types';
import { getSkillById } from '../data/skills';
import {
  Shield,
  Flame,
  Zap,
  Sword,
  Package,
  Info,
  Heart,
  Sparkles,
  Footprints,
  Coins,
  Compass,
  Maximize2,
  Target,
  Map,
  X,
  BookOpen,
} from 'lucide-react';

interface HUDProps {
  player: Player;
  stats: CalculatedStats;
  nearbyItem: DroppedItem | null;
  onOpenInventory: () => void;
  onOpenSkillTree: () => void;
  onOpenShop: () => void;
  onOpenControlsHelp: () => void;
  onCastHotbarSkill: (slotIndex: number) => void;
  minimapCanvasRef: React.RefObject<HTMLCanvasElement | null>;
  expandedMapCanvasRef: React.RefObject<HTMLCanvasElement | null>;
  minimapMode: 'radar' | 'world';
  setMinimapMode: React.Dispatch<React.SetStateAction<'radar' | 'world'>>;
  isMapExpanded: boolean;
  setIsMapExpanded: React.Dispatch<React.SetStateAction<boolean>>;
  exploredPct: number;
}

export const HUD: React.FC<HUDProps> = ({
  player,
  stats,
  nearbyItem,
  onOpenInventory,
  onOpenSkillTree,
  onOpenShop,
  onOpenControlsHelp,
  onCastHotbarSkill,
  minimapCanvasRef,
  expandedMapCanvasRef,
  minimapMode,
  setMinimapMode,
  isMapExpanded,
  setIsMapExpanded,
  exploredPct,
}) => {
  const hpPercent = Math.max(0, Math.min(100, (player.hp / stats.maxHp) * 100));
  const mpPercent = Math.max(0, Math.min(100, (player.mp / stats.maxMp) * 100));
  const xpPercent = Math.max(0, Math.min(100, (player.xp / player.maxXp) * 100));

  const getClassTitle = (c: CharacterClass) => {
    switch (c) {
      case 'warrior':
        return { name: 'Воин', icon: '🛡️' };
      case 'mage':
        return { name: 'Маг', icon: '🔮' };
      case 'rogue':
        return { name: 'Разбойник', icon: '🗡️' };
    }
  };

  const classInfo = getClassTitle(player.characterClass);
  const now = performance.now() / 1000;

  return (
    <div className="pointer-events-none fixed inset-0 z-10 flex flex-col justify-between p-4 font-sans select-none">
      {/* Top Header Row */}
      <div className="flex items-start justify-between gap-4">
        {/* Player Frame (Avatar Click Function Removed as requested) */}
        <div className="pointer-events-auto flex items-center gap-3 rounded-2xl border border-white/20 bg-slate-900/60 p-3 shadow-[0_8px_32px_0_rgba(0,0,0,0.37)] backdrop-blur-xl">
          {/* Avatar Icon (Static display) */}
          <div
            title={`Класс: ${classInfo.name}`}
            className="relative flex h-14 w-14 items-center justify-center rounded-xl border border-white/20 bg-white/10 text-3xl shadow-inner select-none"
          >
            <span>{classInfo.icon}</span>
            <span className="absolute -bottom-1 -right-1 flex h-6 w-6 items-center justify-center rounded-full border border-amber-300 bg-amber-500 text-xs font-bold text-slate-950 shadow">
              {player.level}
            </span>
          </div>

          {/* Player Vitals */}
          <div className="flex flex-col gap-1.5 min-w-[200px]">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-200">
              <span className="flex items-center gap-1">
                <span className="font-bold text-amber-400">{classInfo.name}</span>
                <span className="text-slate-400">• Ур. {player.level}</span>
              </span>
              <span className="flex items-center gap-1 text-amber-300">
                <Coins className="h-3.5 w-3.5 text-amber-400" />
                {player.gold}
              </span>
            </div>

            {/* Health Bar */}
            <div className="relative h-4 w-full overflow-hidden rounded-full border border-rose-950/80 bg-slate-950/80 shadow-[0_0_10px_rgba(244,63,94,0.25)]">
              <div
                className="h-full bg-gradient-to-r from-rose-700 via-red-500 to-rose-400 transition-all duration-300 ease-out"
                style={{ width: `${hpPercent}%` }}
              />
              <div className="absolute inset-0 flex items-center justify-center text-[10px] font-extrabold text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]">
                <Heart className="mr-1 h-3 w-3 fill-rose-300 text-rose-300" />
                {Math.max(0, Math.ceil(player.hp))} / {stats.maxHp} HP
              </div>
            </div>

            {/* Mana Bar */}
            <div className="relative h-3.5 w-full overflow-hidden rounded-full border border-blue-950/80 bg-slate-950/80 shadow-[0_0_10px_rgba(56,189,248,0.25)]">
              <div
                className="h-full bg-gradient-to-r from-blue-700 via-sky-500 to-cyan-400 transition-all duration-300 ease-out"
                style={{ width: `${mpPercent}%` }}
              />
              <div className="absolute inset-0 flex items-center justify-center text-[10px] font-bold text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]">
                <Sparkles className="mr-1 h-2.5 w-2.5 text-cyan-300" />
                {Math.max(0, Math.ceil(player.mp))} / {stats.maxMp} MP
              </div>
            </div>

            {/* XP Bar */}
            <div className="relative h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
              <div
                className="h-full bg-amber-400 transition-all duration-300"
                style={{ width: `${xpPercent}%` }}
              />
            </div>
          </div>
        </div>

        {/* Top Right Mini-Map Container */}
        <div className="pointer-events-auto flex flex-col items-end gap-2.5">
          {/* Mini-Map Overlay Widget */}
          <div className="relative flex flex-col rounded-2xl border border-white/20 bg-slate-900/60 p-2 shadow-[0_8px_32px_0_rgba(0,0,0,0.5)] backdrop-blur-2xl">
            {/* Header bar */}
            <div className="mb-1.5 flex w-full items-center justify-between gap-2 px-1 text-[11px] font-bold text-slate-200">
              <span className="flex items-center gap-1">
                <Compass className="h-3.5 w-3.5 text-amber-300" />
                <span>Миникарта</span>
                <span className="rounded bg-white/10 px-1 py-0.2 text-[9px] font-mono text-amber-300 border border-white/10">
                  [M]
                </span>
              </span>
              <span className="text-[10px] text-emerald-300 font-mono">
                {exploredPct}%
              </span>
            </div>

            {/* Canvas Container */}
            <div className="relative h-44 w-44 overflow-hidden rounded-xl border border-white/15 bg-slate-950 shadow-inner">
              <canvas
                ref={minimapCanvasRef}
                width={176}
                height={176}
                className="h-full w-full block cursor-pointer"
                onClick={() => setIsMapExpanded(true)}
                title="Нажмите чтобы развернуть карту [M]"
              />

              {/* Compass North Indicator */}
              <div className="pointer-events-none absolute top-1 left-1/2 -translate-x-1/2 rounded bg-slate-950/80 px-1 text-[9px] font-extrabold text-amber-300 border border-amber-300/30 shadow">
                N ↑
              </div>

              {/* Overlay Bottom Badge with Player Coordinates */}
              <div className="pointer-events-none absolute bottom-1 left-1/2 -translate-x-1/2 rounded bg-slate-950/85 px-1.5 py-0.5 text-[9px] font-mono font-semibold text-slate-200 border border-white/10 shadow">
                {Math.round(player.x)}, {Math.round(player.y)}
              </div>

              {/* Quick Mode Toggle button inside map corner */}
              <button
                onClick={() => setMinimapMode((prev) => (prev === 'radar' ? 'world' : 'radar'))}
                className="absolute top-1 right-1 flex h-6 w-6 items-center justify-center rounded-lg border border-white/20 bg-slate-900/80 text-white hover:bg-white/20 transition shadow"
                title={minimapMode === 'radar' ? 'Переключить на обзор всего мира' : 'Переключить на локальный радар'}
              >
                {minimapMode === 'radar' ? (
                  <Maximize2 className="h-3 w-3 text-amber-300" />
                ) : (
                  <Target className="h-3 w-3 text-cyan-300" />
                )}
              </button>
            </div>

            {/* Footer Control Link */}
            <div className="mt-1.5 flex w-full items-center justify-between text-[10px] text-slate-300 px-1">
              <button
                onClick={() => setIsMapExpanded(false ? false : true)}
                className="flex items-center gap-1 text-amber-300 hover:text-amber-200 hover:underline font-medium"
              >
                <Map className="h-3 w-3" />
                <span>Развернуть</span>
              </button>
              <span className="flex items-center gap-1 text-slate-400 text-[9px]">
                <span className="h-1.5 w-1.5 rounded-full bg-rose-500 animate-pulse" />
                <span>{minimapMode === 'radar' ? 'Локальный Радар' : 'Карта Мира'}</span>
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Center - Nearby Item Prompt */}
      {nearbyItem && (
        <div className="pointer-events-auto mx-auto flex animate-bounce items-center gap-3 rounded-2xl border border-white/30 bg-slate-900/70 px-5 py-3 shadow-[0_8px_32px_0_rgba(0,0,0,0.5)] backdrop-blur-2xl">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500/20 text-2xl border border-amber-300/30">
            {nearbyItem.item.icon}
          </div>
          <div>
            <div className="text-xs font-semibold text-slate-300">Найдено на земле</div>
            <div className="text-sm font-bold text-amber-300">{nearbyItem.item.name}</div>
          </div>
          <div className="ml-2 rounded-xl border border-amber-300/40 bg-amber-400/20 px-3 py-1.5 text-xs font-bold text-amber-200 animate-pulse">
            Нажми [E] подойти и подобрать
          </div>
        </div>
      )}

      {/* Bottom Center - Skill Hotbar [1, 2, 3, 4] */}
      <div className="pointer-events-auto mx-auto mb-2 flex items-center gap-2 rounded-2xl border border-white/20 bg-slate-900/80 p-2 shadow-[0_8px_32px_0_rgba(0,0,0,0.6)] backdrop-blur-2xl">
        {[0, 1, 2, 3].map((slotIndex) => {
          const skillId = player.hotbar[slotIndex];
          const skill = skillId ? getSkillById(skillId) : null;
          const lastCast = skillId ? (player.skillCooldowns[skillId] || 0) : 0;
          const cooldownTime = skill?.cooldown || 0.5;
          const timeSinceCast = now - lastCast;
          const isOnCooldown = timeSinceCast < cooldownTime;
          const cooldownPct = isOnCooldown ? Math.min(100, Math.max(0, (1 - timeSinceCast / cooldownTime) * 100)) : 0;

          return (
            <button
              key={slotIndex}
              onClick={() => onCastHotbarSkill(slotIndex)}
              className={`group relative flex h-14 w-14 flex-col items-center justify-center rounded-xl border transition-all duration-150 overflow-hidden ${
                skill
                  ? 'border-cyan-400/50 bg-slate-950/80 hover:border-cyan-300 hover:scale-105 active:scale-95 shadow-md'
                  : 'border-white/10 bg-white/5 hover:border-white/20'
              }`}
              title={skill ? `${skill.name} (${skill.mpCost || 0} MP) - Нажми [${slotIndex + 1}]` : `Слот ${slotIndex + 1} пуст. Назначьте навык в Древе [K]`}
            >
              {/* Slot Number Badge */}
              <span className="absolute top-1 left-1 flex h-4 w-4 items-center justify-center rounded bg-slate-950/90 text-[10px] font-mono font-black text-amber-400 border border-white/10 z-10">
                {slotIndex + 1}
              </span>

              {/* Skill Icon or Plus */}
              {skill ? (
                <>
                  <span className="text-2xl mt-1">{skill.icon}</span>
                  {skill.mpCost && (
                    <span className="absolute bottom-0.5 right-1 text-[9px] font-mono font-bold text-cyan-300 drop-shadow">
                      {skill.mpCost}m
                    </span>
                  )}
                </>
              ) : (
                <span className="text-slate-600 text-lg font-bold">+</span>
              )}

              {/* Cooldown Overlay */}
              {isOnCooldown && (
                <div
                  className="absolute inset-0 bg-slate-950/75 flex items-center justify-center text-xs font-mono font-black text-cyan-300 border border-cyan-400/40"
                  style={{ clipPath: `inset(${100 - cooldownPct}% 0 0 0)` }}
                >
                  {(cooldownTime - timeSinceCast).toFixed(1)}s
                </div>
              )}
            </button>
          );
        })}

        {/* Quick Skill Tree Access Link */}
        <button
          onClick={onOpenSkillTree}
          className="ml-1 flex h-14 items-center justify-center rounded-xl border border-amber-400/40 bg-amber-500/10 px-3 text-xs font-bold text-amber-300 hover:bg-amber-500/20 transition"
          title="Открыть Древо Навыков [K]"
        >
          <BookOpen className="h-4 w-4 mr-1 text-amber-400" />
          <span>Навыки [K]</span>
        </button>
      </div>

      {/* Bottom Right Floating Action Buttons */}
      <div className="pointer-events-auto fixed bottom-6 right-6 z-40 flex items-center gap-3">
        {/* Controls / AI Help Button */}
        <button
          onClick={onOpenControlsHelp}
          className="group relative flex h-12 w-12 items-center justify-center rounded-full border border-white/20 bg-slate-900/80 text-slate-300 shadow-lg backdrop-blur-2xl transition hover:scale-105 hover:bg-slate-800 hover:text-white"
          title="Управление и Инструкция [H]"
        >
          <Info className="h-5 w-5 text-slate-300" />
          <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-slate-700 text-[9px] font-extrabold text-slate-200">
            H
          </span>
        </button>

        {/* Dedicated Skill Tree Icon Button */}
        <button
          onClick={onOpenSkillTree}
          className="group relative flex h-14 w-14 items-center justify-center rounded-full border border-amber-400/50 bg-slate-900/90 text-amber-300 shadow-[0_8px_24px_rgba(0,0,0,0.6)] backdrop-blur-2xl transition-all duration-200 hover:scale-110 hover:border-amber-300 hover:bg-slate-800 hover:text-amber-200 active:scale-95"
          title="Древо Навыков Персонажа [K]"
        >
          <BookOpen className="h-6 w-6 text-amber-400 transition group-hover:scale-110" />
          <span className="absolute -top-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full border border-amber-300/40 bg-amber-500 text-[10px] font-extrabold text-slate-950 shadow">
            K
          </span>

          {/* Skill Points Notification Badge if > 0 */}
          {player.skillPoints > 0 && (
            <span className="absolute -top-2 -left-2 flex h-6 w-6 items-center justify-center rounded-full border border-amber-300 bg-rose-600 text-xs font-black text-white shadow-lg animate-bounce">
              +{player.skillPoints}
            </span>
          )}
        </button>

        {/* Dedicated Shop / Lootbox Button */}
        <button
          onClick={onOpenShop}
          className="group relative flex h-14 w-14 items-center justify-center rounded-full border border-amber-400/80 bg-gradient-to-tr from-amber-600/90 to-yellow-500/90 text-slate-950 shadow-[0_8px_24px_rgba(245,158,11,0.5)] backdrop-blur-2xl transition-all duration-200 hover:scale-110 hover:border-amber-200 hover:brightness-110 active:scale-95"
          title="Магазин Лутбоксов за Монеты [B]"
        >
          <span className="text-2xl transition group-hover:scale-110">🪙</span>
          <span className="absolute -top-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full border border-amber-300 bg-amber-300 text-[10px] font-extrabold text-slate-950 shadow">
            B
          </span>
        </button>

        {/* Inventory Button */}
        <button
          onClick={onOpenInventory}
          className="group relative flex h-14 w-14 items-center justify-center rounded-full border border-amber-400/40 bg-slate-900/80 text-amber-300 shadow-[0_8px_24px_rgba(0,0,0,0.6)] backdrop-blur-2xl transition-all duration-200 hover:scale-110 hover:border-amber-300 hover:bg-slate-800 hover:text-amber-200 active:scale-95"
          title="Открыть Инвентарь [I]"
        >
          <Package className="h-6 w-6 text-amber-400 transition group-hover:rotate-12" />
          <span className="absolute -top-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full border border-amber-300/40 bg-amber-500/30 text-[10px] font-extrabold text-amber-200 shadow backdrop-blur-md">
            I
          </span>
        </button>
      </div>

      {/* Expanded Full Map Modal */}
      {isMapExpanded && (
        <div className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-2xl font-sans">
          <div className="relative flex w-full max-w-2xl flex-col rounded-3xl border border-white/20 bg-slate-900/90 p-4 md:p-5 shadow-[0_8px_32px_0_rgba(0,0,0,0.6)] backdrop-blur-2xl overflow-hidden">
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-white/10 pb-3 mb-3">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-400/20 text-xl border border-amber-300/30">
                  🗺️
                </div>
                <div>
                  <h2 className="text-base font-bold text-amber-300">Карта Ночных Руин</h2>
                  <p className="text-[11px] text-slate-300">Исследованная территория и позиции активных врагов</p>
                </div>
              </div>
              <button
                onClick={() => setIsMapExpanded(false)}
                className="rounded-xl border border-white/10 bg-white/10 p-1.5 text-slate-300 hover:bg-white/20 hover:text-white transition"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Map + Side Info */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-center">
              {/* Canvas Display */}
              <div className="md:col-span-2 flex justify-center">
                <div className="relative h-[280px] w-[280px] sm:h-[300px] sm:w-[300px] overflow-hidden rounded-2xl border border-white/20 bg-slate-950 shadow-2xl">
                  <canvas
                    ref={expandedMapCanvasRef}
                    width={300}
                    height={300}
                    className="h-full w-full block"
                  />
                  <div className="pointer-events-none absolute top-2 left-2 rounded bg-slate-950/80 px-2 py-0.5 text-[10px] font-extrabold text-amber-300 border border-white/10">
                    N ↑
                  </div>
                  <div className="pointer-events-none absolute bottom-2 right-2 rounded bg-slate-950/80 px-2 py-0.5 text-[10px] font-mono text-slate-200 border border-white/10">
                    X: {Math.round(player.x)}, Y: {Math.round(player.y)}
                  </div>
                </div>
              </div>

              {/* Legend & Stats Panel */}
              <div className="flex flex-col gap-2 text-[11px]">
                {/* Stats Box */}
                <div className="rounded-xl border border-white/10 bg-white/5 p-2.5 space-y-1.5">
                  <div className="text-[11px] font-bold text-amber-300 uppercase tracking-wider">
                    Разведка Местности
                  </div>
                  <div className="flex justify-between text-slate-300">
                    <span>Исследовано:</span>
                    <span className="font-bold text-emerald-300">{exploredPct}%</span>
                  </div>
                  <div className="flex justify-between text-slate-300">
                    <span>Координаты:</span>
                    <span className="font-mono text-amber-200">X: {Math.round(player.x)} Y: {Math.round(player.y)}</span>
                  </div>
                </div>

                {/* Map Legend */}
                <div className="rounded-xl border border-white/10 bg-white/5 p-2.5 space-y-1.5">
                  <div className="text-[11px] font-bold text-slate-200 uppercase tracking-wider">
                    Обозначения
                  </div>
                  <div className="flex items-center gap-2 text-slate-300">
                    <span className="h-2.5 w-2.5 rounded-full bg-sky-400 border border-white shrink-0" />
                    <span>Вы (Игрок)</span>
                  </div>
                  <div className="flex items-center gap-2 text-slate-300">
                    <span className="h-2.5 w-2.5 rounded-full bg-rose-500 animate-pulse shrink-0" />
                    <span>Агро-враг (Атака)</span>
                  </div>
                  <div className="flex items-center gap-2 text-slate-300">
                    <span className="h-2.5 w-2.5 rounded-full bg-amber-400 shrink-0" />
                    <span>Враг в тревоге (?)</span>
                  </div>
                  <div className="flex items-center gap-2 text-slate-300">
                    <span className="h-2.5 w-2.5 rounded-full bg-purple-500 border border-amber-300 shrink-0" />
                    <span>Вожак (Босс)</span>
                  </div>
                  <div className="flex items-center gap-2 text-slate-300">
                    <span className="h-2.5 w-2.5 rounded-full bg-amber-500 shrink-0" />
                    <span>Выпавший Лут</span>
                  </div>
                </div>
              </div>
            </div>

            <button
              onClick={() => setIsMapExpanded(false)}
              className="mt-3 w-full rounded-xl border border-white/20 bg-gradient-to-r from-amber-500/80 via-amber-400/90 to-amber-500/80 py-2.5 text-xs font-bold text-slate-950 shadow-xl hover:brightness-110 transition"
            >
              Закрыть карту [M]
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
