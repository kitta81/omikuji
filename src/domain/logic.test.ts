import { describe, expect, it } from 'vitest';
import {
  addToHistory,
  averageGradeScore,
  consecutiveDrawDays,
  countByGrade,
  countHistoryByMonth,
  countDaikichiLast30Days,
  countByGradeForMonth,
  countByGradeForYear,
  daikichiStreak,
  drawOmikuji,
  formatDrawnAt,
  filterHistoryByGrade,
  formatHistoryAsCsv,
  formatHistoryForCopy,
  formatResultForCopy,
  gradeRates,
  lastDaikichiAt,
  oldestHistoryAt,
  latestDrawnAtByGrade,
  MAX_HISTORY,
  maxGradeScore,
  minGradeScore,
  medianGradeScore,
  recentFortuneTrend,
} from './logic';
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

describe('countByGradeForMonth', () => {
  const now = new Date(2026, 11, 17, 12, 0).getTime();
  const make = (id: string, drawnAt: number, grade: FortuneGrade): OmikujiResult => ({
    id,
    drawnAt,
    grade,
    message: 'm',
    categories: [],
  });

  it('今月分だけを運勢ごとに集計し、合計も返す', () => {
    const history = [
      make('a', new Date(2026, 11, 1, 9, 0).getTime(), '大吉'),
      make('b', new Date(2026, 11, 17, 11, 0).getTime(), '大吉'),
      make('c', new Date(2026, 11, 10, 9, 0).getTime(), '凶'),
      make('d', new Date(2026, 10, 30, 23, 59).getTime(), '大吉'),
      make('e', new Date(2025, 11, 17, 9, 0).getTime(), '吉'),
    ];
    expect(countByGradeForMonth(history, now)).toEqual({
      total: 3,
      counts: [
        { grade: '大吉', count: 2 },
        { grade: '中吉', count: 0 },
        { grade: '小吉', count: 0 },
        { grade: '吉', count: 0 },
        { grade: '末吉', count: 0 },
        { grade: '凶', count: 1 },
      ],
    });
  });

  it('未来日時の履歴は今月の集計に入れない', () => {
    const history = [make('future', new Date(2026, 11, 20, 9, 0).getTime(), '大吉')];
    expect(countByGradeForMonth(history, now).total).toBe(0);
  });

  it('履歴が空なら合計0で全運勢が0回になる', () => {
    const result = countByGradeForMonth([], now);
    expect(result.total).toBe(0);
    expect(result.counts.every(({ count }) => count === 0)).toBe(true);
    expect(result.counts).toHaveLength(6);
  });
});

describe('recentFortuneTrend', () => {
  const now = new Date(2026, 11, 17, 12, 0).getTime();
  const make = (id: string, drawnAt: number, grade: FortuneGrade): OmikujiResult => ({
    id,
    drawnAt,
    grade,
    message: 'm',
    categories: [],
  });
  const at = (day: number, hour = 10) => new Date(2026, 11, day, hour, 0).getTime();

  it('履歴が空でも今日を含む直近7日分を古い順に返し、全て未実施になる', () => {
    expect(recentFortuneTrend([], now)).toEqual([
      { label: '12/11', grade: null },
      { label: '12/12', grade: null },
      { label: '12/13', grade: null },
      { label: '12/14', grade: null },
      { label: '12/15', grade: null },
      { label: '12/16', grade: null },
      { label: '12/17', grade: null },
    ]);
  });

  it('同じ日に複数回引いた場合は、その日の最新1件だけを使う', () => {
    const history = [
      make('today-early', at(17, 9), '凶'),
      make('today-latest', at(17, 15), '大吉'),
      make('today-middle', at(17, 12), '吉'),
    ];
    const trend = recentFortuneTrend(history, now);
    expect(trend[6]).toEqual({ label: '12/17', grade: '大吉' });
    expect(trend.slice(0, 6).every((day) => day.grade === null)).toBe(true);
  });

  it('同時刻に引いた同日の結果は、履歴でより新しい位置にあるものを使う', () => {
    const history = [make('newer', at(17, 10), '中吉'), make('older', at(17, 10), '凶')];
    expect(recentFortuneTrend(history, now)[6].grade).toBe('中吉');
  });

  it('6日前は含み、7日前と未来の日付は対象外にする', () => {
    const history = [
      make('future', at(18), '大吉'),
      make('today', at(17), '吉'),
      make('six-days-ago', at(11), '小吉'),
      make('seven-days-ago', at(10), '凶'),
    ];
    expect(recentFortuneTrend(history, now).map((day) => day.grade)).toEqual([
      '小吉',
      null,
      null,
      null,
      null,
      null,
      '吉',
    ]);
  });

  it('履歴が7日未満でも、引いた日だけに運勢が入る', () => {
    const history = [make('today', at(17), '末吉'), make('two-days-ago', at(15), '中吉')];
    expect(recentFortuneTrend(history, now).map((day) => day.grade)).toEqual([
      null,
      null,
      null,
      null,
      '中吉',
      null,
      '末吉',
    ]);
  });
});

