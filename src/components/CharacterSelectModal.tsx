import React from 'react';
import { CharacterClass } from '../types';
import { Shield, Sword, Heart, Sparkles, Footprints, Zap, CheckCircle, X, Compass, Flame } from 'lucide-react';

interface CharacterSelectModalProps {
  isOpen: boolean;
  currentClass: CharacterClass;
  onSelectClass: (c: CharacterClass) => void;
  onClose: () => void;
  isInitialSelection?: boolean;
}

export const CharacterSelectModal: React.FC<CharacterSelectModalProps> = ({
  isOpen,
  currentClass,
  onSelectClass,
  onClose,
  isInitialSelection = false,
}) => {
  if (!isOpen) return null;

  const classes: {
    id: CharacterClass;
    name: string;
    icon: string;
    title: string;
    ability: string;
    mpCost: string;
    desc: string;
    playstyle: string;
    stats: { hp: string; mp: string; dmg: string; def: string; spd: string; crit: string };
    accentColor: string;
    bgGradient: string;
  }[] = [
    {
      id: 'warrior',
      name: 'Воин',
      icon: '🛡️',
      title: 'Стальной Защитник',
      ability: 'Широкий замах',
      mpCost: '20 MP',
      desc: 'Несокрушимый боец ближнего боя. Обладает высоким запасом здоровья, крепкой броней и наносит круговой урон замахом.',
      playstyle: 'Танк и ближний бой',
      stats: { hp: '150', mp: '60', dmg: '22', def: '10', spd: '210', crit: '8%' },
      accentColor: 'from-amber-500 to-red-600',
      bgGradient: 'bg-amber-950/20 border-amber-500/30',
    },
    {
      id: 'mage',
      name: 'Маг',
      icon: '🔮',
      title: 'Повелитель Стихий',
      ability: 'Огненный шар',
      mpCost: '15 MP',
      desc: 'Запускает разрушительные пылающие фаерболы на расстоянии. Наносит огромный урон по области при высоком запасе маны.',
      playstyle: 'Дальний макро-урон',
      stats: { hp: '90', mp: '120', dmg: '28', def: '3', spd: '200', crit: '10%' },
      accentColor: 'from-purple-500 to-indigo-600',
      bgGradient: 'bg-purple-950/20 border-purple-500/30',
    },
    {
      id: 'rogue',
      name: 'Разбойник',
      icon: '🗡️',
      title: 'Теневой Убийца',
      ability: 'Быстрый удар',
      mpCost: '10 MP',
      desc: 'Молниеносный ловкач с базовым 25% шансом крита и самой высокой скоростью перемещения в мире.',
      playstyle: 'Скорость и критический урон',
      stats: { hp: '110', mp: '80', dmg: '18', def: '5', spd: '250', crit: '25%' },
      accentColor: 'from-emerald-500 to-teal-600',
      bgGradient: 'bg-emerald-950/20 border-emerald-500/30',
    },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-4 backdrop-blur-2xl font-sans">
      <div className="relative flex w-full max-w-4xl flex-col rounded-3xl border border-white/20 bg-slate-900/90 p-4 md:p-6 shadow-[0_0_60px_rgba(0,0,0,0.8)] backdrop-blur-3xl overflow-hidden">
        {/* Top Header */}
        <div className="text-center mb-3 md:mb-4 relative">
          {!isInitialSelection && (
            <button
              onClick={onClose}
              className="absolute right-0 top-0 rounded-full border border-white/10 bg-white/5 p-2 text-slate-400 hover:bg-white/20 hover:text-white transition"
            >
              <X className="h-5 w-5" />
            </button>
          )}

          <div className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/30 bg-amber-400/10 px-3 py-0.5 text-[11px] font-bold text-amber-300 mb-2 uppercase tracking-wider">
            <Compass className="h-3.5 w-3.5 text-amber-400 animate-spin-slow" />
            {isInitialSelection ? 'Создание Персонажа' : 'Смена Класса'}
          </div>

          <h2 className="text-2xl md:text-3xl font-black tracking-tight text-white drop-shadow-md">
            {isInitialSelection ? 'Выберите Своего Героя' : 'Класс Персонажа'}
          </h2>
          <p className="text-xs text-slate-300 mt-1 max-w-lg mx-auto">
            {isInitialSelection
              ? 'Выберите класс, с которого начнете исследование древних земель, сражения с монстрами и прокачку!'
              : 'Вы можете переключить класс персонажа в любой момент игры, сохранив ваш прогресс.'}
          </p>
        </div>

        {/* 3 Main Hero Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 md:gap-4 mb-4">
          {classes.map((c) => {
            const isSelected = currentClass === c.id;

            return (
              <div
                key={c.id}
                onClick={() => onSelectClass(c.id)}
                className={`group relative flex flex-col justify-between rounded-2xl border p-3.5 md:p-4 cursor-pointer transition-all duration-300 ${
                  isSelected
                    ? 'border-amber-400/90 bg-white/15 shadow-[0_0_30px_rgba(245,158,11,0.25)] ring-2 ring-amber-400 scale-[1.02] backdrop-blur-xl z-10'
                    : 'border-white/10 bg-white/5 hover:border-white/30 hover:bg-white/10 backdrop-blur-md'
                }`}
              >
                {/* Selection Check Badge */}
                {isSelected && (
                  <div className="absolute top-3 right-3 flex h-6 w-6 items-center justify-center rounded-full bg-amber-400 text-slate-950 shadow-md">
                    <CheckCircle className="h-4 w-4 stroke-[3]" />
                  </div>
                )}

                <div>
                  {/* Hero Icon & Title */}
                  <div className="flex items-center gap-3 mb-3">
                    <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-slate-950/60 text-3xl border border-white/20 shadow-inner shrink-0">
                      {c.icon}
                    </div>
                    <div>
                      <h3 className="text-lg font-extrabold text-white leading-tight">{c.name}</h3>
                      <p className="text-[11px] text-amber-300 font-medium">{c.title}</p>
                      <span className="text-[9px] text-slate-400 font-mono block">
                        {c.playstyle}
                      </span>
                    </div>
                  </div>

                  {/* Active Ability Badge */}
                  <div className="mb-3 rounded-xl border border-white/10 bg-white/5 p-2">
                    <div className="flex items-center justify-between text-xs font-bold text-amber-300 mb-0.5">
                      <span>Навык: {c.ability}</span>
                      <span className="text-[10px] font-mono text-cyan-300 bg-cyan-950/60 border border-cyan-500/30 px-1.5 py-0.2 rounded">
                        {c.mpCost}
                      </span>
                    </div>
                    <p className="text-[10px] md:text-[11px] text-slate-300 leading-tight">{c.desc}</p>
                  </div>
                </div>

                {/* Base Stats Table */}
                <div className="space-y-1 border-t border-white/10 pt-2.5 text-[11px] md:text-xs">
                  <div className="flex justify-between text-slate-300">
                    <span className="flex items-center gap-1.5">
                      <Heart className="h-3.5 w-3.5 text-rose-400" /> Базовый HP:
                    </span>
                    <span className="font-bold text-rose-200">{c.stats.hp}</span>
                  </div>
                  <div className="flex justify-between text-slate-300">
                    <span className="flex items-center gap-1.5">
                      <Sparkles className="h-3.5 w-3.5 text-cyan-400" /> Базовый MP:
                    </span>
                    <span className="font-bold text-cyan-200">{c.stats.mp}</span>
                  </div>
                  <div className="flex justify-between text-slate-300">
                    <span className="flex items-center gap-1.5">
                      <Sword className="h-3.5 w-3.5 text-amber-300" /> Атака:
                    </span>
                    <span className="font-bold text-amber-200">{c.stats.dmg}</span>
                  </div>
                  <div className="flex justify-between text-slate-300">
                    <span className="flex items-center gap-1.5">
                      <Zap className="h-3.5 w-3.5 text-purple-400" /> Крит Шанс:
                    </span>
                    <span className="font-bold text-purple-300">{c.stats.crit}</span>
                  </div>
                  <div className="flex justify-between text-slate-300">
                    <span className="flex items-center gap-1.5">
                      <Footprints className="h-3.5 w-3.5 text-emerald-400" /> Скорость:
                    </span>
                    <span className="font-bold text-emerald-200">{c.stats.spd}</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Start Game / Confirm Button */}
        <button
          onClick={onClose}
          className="relative w-full overflow-hidden rounded-xl border border-amber-300/50 bg-gradient-to-r from-amber-500 via-amber-400 to-amber-500 py-3 text-sm md:text-base font-black text-slate-950 shadow-[0_0_30px_rgba(245,158,11,0.4)] hover:brightness-110 active:scale-98 transition group"
        >
          <span className="relative z-10 flex items-center justify-center gap-2">
            <Flame className="h-5 w-5 fill-slate-950" />
            {isInitialSelection ? 'Начать Приключение' : 'Подтвердить Выбор'}
          </span>
        </button>
      </div>
    </div>
  );
};

