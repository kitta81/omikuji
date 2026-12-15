import { describe, expect, it } from 'vitest';
import { addToHistory, countByGrade, drawOmikuji, formatDrawnAt, MAX_HISTORY } from './logic';
import type { FortuneGrade, OmikujiResult } from './types';

// 乱数列を順に返すスタブ。列を使い切ったら最後の値を返し続ける。
function sequenceRandom(values: number[]): () => number {
  let index = 0;
  return () => values[Math.min(index++, values.length - 1)];
}

describe('drawOmikuji', () => {
  it('乱数が0なら大吉で、メッセージと項目別運勢も先頭の候補になる', () => {
    const result = drawOmikuji(() => 0, 'id-1', 1_700_000_000_000);
    expect(result.id).toBe('id-1');
    expect(result.drawnAt).toBe(1_700_000_000_000);
    expect(result.grade).toBe('大吉');
    expect(result.message).not.toBe('');
    expect(result.categories.map((c) => c.label)).toEqual(['仕事運', '金運', '健康運', '恋愛運']);
    expect(result.categories.every((c) => c.level === '絶好調')).toBe(true);
  });

  it('重みの境界で運勢が切り替わる', () => {
    // 重み: 大吉10 中吉20 小吉20 吉25 末吉15 凶10（合計100）
    const gradeAt = (r: number) => drawOmikuji(sequenceRandom([r]), 'x', 0).grade;
    expect(gradeAt(0.0999)).toBe('大吉');
    expect(gradeAt(0.1)).toBe('中吉');
    expect(gradeAt(0.2999)).toBe('中吉');
    expect(gradeAt(0.3)).toBe('小吉');
    expect(gradeAt(0.5)).toBe('吉');
    expect(gradeAt(0.7499)).toBe('吉');
    expect(gradeAt(0.75)).toBe('末吉');
    expect(gradeAt(0.9)).toBe('凶');
    expect(gradeAt(0.9999)).toBe('凶');
  });

  it('乱数が1でも最後の候補に落ちる', () => {
    const result = drawOmikuji(() => 1, 'x', 0);
    expect(result.grade).toBe('凶');
    expect(result.categories.every((c) => c.level === '注意')).toBe(true);
  });

  it('メッセージは運勢ごとの候補から選ばれる', () => {
    const first = drawOmikuji(sequenceRandom([0, 0]), 'x', 0);
    const last = drawOmikuji(sequenceRandom([0, 0.9999]), 'x', 0);
    expect(first.grade).toBe('大吉');
    expect(last.grade).toBe('大吉');
    expect(first.message).not.toBe(last.message);
  });

  it('項目別運勢は項目ごとに独立して抽選される', () => {
    // 総合・メッセージの後は項目ごとに乱数を消費する
    const result = drawOmikuji(sequenceRandom([0, 0, 0, 0.9999, 0.5, 0.2]), 'x', 0);
    expect(result.categories.map((c) => c.level)).toEqual(['絶好調', '注意', 'まずまず', '好調']);
  });
});

describe('addToHistory', () => {
  const make = (id: string): OmikujiResult => ({
    id,
    drawnAt: 0,
    grade: '吉',
    message: 'm',
    categories: [],
  });

  it('新しい結果が先頭に入る', () => {
    const history = addToHistory([make('old')], make('new'));
    expect(history.map((h) => h.id)).toEqual(['new', 'old']);
  });

  it('上限を超えたら古いものから捨てる', () => {
    const full = Array.from({ length: MAX_HISTORY }, (_, i) => make(`id-${i}`));
    const history = addToHistory(full, make('new'));
    expect(history).toHaveLength(MAX_HISTORY);
    expect(history[0].id).toBe('new');
    expect(history[MAX_HISTORY - 1].id).toBe(`id-${MAX_HISTORY - 2}`);
  });
});

describe('formatDrawnAt', () => {
  it('日時を YYYY/MM/DD HH:mm 形式にする', () => {
    const ts = new Date(2026, 11, 15, 9, 5).getTime();
    expect(formatDrawnAt(ts)).toBe('2026/12/15 09:05');
  });
});

describe('countByGrade', () => {
  const make = (grade: FortuneGrade): OmikujiResult => ({
    id: grade,
    drawnAt: 0,
    grade,
    message: 'm',
    categories: [],
  });

  it('履歴が空なら全運勢が0回で、大吉から凶の順に並ぶ', () => {
    expect(countByGrade([])).toEqual([
      { grade: '大吉', count: 0 },
      { grade: '中吉', count: 0 },
      { grade: '小吉', count: 0 },
      { grade: '吉', count: 0 },
      { grade: '末吉', count: 0 },
      { grade: '凶', count: 0 },
    ]);
  });

  it('運勢ごとに回数を数える（0回のものも含む）', () => {
    const history = [make('大吉'), make('吉'), make('大吉'), make('凶'), make('吉'), make('吉')];
    expect(countByGrade(history)).toEqual([
      { grade: '大吉', count: 2 },
      { grade: '中吉', count: 0 },
      { grade: '小吉', count: 0 },
      { grade: '吉', count: 3 },
      { grade: '末吉', count: 0 },
      { grade: '凶', count: 1 },
    ]);
  });
});