describe('formatResultForCopy', () => {
  it('日時・運勢・メッセージ・項目別運勢を貼り付け用テキストにする', () => {
    const result: OmikujiResult = {
      id: 'id-1',
      drawnAt: new Date(2026, 11, 18, 7, 5).getTime(),
      grade: '大吉',
      message: '追い風が吹いている。新しい一歩に最適な日',
      categories: [
        { label: '仕事運', level: '絶好調' },
        { label: '金運', level: '好調' },
        { label: '健康運', level: 'まずまず' },
        { label: '恋愛運', level: 'やや注意' },
      ],
    };
    expect(formatResultForCopy(result)).toBe(
      [
        'おみくじ（2026/12/18 07:05）',
        '運勢: 大吉',
        '追い風が吹いている。新しい一歩に最適な日',
        '仕事運: 絶好調',
        '金運: 好調',
        '健康運: まずまず',
        '恋愛運: やや注意',
      ].join('\n'),
    );
  });
});

describe('formatHistoryForCopy', () => {
  const result = (id: string, drawnAt: number, grade: FortuneGrade): OmikujiResult => ({
    id,
    drawnAt,
    grade,
    message: `${grade}のメッセージ`,
    categories: [{ label: '仕事運', level: '好調' }],
  });

  it('見出しと各結果を新しい順に空行区切りで並べる', () => {
    const history = [
      result('id-2', new Date(2026, 11, 19, 8, 0).getTime(), '吉'),
      result('id-1', new Date(2026, 11, 18, 7, 5).getTime(), '大吉'),
    ];
    expect(formatHistoryForCopy(history)).toBe(
      [
        'おみくじ履歴（2件）',
        '',
        'おみくじ（2026/12/19 08:00）',
        '運勢: 吉',
        '吉のメッセージ',
        '仕事運: 好調',
        '',
        'おみくじ（2026/12/18 07:05）',
        '運勢: 大吉',
        '大吉のメッセージ',
        '仕事運: 好調',
      ].join('\n'),
    );
  });

  it('履歴が空なら見出しだけを返す', () => {
    expect(formatHistoryForCopy([])).toBe('おみくじ履歴（0件）');
  });
});

describe('countByGradeForYear', () => {
  const now = new Date(2026, 11, 17, 12, 0).getTime();
  const make = (id: string, drawnAt: number, grade: FortuneGrade): OmikujiResult => ({
    id,
    drawnAt,
    grade,
    message: 'm',
    categories: [],
  });

  it('今年分だけを運勢ごとに集計し、合計も返す', () => {
    const history = [
      make('a', new Date(2026, 0, 1, 9, 0).getTime(), '大吉'),
      make('b', new Date(2026, 11, 17, 11, 0).getTime(), '大吉'),
      make('c', new Date(2026, 5, 10, 9, 0).getTime(), '凶'),
      make('d', new Date(2025, 11, 31, 23, 59).getTime(), '大吉'),
    ];
    expect(countByGradeForYear(history, now)).toEqual({
      total: 3,
      counts: [
        { grade: '大吉', count: 2 },
        { grade: '中吉', count: 0 },
        { grade: '小吉', count: 0 },
        { grade: '吉', count: 0 },
        { grade: '末吉', count: 0 },
        { grade: '凶', count: 1 },
      ],
    });
  });

  it('未来日時の履歴は今年の集計に入れない', () => {
    const history = [make('future', new Date(2026, 11, 20, 9, 0).getTime(), '大吉')];
    expect(countByGradeForYear(history, now).total).toBe(0);
  });

  it('履歴が空なら合計0で全運勢が0回になる', () => {
    const result = countByGradeForYear([], now);
    expect(result.total).toBe(0);
    expect(result.counts.every(({ count }) => count === 0)).toBe(true);
    expect(result.counts).toHaveLength(6);
  });
});

