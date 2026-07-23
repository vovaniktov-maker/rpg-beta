import React from 'react';
import { X, ShieldAlert, Navigation, Eye, Package, Skull, Crosshair } from 'lucide-react';

interface GameControlsHelpProps {
  isOpen: boolean;
  onClose: () => void;
}

export const GameControlsHelp: React.FC<GameControlsHelpProps> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-xl font-sans">
      <div className="relative flex w-full max-w-2xl flex-col rounded-3xl border border-white/20 bg-slate-900/90 p-4 md:p-5 shadow-[0_8px_32px_0_rgba(0,0,0,0.5)] backdrop-blur-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 pb-3 mb-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-400/20 text-xl border border-emerald-300/30">
              🕹️
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-100">Управление и Искусственный Интеллект</h2>
              <p className="text-[11px] text-slate-300">Справка по механикам игры Ночные Руины</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-xl border border-white/10 bg-white/10 p-1.5 text-slate-300 hover:bg-white/20 hover:text-white transition"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-2.5 text-[11px] text-slate-200">
          {/* Controls Box */}
          <div className="rounded-2xl border border-white/10 bg-white/5 p-3 backdrop-blur-md">
            <h3 className="mb-2 font-bold text-amber-300 uppercase tracking-wider flex items-center gap-1.5 text-[11px]">
              <Navigation className="h-3.5 w-3.5 text-amber-300" />
              🎮 Клавиши Управления
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <div className="flex items-center gap-2 rounded-xl bg-white/5 p-1.5 border border-white/10">
                <kbd className="rounded bg-white/10 px-1.5 py-0.5 font-mono font-bold text-amber-300 border border-white/15 text-[10px]">
                  WASD
                </kbd>
                <span>Движение персонажа</span>
              </div>
              <div className="flex items-center gap-2 rounded-xl bg-white/5 p-1.5 border border-white/10">
                <kbd className="rounded bg-white/10 px-1.5 py-0.5 font-mono font-bold text-amber-300 border border-white/15 text-[10px]">
                  ЛКМ
                </kbd>
                <span>Атака / Навык по курсору</span>
              </div>
              <div className="flex items-center gap-2 rounded-xl bg-white/5 p-1.5 border border-white/10">
                <kbd className="rounded bg-white/10 px-1.5 py-0.5 font-mono font-bold text-amber-300 border border-white/15 text-[10px]">
                  1-4
                </kbd>
                <span>Навыки с панели</span>
              </div>
              <div className="flex items-center gap-2 rounded-xl bg-white/5 p-1.5 border border-white/10">
                <kbd className="rounded bg-white/10 px-1.5 py-0.5 font-mono font-bold text-amber-300 border border-white/15 text-[10px]">
                  K
                </kbd>
                <span>Древо навыков и прокачка</span>
              </div>
              <div className="flex items-center gap-2 rounded-xl bg-white/5 p-1.5 border border-white/10">
                <kbd className="rounded bg-white/10 px-1.5 py-0.5 font-mono font-bold text-amber-300 border border-white/15 text-[10px]">
                  E / I
                </kbd>
                <span>Подбор лута / Инвентарь</span>
              </div>
              <div className="flex items-center gap-2 rounded-xl bg-white/5 p-1.5 border border-white/10">
                <kbd className="rounded bg-white/10 px-1.5 py-0.5 font-mono font-bold text-amber-300 border border-white/15 text-[10px]">
                  B
                </kbd>
                <span>Магазин лутбоксов</span>
              </div>
              <div className="flex items-center gap-2 rounded-xl bg-white/5 p-1.5 border border-white/10">
                <kbd className="rounded bg-white/10 px-1.5 py-0.5 font-mono font-bold text-amber-300 border border-white/15 text-[10px]">
                  M
                </kbd>
                <span>Карта исследованного мира</span>
              </div>
            </div>
          </div>

          {/* AI State Machine Box */}
          <div className="rounded-2xl border border-white/10 bg-white/5 p-3 backdrop-blur-md">
            <h3 className="mb-1.5 font-bold text-emerald-300 uppercase tracking-wider flex items-center gap-1.5 text-[11px]">
              <ShieldAlert className="h-3.5 w-3.5 text-emerald-300" />
              🐗 Нейтральный ИИ Врагов
            </h3>
            <p className="mb-2 text-slate-300 leading-tight text-[11px]">
              Враги <b>НЕ атакуют первыми</b>, пока вы не подойдете в радиус агро или не нанесёте удар.
            </p>
            <div className="grid grid-cols-5 gap-1 text-[9px] text-center font-bold">
              <div className="rounded-lg border border-white/10 bg-white/5 p-1.5 text-slate-300">
                <div className="text-slate-400 font-normal">1. Покой</div>
                <div className="text-[10px] text-slate-200 mt-0.5">IDLE</div>
              </div>
              <div className="rounded-lg border border-blue-400/20 bg-blue-500/10 p-1.5 text-blue-300">
                <div className="text-blue-300/80 font-normal">2. Патруль</div>
                <div className="text-[10px] text-blue-200 mt-0.5">PATROL</div>
              </div>
              <div className="rounded-lg border border-amber-400/20 bg-amber-500/10 p-1.5 text-amber-300">
                <div className="text-amber-300/80 font-normal">3. Тревога (?)</div>
                <div className="text-[10px] text-amber-200 mt-0.5">ALERT</div>
              </div>
              <div className="rounded-lg border border-rose-400/20 bg-rose-500/10 p-1.5 text-rose-300">
                <div className="text-rose-300/80 font-normal">4. Агро (!)</div>
                <div className="text-[10px] text-rose-200 mt-0.5">AGGRO</div>
              </div>
              <div className="rounded-lg border border-white/10 bg-white/5 p-1.5 text-slate-300">
                <div className="text-slate-400 font-normal">5. Возврат</div>
                <div className="text-[10px] text-slate-200 mt-0.5">RETURN</div>
              </div>
            </div>
          </div>

          {/* Enemies & Drops */}
          <div className="rounded-2xl border border-white/10 bg-white/5 p-3 backdrop-blur-md">
            <h3 className="mb-2 font-bold text-rose-300 uppercase tracking-wider flex items-center gap-1.5 text-[11px]">
              <Skull className="h-3.5 w-3.5 text-rose-300" />
              Типы врагов и трофеи
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <div className="rounded-xl border border-white/10 bg-white/5 p-2">
                <div className="flex items-center gap-1.5 font-bold text-amber-300 text-xs mb-0.5">
                  <span>🐗 Кабан</span>
                  <span className="text-[9px] rounded bg-rose-500/20 text-rose-300 px-1 py-0.2 border border-rose-400/30">
                    Высокий урон
                  </span>
                </div>
                <div className="text-[10px] text-slate-300">
                  Дроп: Мясо (+30 HP), Кабанья шкура (броня), Клык (оружие).
                </div>
              </div>

              <div className="rounded-xl border border-white/10 bg-white/5 p-2">
                <div className="flex items-center gap-1.5 font-bold text-emerald-300 text-xs mb-0.5">
                  <span>🧪 Слизень</span>
                  <span className="text-[9px] rounded bg-emerald-500/20 text-emerald-300 px-1 py-0.2 border border-emerald-400/30">
                    Медленный, яд
                  </span>
                </div>
                <div className="text-[10px] text-slate-300">
                  Дроп: Слизь (зелье MP), Ядовитый зуб (кинжал), Ядро (кольцо).
                </div>
              </div>
            </div>
          </div>
        </div>

        <button
          onClick={onClose}
          className="mt-3 w-full rounded-xl border border-white/10 bg-white/10 py-2.5 text-xs font-bold text-slate-100 hover:bg-white/20 transition backdrop-blur-md"
        >
          Понятно, вернуться в игру
        </button>
      </div>
    </div>
  );
};
