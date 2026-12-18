import { Badge } from '@mantine/core';
import { useReducedMotion } from '@mantine/hooks';
import { useEffect, useRef } from 'react';

// 紙吹雪の破片。乱数を使わず固定配置にし、表示のたびに同じ見た目にする。
const PIECE_COLORS = [
  'var(--mantine-color-red-5)',
  'var(--mantine-color-yellow-5)',
  'var(--mantine-color-orange-5)',
  'var(--mantine-color-pink-5)',
  'var(--mantine-color-teal-5)',
];

const PIECES = Array.from({ length: 24 }, (_, index) => ({
  left: `${(index * 41) % 100}%`,
  color: PIECE_COLORS[index % PIECE_COLORS.length],
  delay: (index % 6) * 90,
  duration: 1600 + (index % 5) * 150,
  round: index % 3 === 0,
}));

// 大吉のときだけ出す特別演出。お祝い表示と紙吹雪風の装飾で構成する。
// prefers-reduced-motion: reduce の環境ではアニメーションせず、静的表示のみにする。
export function DaikichiCelebration() {
  // 初回描画から判定できるよう、effect ではなく初期値で matchMedia を読む
  const reducedMotion = useReducedMotion(false, { getInitialValueInEffect: false });
  const decorationRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (reducedMotion || !decorationRef.current) return undefined;
    const animations = Array.from(decorationRef.current.children).flatMap((piece, index) => {
      const config = PIECES[index];
      return typeof piece.animate === 'function' && config
        ? [
            piece.animate(
              [
                { transform: 'translateY(0) rotate(0deg)', opacity: 1 },
                { transform: 'translateY(240px) rotate(540deg)', opacity: 0 },
              ],
              {
                duration: config.duration,
                delay: config.delay,
                easing: 'cubic-bezier(0.2, 0.6, 0.4, 1)',
                fill: 'forwards',
              },
            ),
          ]
        : [];
    });
    return () => animations.forEach((animation) => animation.cancel());
  }, [reducedMotion]);

  return (
    <>
      <Badge color="red" variant="filled" size="lg">
        大吉です！おめでとうございます
      </Badge>
      <span
        ref={decorationRef}
        data-daikichi-celebration
        aria-hidden="true"
        style={{
          position: 'absolute',
          inset: 0,
          overflow: 'hidden',
          pointerEvents: 'none',
        }}
      >
        {PIECES.map((piece, index) => (
          <span
            key={index}
            style={{
              position: 'absolute',
              top: 8,
              left: piece.left,
              width: 8,
              height: 12,
              borderRadius: piece.round ? '50%' : 2,
              backgroundColor: piece.color,
            }}
          />
        ))}
      </span>
    </>
  );
}