describe('daikichiStreak', () => {
  const make = (grade: FortuneGrade): OmikujiResult => ({
    id: grade,
    drawnAt: 0,
    grade,
    message: 'm',
    categories: [],
  });
  // 履歴は新しい順
  const historyOf = (grades: FortuneGrade[]) => grades.map(make);

  it('直近から続く大吉の連続と最長記録を返す', () => {
    expect(daikichiStreak(historyOf(['大吉', '大吉', '吉', '大吉', '大吉', '大吉']))).toEqual({
      current: 2,
      longest: 3,
    });
  });

  it('直近が大吉でなければ現在の連続は0で、最長記録は残る', () => {
    expect(daikichiStreak(historyOf(['吉', '大吉', '大吉']))).toEqual({
      current: 0,
      longest: 2,
    });
  });

  it('大吉が一度もなければどちらも0になる', () => {
    expect(daikichiStreak(historyOf(['吉', '凶']))).toEqual({ current: 0, longest: 0 });
    expect(daikichiStreak([])).toEqual({ current: 0, longest: 0 });
  });

  it('全て大吉なら現在の連続と最長記録が一致する', () => {
    expect(daikichiStreak(historyOf(['大吉', '大吉', '大吉']))).toEqual({
      current: 3,
      longest: 3,
    });
  });
});

describe('gradeRates', () => {
  const make = (grade: FortuneGrade): OmikujiResult => ({
    id: grade,
    drawnAt: 0,
    grade,
    message: 'm',
    categories: [],
  });

  it('履歴が空なら全運勢が0回・0.0%で、大吉から凶の順に並ぶ', () => {
    expect(gradeRates([])).toEqual([
      { grade: '大吉', count: 0, rate: 0 },
      { grade: '中吉', count: 0, rate: 0 },
      { grade: '小吉', count: 0, rate: 0 },
      { grade: '吉', count: 0, rate: 0 },
      { grade: '末吉', count: 0, rate: 0 },
      { grade: '凶', count: 0, rate: 0 },
    ]);
  });

  it('出現率を履歴総数に対する割合で小数第1位まで返す', () => {
    const history = [make('大吉'), make('吉'), make('大吉'), make('凶'), make('吉'), make('吉')];
    expect(gradeRates(history)).toEqual([
      { grade: '大吉', count: 2, rate: 33.3 },
      { grade: '中吉', count: 0, rate: 0 },
      { grade: '小吉', count: 0, rate: 0 },
      { grade: '吉', count: 3, rate: 50 },
      { grade: '末吉', count: 0, rate: 0 },
      { grade: '凶', count: 1, rate: 16.7 },
    ]);
  });
});

describe('lastDaikichiAt', () => {
  const make = (id: string, drawnAt: number, grade: FortuneGrade): OmikujiResult => ({
    id,
    drawnAt,
    grade,
    message: 'm',
    categories: [],
  });

  it('大吉が複数あるとき最新の日時を返す', () => {
    const history = [
      make('a', new Date(2026, 11, 20, 9, 0).getTime(), '吉'),
      make('b', new Date(2026, 11, 18, 9, 0).getTime(), '大吉'),
      make('c', new Date(2026, 11, 10, 9, 0).getTime(), '大吉'),
    ];
    expect(lastDaikichiAt(history)).toBe(new Date(2026, 11, 18, 9, 0).getTime());
  });

  it('履歴の並びによらず最も新しい大吉を選ぶ', () => {
    const history = [
      make('old', new Date(2026, 11, 10, 9, 0).getTime(), '大吉'),
      make('new', new Date(2026, 11, 19, 9, 0).getTime(), '大吉'),
    ];
    expect(lastDaikichiAt(history)).toBe(new Date(2026, 11, 19, 9, 0).getTime());
  });

  it('大吉がない・履歴が空ならnullを返す', () => {
    expect(lastDaikichiAt([make('a', 0, '吉')])).toBeNull();
    expect(lastDaikichiAt([])).toBeNull();
  });
});

