import React, { useState } from 'react';
import { Player, CharacterClass } from '../types';
import { SKILLS_DATABASE, SkillNode, getSkillById } from '../data/skills';
import { Sparkles, Lock, Zap, X, Plus } from 'lucide-react';

interface SkillTreeModalProps {
  isOpen: boolean;
  onClose: () => void;
  player: Player;
  onUnlockSkill: (skillId: string) => void;
  onAssignToHotbar: (skillId: string, slotIndex: number) => void;
}

export const SkillTreeModal: React.FC<SkillTreeModalProps> = ({
  isOpen,
  onClose,
  player,
  onUnlockSkill,
  onAssignToHotbar,
}) => {
  const [selectedSkillForAssign, setSelectedSkillForAssign] = useState<SkillNode | null>(null);

  if (!isOpen) return null;

  const classSkills = SKILLS_DATABASE[player.characterClass] || [];

  // Get unique branches for this class
  const branches = Array.from(new Set(classSkills.map((s) => s.branch)));

  const getRank = (skillId: string) => {
    return (player.skillLevels && player.skillLevels[skillId]) || (player.unlockedSkills.includes(skillId) ? 1 : 0);
  };

  const canUpgrade = (skill: SkillNode) => {
    const currentRank = getRank(skill.id);
    if (currentRank >= (skill.maxRank || 5)) return false;
    if (player.skillPoints <= 0) return false;
    if (skill.prerequisiteId && getRank(skill.prerequisiteId) < 1) return false;
    return true;
  };

  const getClassTitle = (c: CharacterClass) => {
    switch (c) {
      case 'warrior':
        return { title: 'Древо Талантов Воина', icon: '🛡️' };
      case 'mage':
        return { title: 'Древо Талантов Мага', icon: '🔮' };
      case 'rogue':
        return { title: 'Древо Талантов Разбойника', icon: '🗡️' };
    }
  };

  const classInfo = getClassTitle(player.characterClass);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-2 sm:p-4 backdrop-blur-2xl font-sans">
      <div className="relative flex w-full max-w-5xl flex-col rounded-3xl border border-white/20 bg-slate-900/95 p-3 sm:p-4 md:p-5 shadow-[0_0_60px_rgba(0,0,0,0.8)] backdrop-blur-3xl overflow-hidden">
        
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 pb-2.5 mb-2.5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-950/80 text-xl border border-white/20 shadow-inner">
              {classInfo.icon}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg md:text-xl font-extrabold text-white">{classInfo.title}</h2>
                <span className="rounded-full bg-amber-400/20 px-2 py-0.5 text-[10px] font-bold text-amber-300 border border-amber-300/30">
                  Уровень {player.level}
                </span>
              </div>
              <p className="text-[10px] text-slate-300">
                Каждый вложенный поинт в талант увеличивает его мощь на +15% (макс. 5 уровней)
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {/* Skill Points Display */}
            <div className="flex items-center gap-1.5 rounded-xl border border-amber-400/40 bg-gradient-to-r from-amber-500/20 to-amber-600/10 px-2.5 py-1 shadow-[0_0_20px_rgba(245,158,11,0.2)]">
              <Sparkles className="h-3.5 w-3.5 text-amber-400 animate-pulse" />
              <div>
                <div className="text-[8px] font-bold uppercase tracking-wider text-amber-300/80">Очки Талантов</div>
                <div className="text-sm font-black text-amber-200 leading-none">{player.skillPoints} SP</div>
              </div>
            </div>

            <button
              onClick={onClose}
              className="rounded-full border border-white/10 bg-white/5 p-1.5 text-slate-400 hover:bg-white/20 hover:text-white transition"
              title="Закрыть [K] / [Esc]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* 3 Specialization Columns Grid */}
        <div className="grid grid-cols-3 gap-2 sm:gap-3">
          {branches.map((branchName) => {
            const branchSkills = classSkills.filter((s) => s.branch === branchName);

            return (
              <div key={branchName} className="flex flex-col gap-2 rounded-2xl border border-white/10 bg-white/5 p-2 backdrop-blur-md">
                {/* Branch Header */}
                <div className="flex items-center justify-between border-b border-white/10 pb-1.5">
                  <h3 className="text-xs font-black uppercase tracking-wider text-amber-300 flex items-center gap-1">
                    <span>{branchName}</span>
                  </h3>
                  <span className="text-[9px] font-medium text-slate-400">
                    4 таланта
                  </span>
                </div>

                {/* Branch Talents */}
                <div className="flex flex-col gap-2">
                  {branchSkills.map((skill) => {
                    const currentRank = getRank(skill.id);
                    const isUnlocked = currentRank > 0;
                    const canUp = canUpgrade(skill);
                    const prereq = skill.prerequisiteId ? getSkillById(skill.prerequisiteId) : null;
                    const prereqMet = !skill.prerequisiteId || getRank(skill.prerequisiteId) >= 1;
                    const powerMult = 100 + (currentRank > 0 ? (currentRank - 1) * 15 : 0);

                    return (
                      <div
                        key={skill.id}
                        className={`relative flex flex-col justify-between rounded-xl border p-2 transition-all duration-200 ${
                          currentRank === 5
                            ? 'border-amber-400/80 bg-amber-500/15 shadow-[0_0_15px_rgba(245,158,11,0.2)]'
                            : isUnlocked
                            ? 'border-amber-400/50 bg-slate-900/80 ring-1 ring-amber-400/20'
                            : canUp
                            ? 'border-amber-300/60 bg-amber-500/10 hover:border-amber-300'
                            : 'border-white/5 bg-slate-950/40 opacity-70'
                        }`}
                      >
                        <div>
                          {/* Talent Header */}
                          <div className="flex items-start justify-between gap-1 mb-1">
                            <div className="flex items-center gap-1.5 min-w-0">
                              <div className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-sm border shadow-inner ${
                                isUnlocked
                                  ? 'bg-amber-400/20 border-amber-300/50 text-amber-200'
                                  : 'bg-slate-900 border-white/10 text-slate-400'
                              }`}>
                                {skill.icon}
                              </div>
                              <div className="min-w-0">
                                <h4 className="text-[11px] font-extrabold text-white truncate leading-tight">{skill.name}</h4>
                                <div className="flex items-center gap-1 mt-0.5">
                                  <span className={`inline-block px-1 py-0.1 rounded text-[8px] font-bold uppercase tracking-wide border ${
                                    skill.type === 'active'
                                      ? 'bg-cyan-950/80 text-cyan-300 border-cyan-500/40'
                                      : 'bg-rose-950/80 text-rose-300 border-rose-500/40'
                                  }`}>
                                    {skill.type === 'active' ? '⚡ Активный' : '❤️ Пассивный'}
                                  </span>
                                  {skill.mpCost ? (
                                    <span className="text-[8px] text-cyan-300 font-mono">
                                      {skill.mpCost} MP
                                    </span>
                                  ) : null}
                                </div>
                              </div>
                            </div>

                            {/* Rank Indicator */}
                            <div className="flex flex-col items-end shrink-0">
                              <span className="text-[10px] font-black text-amber-300 font-mono">
                                {currentRank}/5
                              </span>
                              {/* 5 Pip rank bar */}
                              <div className="flex gap-0.5 mt-0.5">
                                {[1, 2, 3, 4, 5].map((pip) => (
                                  <span
                                    key={pip}
                                    className={`h-1 w-1.5 rounded-sm ${
                                      pip <= currentRank
                                        ? 'bg-amber-400 shadow-[0_0_6px_rgba(251,191,36,0.8)]'
                                        : 'bg-slate-700'
                                    }`}
                                  />
                                ))}
                              </div>
                            </div>
                          </div>

                          {/* Description & Power */}
                          <p className="text-[9.5px] text-slate-300 leading-tight mb-1 line-clamp-2">
                            {skill.description}
                          </p>

                          {/* Power Bonus badge */}
                          <div className="flex items-center justify-between text-[8.5px] font-bold text-amber-300/90 mb-1">
                            <span>Мощь: +{powerMult}%</span>
                            {prereq && !prereqMet && (
                              <span className="text-red-400 flex items-center gap-0.5">
                                <Lock className="h-2 w-2" /> Нужен: {prereq.name}
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Actions */}
                        <div className="flex items-center gap-1 border-t border-white/10 pt-1 mt-0.5">
                          {canUp ? (
                            <button
                              onClick={() => onUnlockSkill(skill.id)}
                              className="flex-1 rounded-md border border-amber-300/60 bg-gradient-to-r from-amber-500 to-amber-600 py-0.5 text-[9.5px] font-black text-slate-950 hover:brightness-110 active:scale-98 transition flex items-center justify-center gap-0.5 shadow"
                            >
                              <Plus className="h-2.5 w-2.5" />
                              Прокачать (1 SP)
                            </button>
                          ) : currentRank === 5 ? (
                            <div className="flex-1 text-center text-[8.5px] font-extrabold text-amber-300 bg-amber-400/20 py-0.5 rounded-md border border-amber-400/30">
                              ✨ МАКС. УРОВЕНЬ
                            </div>
                          ) : !prereqMet ? (
                            <div className="flex-1 text-center text-[8.5px] font-medium text-slate-500 bg-white/5 py-0.5 rounded-md">
                              Заблокировано
                            </div>
                          ) : (
                            <div className="flex-1 text-center text-[8.5px] font-medium text-slate-500 bg-white/5 py-0.5 rounded-md">
                              Нужен 1 SP
                            </div>
                          )}

                          {isUnlocked && skill.type === 'active' && (
                            <button
                              onClick={() => setSelectedSkillForAssign(skill)}
                              className="rounded-md border border-cyan-400/40 bg-cyan-950/60 px-1.5 py-0.5 text-[8.5px] font-bold text-cyan-200 hover:bg-cyan-900/80 transition flex items-center justify-center gap-0.5 shrink-0"
                              title="Назначить на панели [1-4]"
                            >
                              <Zap className="h-2.5 w-2.5 text-cyan-400" />
                              [1-4]
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>

        {/* Hotbar Slot Assignment Popover Sub-Modal */}
        {selectedSkillForAssign && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-md">
            <div className="relative flex w-full max-w-md flex-col rounded-3xl border border-cyan-400/50 bg-slate-900/95 p-5 shadow-2xl backdrop-blur-3xl text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-cyan-500/20 text-2xl border border-cyan-400/40 mb-2">
                {selectedSkillForAssign.icon}
              </div>
              <h3 className="text-lg font-black text-white">Назначить «{selectedSkillForAssign.name}»</h3>
              <p className="text-[11px] text-slate-300 mt-0.5 mb-4">
                Выберите слот на панели быстрых клавиш (1, 2, 3 или 4):
              </p>

              <div className="grid grid-cols-4 gap-2.5 mb-4">
                {[0, 1, 2, 3].map((slotIdx) => {
                  const currentSkillId = player.hotbar[slotIdx];
                  const currentSkill = currentSkillId ? getSkillById(currentSkillId) : null;
                  const isAssignedToThis = currentSkillId === selectedSkillForAssign.id;

                  return (
                    <button
                      key={slotIdx}
                      onClick={() => {
                        onAssignToHotbar(selectedSkillForAssign.id, slotIdx);
                        setSelectedSkillForAssign(null);
                      }}
                      className={`flex flex-col items-center justify-center rounded-2xl border p-2.5 transition ${
                        isAssignedToThis
                          ? 'border-amber-400 bg-amber-400/20 text-amber-200 ring-2 ring-amber-400'
                          : 'border-white/15 bg-slate-950/80 hover:border-cyan-400 hover:bg-cyan-950/40 text-slate-200'
                      }`}
                    >
                      <span className="text-[11px] font-mono font-extrabold text-amber-400 mb-0.5">
                        [{slotIdx + 1}]
                      </span>
                      <span className="text-xl mb-0.5">
                        {currentSkill ? currentSkill.icon : '➕'}
                      </span>
                      <span className="text-[9px] font-bold truncate max-w-full">
                        {currentSkill ? currentSkill.name : 'Пусто'}
                      </span>
                    </button>
                  );
                })}
              </div>

              <button
                onClick={() => setSelectedSkillForAssign(null)}
                className="w-full rounded-xl border border-white/20 bg-white/10 py-2 text-xs font-bold text-slate-200 hover:bg-white/20 transition"
              >
                Отмена
              </button>
            </div>
          </div>
        )}

      </div>
    </div>
  );
};
