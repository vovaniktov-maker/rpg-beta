import React, { useState, useEffect, useRef } from 'react';
import { Player, Item, Rarity } from '../types';
import { LootboxConfig, WheelSlice } from './ShopModal';
import { ITEM_DATABASE, createInstancedItem, RARITY_BG, RARITY_COLOR } from '../data/items';
import {
  Sparkles,
  Coins,
  X,
  Award,
  Gift,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
  RotateCw,
} from 'lucide-react';

interface WheelOfFortuneModalProps {
  isOpen: boolean;
  box: LootboxConfig | null;
  onClose: () => void;
  onRewardWon: (reward: {
    type: 'item' | 'xp' | 'nothing';
    item?: Item;
    xpAmount?: number;
  }) => void;
}

export const WheelOfFortuneModal: React.FC<WheelOfFortuneModalProps> = ({
  isOpen,
  box,
  onClose,
  onRewardWon,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [slices, setSlices] = useState<WheelSlice[]>([]);
  const [isSpinning, setIsSpinning] = useState(false);
  const [hasSpun, setHasSpun] = useState(false);
  const [winningSliceIndex, setWinningSliceIndex] = useState<number | null>(null);
  const [wonReward, setWonReward] = useState<{
    type: 'item' | 'xp' | 'nothing';
    item?: Item;
    xpAmount?: number;
    sliceLabel?: string;
  } | null>(null);

  // Rotation animation state refs
  const currentAngleRef = useRef(0);
  const animFrameRef = useRef<number | null>(null);

  // Generate slice pool when box changes or modal opens
  useEffect(() => {
    if (!isOpen || !box) {
      setHasSpun(false);
      setIsSpinning(false);
      setWonReward(null);
      setWinningSliceIndex(null);
      currentAngleRef.current = 0;
      return;
    }

    setHasSpun(false);
    setIsSpinning(false);
    setWonReward(null);
    setWinningSliceIndex(null);
    currentAngleRef.current = 0;

    // Build slices based on Lootbox tier
    let generatedSlices: WheelSlice[] = [];

    if (box.type === 'common') {
      const gear1 = createInstancedItem(
        ITEM_DATABASE.find((i) => i.type === 'weapon') || ITEM_DATABASE[4],
        'common'
      );
      const gear2 = createInstancedItem(
        ITEM_DATABASE.find((i) => i.type === 'armor') || ITEM_DATABASE[7],
        'uncommon'
      );
      const pot = createInstancedItem(
        ITEM_DATABASE.find((i) => i.name === 'Зелье здоровья') || ITEM_DATABASE[1],
        'common'
      );

      generatedSlices = [
        {
          id: 's0',
          label: gear1.name,
          subLabel: 'Обычное',
          icon: gear1.icon,
          type: 'item',
          rarity: 'common',
          itemData: gear1,
          color: '#334155',
          textColor: '#f8fafc',
        },
        {
          id: 's1',
          label: '+100 XP',
          subLabel: 'Опыт',
          icon: '✨',
          type: 'xp',
          xpAmount: 100,
          color: '#0284c7',
          textColor: '#e0f2fe',
        },
        {
          id: 's2',
          label: gear2.name,
          subLabel: 'Необычное',
          icon: gear2.icon,
          type: 'item',
          rarity: 'uncommon',
          itemData: gear2,
          color: '#15803d',
          textColor: '#dcfce7',
        },
        {
          id: 's3',
          label: '+175 XP',
          subLabel: 'Опыт',
          icon: '✨',
          type: 'xp',
          xpAmount: 175,
          color: '#0369a1',
          textColor: '#e0f2fe',
        },
        {
          id: 's4',
          label: pot.name,
          subLabel: 'Зелье',
          icon: pot.icon,
          type: 'consumable',
          itemData: pot,
          color: '#b91c1c',
          textColor: '#fee2e2',
        },
        {
          id: 's5',
          label: 'Ничего!',
          subLabel: 'Пусто',
          icon: '💨',
          type: 'nothing',
          color: '#1e293b',
          textColor: '#94a3b8',
        },
      ];
    } else if (box.type === 'uncommon') {
      const gear1 = createInstancedItem(
        ITEM_DATABASE.find((i) => i.name.includes('Руин') || i.type === 'weapon') || ITEM_DATABASE[6],
        'uncommon'
      );
      const gear2 = createInstancedItem(
        ITEM_DATABASE.find((i) => i.type === 'armor') || ITEM_DATABASE[7],
        'rare'
      );
      const pot = createInstancedItem(
        ITEM_DATABASE.find((i) => i.name === 'Зелье маны') || ITEM_DATABASE[3],
        'uncommon'
      );

      generatedSlices = [
        {
          id: 's0',
          label: gear1.name,
          subLabel: 'Необычное',
          icon: gear1.icon,
          type: 'item',
          rarity: 'uncommon',
          itemData: gear1,
          color: '#16a34a',
          textColor: '#dcfce7',
        },
        {
          id: 's1',
          label: '+350 XP',
          subLabel: 'Опыт',
          icon: '✨',
          type: 'xp',
          xpAmount: 350,
          color: '#0284c7',
          textColor: '#e0f2fe',
        },
        {
          id: 's2',
          label: gear2.name,
          subLabel: 'Редкое',
          icon: gear2.icon,
          type: 'item',
          rarity: 'rare',
          itemData: gear2,
          color: '#1d4ed8',
          textColor: '#dbeafe',
        },
        {
          id: 's3',
          label: '+600 XP',
          subLabel: 'Опыт',
          icon: '✨',
          type: 'xp',
          xpAmount: 600,
          color: '#0369a1',
          textColor: '#e0f2fe',
        },
        {
          id: 's4',
          label: pot.name,
          subLabel: 'Зелье',
          icon: pot.icon,
          type: 'consumable',
          itemData: pot,
          color: '#7e22ce',
          textColor: '#f3e8ff',
        },
        {
          id: 's5',
          label: 'Ничего!',
          subLabel: 'Пусто',
          icon: '💨',
          type: 'nothing',
          color: '#1e293b',
          textColor: '#94a3b8',
        },
      ];
    } else {
      // Rare / Legendary Lootbox (8 Slices)
      const gear1 = createInstancedItem(
        ITEM_DATABASE.find((i) => i.name.includes('Страж') || i.type === 'weapon') || ITEM_DATABASE[10],
        'legendary'
      );
      const gear2 = createInstancedItem(
        ITEM_DATABASE.find((i) => i.name.includes('Секира') || i.type === 'weapon') || ITEM_DATABASE[11],
        'epic'
      );
      const gear3 = createInstancedItem(
        ITEM_DATABASE.find((i) => i.type === 'armor') || ITEM_DATABASE[13],
        'rare'
      );
      const pot = createInstancedItem(
        ITEM_DATABASE.find((i) => i.name === 'Зелье здоровья') || ITEM_DATABASE[1],
        'epic'
      );

      generatedSlices = [
        {
          id: 's0',
          label: gear1.name,
          subLabel: 'ЛЕГЕНДАРНОЕ',
          icon: gear1.icon,
          type: 'item',
          rarity: 'legendary',
          itemData: gear1,
          color: '#b45309',
          textColor: '#fef3c7',
        },
        {
          id: 's1',
          label: '+1200 XP',
          subLabel: 'Опыт',
          icon: '✨',
          type: 'xp',
          xpAmount: 1200,
          color: '#0284c7',
          textColor: '#e0f2fe',
        },
        {
          id: 's2',
          label: gear2.name,
          subLabel: 'Эпическое',
          icon: gear2.icon,
          type: 'item',
          rarity: 'epic',
          itemData: gear2,
          color: '#6b21a8',
          textColor: '#fae8ff',
        },
        {
          id: 's3',
          label: '+2200 XP',
          subLabel: 'Огромный Опыт',
          icon: '✨',
          type: 'xp',
          xpAmount: 2200,
          color: '#0369a1',
          textColor: '#e0f2fe',
        },
        {
          id: 's4',
          label: gear3.name,
          subLabel: 'Редкое',
          icon: gear3.icon,
          type: 'item',
          rarity: 'rare',
          itemData: gear3,
          color: '#1d4ed8',
          textColor: '#dbeafe',
        },
        {
          id: 's5',
          label: pot.name,
          subLabel: 'Зелье',
          icon: pot.icon,
          type: 'consumable',
          itemData: pot,
          color: '#be123c',
          textColor: '#ffe4e6',
        },
        {
          id: 's6',
          label: '+1500 XP',
          subLabel: 'Опыт',
          icon: '✨',
          type: 'xp',
          xpAmount: 1500,
          color: '#0284c7',
          textColor: '#e0f2fe',
        },
        {
          id: 's7',
          label: 'Ничего!',
          subLabel: 'Пусто',
          icon: '💨',
          type: 'nothing',
          color: '#1e293b',
          textColor: '#94a3b8',
        },
      ];
    }

    setSlices(generatedSlices);
  }, [isOpen, box]);

  // Draw wheel on canvas whenever currentAngle or slices update
  const drawWheel = (angle: number) => {
    const canvas = canvasRef.current;
    if (!canvas || slices.length === 0) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const width = canvas.width;
    const height = canvas.height;
    const centerX = width / 2;
    const centerY = height / 2;
    const radius = Math.min(centerX, centerY) - 16;
    const numSlices = slices.length;
    const sliceAngle = (Math.PI * 2) / numSlices;

    ctx.clearRect(0, 0, width, height);

    // Outer wheel glowing border
    ctx.save();
    ctx.beginPath();
    ctx.arc(centerX, centerY, radius + 8, 0, Math.PI * 2);
    ctx.fillStyle = box?.color || '#f59e0b';
    ctx.shadowColor = box?.color || '#f59e0b';
    ctx.shadowBlur = 18;
    ctx.fill();
    ctx.restore();

    // Dark ring frame
    ctx.beginPath();
    ctx.arc(centerX, centerY, radius + 4, 0, Math.PI * 2);
    ctx.fillStyle = '#0f172a';
    ctx.fill();

    // Render Slices
    for (let i = 0; i < numSlices; i++) {
      const slice = slices[i];
      const startAngle = angle + i * sliceAngle;
      const endAngle = startAngle + sliceAngle;

      // Slice sector arc
      ctx.beginPath();
      ctx.moveTo(centerX, centerY);
      ctx.arc(centerX, centerY, radius, startAngle, endAngle);
      ctx.closePath();
      ctx.fillStyle = slice.color;
      ctx.fill();
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2.5;
      ctx.stroke();

      // Render Label & Icon on slice center line
      const midAngle = startAngle + sliceAngle / 2;
      ctx.save();
      ctx.translate(centerX, centerY);
      ctx.rotate(midAngle);

      ctx.textAlign = 'right';
      ctx.fillStyle = slice.textColor;
      ctx.font = 'bold 12px sans-serif';

      // Draw Icon and Short Label
      const displayText = slice.label.length > 14 ? slice.label.slice(0, 13) + '…' : slice.label;
      ctx.fillText(`${slice.icon} ${displayText}`, radius - 18, 4);

      ctx.restore();
    }

    // Outer Gold Studs / Bulbs around the wheel
    for (let i = 0; i < 16; i++) {
      const studAngle = i * (Math.PI / 8);
      const sx = centerX + Math.cos(studAngle) * (radius + 4);
      const sy = centerY + Math.sin(studAngle) * (radius + 4);

      ctx.beginPath();
      ctx.arc(sx, sy, 3, 0, Math.PI * 2);
      ctx.fillStyle = i % 2 === 0 ? '#fde047' : '#ffffff';
      ctx.fill();
    }

    // Center Gold Pin / Hub
    ctx.beginPath();
    ctx.arc(centerX, centerY, 28, 0, Math.PI * 2);
    ctx.fillStyle = '#f59e0b';
    ctx.shadowColor = '#000000';
    ctx.shadowBlur = 8;
    ctx.fill();
    ctx.strokeStyle = '#fef08a';
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(centerX, centerY, 18, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#f59e0b';
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('🎰', centerX, centerY);

    // Top Pointer Arrow pointing DOWN at 12 o'clock
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(centerX - 14, centerY - radius - 12);
    ctx.lineTo(centerX + 14, centerY - radius - 12);
    ctx.lineTo(centerX, centerY - radius + 8);
    ctx.closePath();
    ctx.fillStyle = '#ef4444';
    ctx.shadowColor = '#f87171';
    ctx.shadowBlur = 10;
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
  };

  useEffect(() => {
    drawWheel(currentAngleRef.current);
  }, [slices]);

  // Start spinning the wheel
  const handleStartSpin = () => {
    if (isSpinning || hasSpun || slices.length === 0) return;

    setIsSpinning(true);
    setWonReward(null);

    // Select winning slice index based on weighted probabilities
    const numSlices = slices.length;

    // Weighted slice selection: prefer giving rewards, but keep 'nothing' at ~10%
    const weights = slices.map((s) => {
      if (s.type === 'nothing') return 10;
      if (s.type === 'item' && s.rarity === 'legendary') return 8;
      if (s.type === 'item' && s.rarity === 'epic') return 15;
      if (s.type === 'item') return 25;
      if (s.type === 'xp') return 25;
      return 15;
    });

    const totalWeight = weights.reduce((a, b) => a + b, 0);
    let rand = Math.random() * totalWeight;
    let selectedIndex = 0;
    for (let i = 0; i < numSlices; i++) {
      if (rand < weights[i]) {
        selectedIndex = i;
        break;
      }
      rand -= weights[i];
    }

    setWinningSliceIndex(selectedIndex);

    // Target calculation:
    // Pointer is at TOP (12 o'clock, which corresponds to -PI/2 in standard radians)
    // Slice angle = 2*PI / numSlices
    // To have slice index `selectedIndex` land under TOP pointer (-PI/2):
    // midAngleOfSlice = angle + selectedIndex * sliceAngle + sliceAngle / 2
    // We want midAngleOfSlice = -PI/2 (mod 2*PI) => angle = -PI/2 - (selectedIndex + 0.5)*sliceAngle
    const sliceAngle = (Math.PI * 2) / numSlices;
    const targetSliceMidRelative = selectedIndex * sliceAngle + sliceAngle / 2;
    let finalAngleMod = -Math.PI / 2 - targetSliceMidRelative;

    // Normalize finalAngleMod to [0, 2*PI)
    while (finalAngleMod < 0) finalAngleMod += Math.PI * 2;

    // Total turns: 5 to 7 full rotations
    const fullRotations = 6;
    const totalTargetAngle = currentAngleRef.current + fullRotations * Math.PI * 2 + (finalAngleMod - (currentAngleRef.current % (Math.PI * 2)));

    const startTime = performance.now();
    const duration = 4200; // 4.2 seconds spin

    const animateSpin = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / duration);

      // Smooth Cubic Ease-Out curve for realistic wheel deceleration
      const easeOut = 1 - Math.pow(1 - progress, 3.5);

      const currentAngle = currentAngleRef.current + easeOut * (totalTargetAngle - currentAngleRef.current);
      drawWheel(currentAngle);

      if (progress < 1) {
        animFrameRef.current = requestAnimationFrame(animateSpin);
      } else {
        // Spin Complete!
        currentAngleRef.current = totalTargetAngle;
        drawWheel(totalTargetAngle);
        setIsSpinning(false);
        setHasSpun(true);

        const winningSlice = slices[selectedIndex];
        let rewardObj: {
          type: 'item' | 'xp' | 'nothing';
          item?: Item;
          xpAmount?: number;
          sliceLabel?: string;
        } = {
          type: 'nothing',
          sliceLabel: winningSlice.label,
        };

        if (winningSlice.type === 'item' || winningSlice.type === 'consumable') {
          rewardObj = {
            type: 'item',
            item: winningSlice.itemData,
            sliceLabel: winningSlice.label,
          };
        } else if (winningSlice.type === 'xp') {
          rewardObj = {
            type: 'xp',
            xpAmount: winningSlice.xpAmount,
            sliceLabel: winningSlice.label,
          };
        }

        setWonReward(rewardObj);
        onRewardWon(rewardObj);
      }
    };

    animFrameRef.current = requestAnimationFrame(animateSpin);
  };

  if (!isOpen || !box) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-4 backdrop-blur-xl font-sans">
      <div className="relative flex w-full max-w-lg flex-col items-center rounded-3xl border border-amber-500/40 bg-slate-900/95 p-6 shadow-[0_0_60px_rgba(245,158,11,0.2)] backdrop-blur-2xl overflow-hidden">
        {/* Ambient Top Glow */}
        <div
          className="pointer-events-none absolute -top-20 left-1/2 -translate-x-1/2 h-40 w-80 rounded-full blur-3xl opacity-30"
          style={{ backgroundColor: box.color }}
        />

        {/* Modal Close Button */}
        {!isSpinning && (
          <button
            onClick={onClose}
            className="absolute top-4 right-4 flex h-9 w-9 items-center justify-center rounded-2xl border border-white/15 bg-white/5 text-slate-300 hover:bg-white/10 hover:text-white transition active:scale-95"
            title="Закрыть [ESC]"
          >
            <X className="h-5 w-5" />
          </button>
        )}

        {/* Header */}
        <div className="text-center mb-4">
          <div className="inline-flex items-center gap-2 rounded-full border border-amber-400/30 bg-amber-500/10 px-3 py-1 text-xs font-bold text-amber-300 mb-1">
            <span>{box.icon}</span>
            <span>{box.name}</span>
          </div>
          <h2 className="text-xl font-black text-white tracking-wide">
            Колесо Фортуны
          </h2>
        </div>

        {/* Canvas Wheel Container */}
        <div className="relative my-2 flex items-center justify-center">
          <canvas
            ref={canvasRef}
            width={320}
            height={320}
            className="rounded-full shadow-2xl block"
          />
        </div>

        {/* Action Button / Outcome Banner */}
        <div className="mt-4 w-full flex flex-col items-center">
          {!hasSpun ? (
            <button
              onClick={handleStartSpin}
              disabled={isSpinning}
              className={`flex w-full items-center justify-center gap-2 rounded-2xl py-3.5 px-6 font-black text-base shadow-xl transition-all duration-200 active:scale-95 ${
                isSpinning
                  ? 'bg-slate-800 text-slate-400 border border-slate-700 cursor-not-allowed animate-pulse'
                  : 'bg-gradient-to-r from-amber-500 via-amber-400 to-yellow-500 text-slate-950 hover:from-amber-400 hover:to-yellow-400 hover:scale-105 shadow-amber-500/30 border border-amber-300'
              }`}
            >
              <RotateCw className={`h-5 w-5 ${isSpinning ? 'animate-spin' : ''}`} />
              <span>{isSpinning ? 'ВРАЩЕНИЕ КОЛЕСА...' : 'ВРАЩАТЬ КОЛЕСО!'}</span>
            </button>
          ) : (
            wonReward && (
              <div className="w-full flex flex-col items-center rounded-2xl border border-amber-400/50 bg-slate-950/80 p-4 text-center shadow-inner animate-fade-in">
                {wonReward.type === 'item' && wonReward.item && (
                  <>
                    <div className="mb-1 flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-500/20 text-3xl border border-amber-400/40 shadow-lg animate-bounce">
                      {wonReward.item.icon}
                    </div>
                    <div className="text-xs font-bold uppercase text-amber-400 tracking-wider">
                      ВЫИГРАН ПРЕДМЕТ!
                    </div>
                    <div className="text-base font-extrabold text-white my-0.5">
                      {wonReward.item.name}
                    </div>
                    <div className="text-xs text-slate-300 font-medium mb-3">
                      {wonReward.item.description}
                    </div>
                  </>
                )}

                {wonReward.type === 'xp' && (
                  <>
                    <div className="mb-1 flex h-14 w-14 items-center justify-center rounded-2xl bg-sky-500/20 text-3xl border border-sky-400/40 shadow-lg animate-bounce">
                      ✨
                    </div>
                    <div className="text-xs font-bold uppercase text-sky-400 tracking-wider">
                      ВЫИГРАН ОПЫТ!
                    </div>
                    <div className="text-2xl font-black text-amber-300 my-0.5 font-mono">
                      +{wonReward.xpAmount} XP
                    </div>
                    <div className="text-xs text-slate-300 font-medium mb-3">
                      Опыт успешно зачислен вашему персонажу!
                    </div>
                  </>
                )}

                {wonReward.type === 'nothing' && (
                  <>
                    <div className="mb-1 flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-800 text-3xl border border-slate-700 shadow-lg">
                      💨
                    </div>
                    <div className="text-xs font-bold uppercase text-slate-400 tracking-wider">
                      СЕКТОР НИЧЕГО
                    </div>
                    <div className="text-base font-bold text-slate-200 my-0.5">
                      Увы, в этот раз не повезло!
                    </div>
                    <div className="text-xs text-slate-400 font-medium mb-3">
                      Попробуйте еще раз в следующий раз!
                    </div>
                  </>
                )}

                <button
                  onClick={onClose}
                  className="w-full rounded-xl bg-amber-500 py-2.5 px-4 font-bold text-slate-950 hover:bg-amber-400 transition"
                >
                  Забрать и Продолжить
                </button>
              </div>
            )
          )}
        </div>
      </div>
    </div>
  );
};