describe('filterHistoryByGrade（履歴の運勢別絞り込み）', () => {
  const make = (id: string, grade: FortuneGrade): OmikujiResult => ({
    id,
    drawnAt: 0,
    grade,
    message: 'm',
    categories: [],
  });
  const history = [make('1', '大吉'), make('2', '吉'), make('3', '大吉'), make('4', '凶')];

  it('指定した運勢の履歴だけを元の並び順で返す', () => {
    expect(filterHistoryByGrade(history, '大吉').map((r) => r.id)).toEqual(['1', '3']);
    expect(filterHistoryByGrade(history, '凶').map((r) => r.id)).toEqual(['4']);
  });

  it('運勢が null（すべて）なら全件を返す', () => {
    expect(filterHistoryByGrade(history, null)).toEqual(history);
  });

  it('該当がなければ空配列を返す', () => {
    expect(filterHistoryByGrade(history, '中吉')).toEqual([]);
    expect(filterHistoryByGrade([], '大吉')).toEqual([]);
  });
});

describe('countDaikichiLast30Days（直近30日間の大吉回数）', () => {
  const now = new Date(2026, 11, 25, 12, 0).getTime();
  const make = (id: string, drawnAt: number, grade: FortuneGrade): OmikujiResult => ({
    id,
    drawnAt,
    grade,
    message: 'm',
    categories: [],
  });
  const daysAgo = (days: number, hour = 10) => {
    const date = new Date(now);
    date.setDate(date.getDate() - days);
    date.setHours(hour, 0, 0, 0);
    return date.getTime();
  };

  it('今日を含む直近30日間（29日前〜今日）の大吉だけを数える', () => {
    const history = [
      make('today', daysAgo(0), '大吉'),
      make('29-days-ago', daysAgo(29), '大吉'),
      make('30-days-ago', daysAgo(30), '大吉'),
      make('recent-kichi', daysAgo(1), '吉'),
    ];
    expect(countDaikichiLast30Days(history, now)).toBe(2);
  });

  it('未来日時の大吉は数えない', () => {
    const history = [make('future', daysAgo(-1), '大吉'), make('today', daysAgo(0), '大吉')];
    expect(countDaikichiLast30Days(history, now)).toBe(1);
  });

  it('履歴が空・大吉がなければ0になる', () => {
    expect(countDaikichiLast30Days([], now)).toBe(0);
    expect(countDaikichiLast30Days([make('a', daysAgo(0), '凶')], now)).toBe(0);
  });
});

describe('latestDrawnAtByGrade（運勢ごとの直近出現日）', () => {
  const make = (id: string, drawnAt: number, grade: FortuneGrade): OmikujiResult => ({
    id,
    drawnAt,
    grade,
    message: 'm',
    categories: [],
  });

  it('大吉から凶の順に、各運勢の最も新しい日時を返す', () => {
    const history = [
      make('a', new Date(2026, 11, 10, 9, 0).getTime(), '大吉'),
      make('b', new Date(2026, 11, 20, 9, 0).getTime(), '吉'),
      make('c', new Date(2026, 11, 18, 9, 0).getTime(), '大吉'),
    ];
    expect(latestDrawnAtByGrade(history)).toEqual([
      { grade: '大吉', drawnAt: new Date(2026, 11, 18, 9, 0).getTime() },
      { grade: '中吉', drawnAt: null },
      { grade: '小吉', drawnAt: null },
      { grade: '吉', drawnAt: new Date(2026, 11, 20, 9, 0).getTime() },
      { grade: '末吉', drawnAt: null },
      { grade: '凶', drawnAt: null },
    ]);
  });

  it('履歴が空なら全運勢がnullになる', () => {
    expect(latestDrawnAtByGrade([]).every((entry) => entry.drawnAt === null)).toBe(true);
    expect(latestDrawnAtByGrade([])).toHaveLength(6);
  });
});

describe('formatHistoryAsCsv（履歴のCSVコピー）', () => {
  const make = (overrides: Partial<OmikujiResult>): OmikujiResult => ({
    id: 'x',
    drawnAt: new Date(2026, 11, 20, 9, 5).getTime(),
    grade: '大吉',
    message: '良い日',
    categories: [
      { label: '仕事運', level: '絶好調' },
      { label: '金運', level: '好調' },
      { label: '健康運', level: 'まずまず' },
      { label: '恋愛運', level: 'やや注意' },
    ],
    ...overrides,
  });

  it('ヘッダー行と履歴全件を新しい順にCSVにする', () => {
    const history = [
      make({ id: 'new' }),
      make({ id: 'old', drawnAt: new Date(2026, 11, 19, 8, 0).getTime(), grade: '凶' }),
    ];
    expect(formatHistoryAsCsv(history)).toBe(
      [
        '日時,運勢,メッセージ,仕事運,金運,健康運,恋愛運',
        '2026/12/20 09:05,大吉,良い日,絶好調,好調,まずまず,やや注意',
        '2026/12/19 08:00,凶,良い日,絶好調,好調,まずまず,やや注意',
      ].join('\n'),
    );
  });

  it('カンマ・ダブルクォート・改行を含む値はクォートして二重化する', () => {
    const history = [make({ message: 'a,b"c\nd' })];
    expect(formatHistoryAsCsv(history).split('\n')[1]).toBe('2026/12/20 09:05,大吉,"a,b""c');
    expect(formatHistoryAsCsv(history)).toContain('"a,b""c\nd"');
  });

  it('項目が欠けている場合は空セルにし、履歴が空ならヘッダーだけを返す', () => {
    expect(formatHistoryAsCsv([make({ categories: [] })]).split('\n')[1]).toBe(
      '2026/12/20 09:05,大吉,良い日,,,,',
    );
    expect(formatHistoryAsCsv([])).toBe('日時,運勢,メッセージ,仕事運,金運,健康運,恋愛運');
  });
});

describe('averageGradeScore（運勢スコアの平均）', () => {
  const make = (id: string, grade: FortuneGrade): OmikujiResult => ({
    id,
    drawnAt: 0,
    grade,
    message: 'm',
    categories: [],
  });

  it('大吉6点〜凶1点の平均を小数第1位に丸めて返す', () => {
    // 大吉6・吉3・凶1 → 10/3 = 3.333... → 3.3
    expect(averageGradeScore([make('1', '大吉'), make('2', '吉'), make('3', '凶')])).toBe(3.3);
    // 中吉5・小吉4 → 4.5
    expect(averageGradeScore([make('1', '中吉'), make('2', '小吉')])).toBe(4.5);
    expect(averageGradeScore([make('1', '末吉')])).toBe(2);
  });

  it('履歴が空ならnullを返す', () => {
    expect(averageGradeScore([])).toBeNull();
  });
});

describe('medianGradeScore（運勢スコアの中央値）', () => {
  const make = (id: string, grade: FortuneGrade): OmikujiResult => ({
    id,
    drawnAt: 0,
    grade,
    message: 'm',
    categories: [],
  });

  it('奇数件では昇順の中央の値を返す', () => {
    // 大吉6・吉3・凶1 → 昇順 1,3,6 → 3
    expect(medianGradeScore([make('1', '大吉'), make('2', '吉'), make('3', '凶')])).toBe(3);
    expect(medianGradeScore([make('1', '末吉')])).toBe(2);
  });

  it('偶数件では中央2値の平均を返す', () => {
    // 中吉5・小吉4 → 4.5
    expect(medianGradeScore([make('1', '中吉'), make('2', '小吉')])).toBe(4.5);
    // 大吉6・大吉6・凶1・凶1 → 昇順 1,1,6,6 → 3.5
    expect(
      medianGradeScore([make('1', '大吉'), make('2', '大吉'), make('3', '凶'), make('4', '凶')]),
    ).toBe(3.5);
  });

  it('履歴が空ならnullを返す', () => {
    expect(medianGradeScore([])).toBeNull();
  });
});

describe('maxGradeScore（運勢スコアの最大値）', () => {
  const make = (id: string, grade: FortuneGrade): OmikujiResult => ({
    id,
    drawnAt: 0,
    grade,
    message: 'm',
    categories: [],
  });

  it('履歴全体の最大スコアを返す', () => {
    expect(maxGradeScore([make('1', '吉'), make('2', '大吉'), make('3', '凶')])).toBe(6);
    expect(maxGradeScore([make('1', '末吉'), make('2', '凶')])).toBe(2);
    expect(maxGradeScore([make('1', '中吉')])).toBe(5);
  });

  it('履歴が空ならnullを返す', () => {
    expect(maxGradeScore([])).toBeNull();
  });
});

describe('minGradeScore（運勢スコアの最小値）', () => {
  const make = (id: string, grade: FortuneGrade): OmikujiResult => ({
    id,
    drawnAt: 0,
    grade,
    message: 'm',
    categories: [],
  });

  it('履歴全体の最小スコアを返す', () => {
    expect(minGradeScore([make('1', '吉'), make('2', '大吉'), make('3', '凶')])).toBe(1);
    expect(minGradeScore([make('1', '末吉'), make('2', '小吉')])).toBe(2);
    expect(minGradeScore([make('1', '中吉')])).toBe(5);
  });

  it('履歴が空ならnullを返す', () => {
    expect(minGradeScore([])).toBeNull();
  });
});

describe('consecutiveDrawDays（連続で引いた日数）', () => {
  const now = new Date(2026, 11, 27, 12, 0).getTime();
  const make = (id: string, drawnAt: number): OmikujiResult => ({
    id,
    drawnAt,
    grade: '吉',
    message: 'm',
    categories: [],
  });
  const at = (day: number, hour = 9) => new Date(2026, 11, day, hour, 0).getTime();

  it('今日から遡って連続した日数を数え、同日の複数回は1日とする', () => {
    const history = [
      make('1', at(27, 10)),
      make('2', at(27, 8)),
      make('3', at(26)),
      make('4', at(25)),
      make('5', at(23)),
    ];
    expect(consecutiveDrawDays(history, now)).toBe(3);
  });

  it('今日引いていなくても昨日までの連続を現在の連続とする', () => {
    expect(consecutiveDrawDays([make('1', at(26)), make('2', at(25))], now)).toBe(2);
  });

  it('最後に引いたのが2日以上前なら0を返す', () => {
    expect(consecutiveDrawDays([make('1', at(25)), make('2', at(24))], now)).toBe(0);
    expect(consecutiveDrawDays([], now)).toBe(0);
  });

  it('未来日時の履歴は含めない', () => {
    const history = [make('future', at(28)), make('1', at(27)), make('2', at(26))];
    expect(consecutiveDrawDays(history, now)).toBe(2);
  });

  it('月をまたいでも連続として数える', () => {
    const jan1 = new Date(2027, 0, 1, 12, 0).getTime();
    const history = [
      make('1', new Date(2027, 0, 1, 9, 0).getTime()),
      make('2', new Date(2026, 11, 31, 9, 0).getTime()),
      make('3', new Date(2026, 11, 30, 9, 0).getTime()),
    ];
    expect(consecutiveDrawDays(history, jan1)).toBe(3);
  });
});

describe('countHistoryByMonth（履歴の月別件数）', () => {
  const now = new Date(2026, 11, 27, 12, 0).getTime();
  const make = (id: string, drawnAt: number): OmikujiResult => ({
    id,
    drawnAt,
    grade: '吉',
    message: 'm',
    categories: [],
  });
  const at = (year: number, month: number, day: number) =>
    new Date(year, month - 1, day, 9, 0).getTime();

  it('月ごとに件数を集計し、新しい月順に返す', () => {
    const history = [
      make('1', at(2026, 12, 20)),
      make('2', at(2026, 12, 1)),
      make('3', at(2026, 11, 15)),
      make('4', at(2025, 12, 31)),
    ];
    expect(countHistoryByMonth(history, now)).toEqual([
      { label: '2026/12', count: 2 },
      { label: '2026/11', count: 1 },
      { label: '2025/12', count: 1 },
    ]);
  });

  it('未来日時の履歴は含めない', () => {
    const history = [make('future', at(2027, 1, 1)), make('1', at(2026, 12, 27))];
    expect(countHistoryByMonth(history, now)).toEqual([{ label: '2026/12', count: 1 }]);
    expect(countHistoryByMonth([make('future', at(2027, 1, 1))], now)).toEqual([]);
  });

  it('履歴が空なら空配列を返す', () => {
    expect(countHistoryByMonth([], now)).toEqual([]);
  });
});

describe('oldestHistoryAt（履歴の最古日）', () => {
  const now = new Date(2026, 11, 27, 12, 0).getTime();
  const make = (id: string, drawnAt: number): OmikujiResult => ({
    id,
    drawnAt,
    grade: '吉',
    message: 'm',
    categories: [],
  });
  it('並び順に依存せず最も古い日時を返す', () => {
    const history = [
      make('1', new Date(2026, 11, 20, 9, 0).getTime()),
      make('2', new Date(2026, 10, 15, 9, 0).getTime()),
      make('3', new Date(2026, 11, 1, 9, 0).getTime()),
    ];
    expect(oldestHistoryAt(history, now)).toBe(new Date(2026, 10, 15, 9, 0).getTime());
  });
  it('未来日時の履歴は含めず、未来だけ・空なら null', () => {
    const future = make('f', new Date(2027, 0, 1, 9, 0).getTime());
    const past = make('p', new Date(2026, 11, 20, 9, 0).getTime());
    expect(oldestHistoryAt([future, past], now)).toBe(past.drawnAt);
    expect(oldestHistoryAt([future], now)).toBeNull();
    expect(oldestHistoryAt([], now)).toBeNull();
  });
});
