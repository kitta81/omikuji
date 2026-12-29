import type { CategoryLevel, FortuneGrade, OmikujiResult } from './types';

// 履歴に残す最大件数。超えた分は古いものから捨てる。
export const MAX_HISTORY = 20;

// 総合運勢の抽選テーブル。weight の合計は100。
const GRADE_TABLE: { grade: FortuneGrade; weight: number; messages: string[] }[] = [
  {
    grade: '大吉',
    weight: 10,
    messages: [
      '願っていたことが実を結びそう。思い切って進めてみよう',
      '追い風が吹いている。新しい一歩に最適な日',
      '周りからの助けが集まる。感謝を忘れずに',
    ],
  },
  {
    grade: '中吉',
    weight: 20,
    messages: [
      '着実に進めば良い結果につながる',
      '小さな幸運が重なる日。見逃さないように',
      '計画通りに進めて問題なし。油断は禁物',
    ],
  },
  {
    grade: '小吉',
    weight: 20,
    messages: [
      'ささやかな喜びがありそう。日常を大切に',
      '焦らず一歩ずつ。確かな前進が見える',
      '身近な人との会話にヒントがある',
    ],
  },
  {
    grade: '吉',
    weight: 25,
    messages: [
      '平穏な一日。いつも通りの過ごし方が吉',
      '無理のない範囲で挑戦してみよう',
      '整理整頓で運気も整う',
    ],
  },
  {
    grade: '末吉',
    weight: 15,
    messages: [
      '今は種まきの時期。結果は後からついてくる',
      '慎重に進めれば難を避けられる',
      '待つことも大切。タイミングを見極めて',
    ],
  },
  {
    grade: '凶',
    weight: 10,
    messages: [
      '今日は無理をしない日。休息を優先しよう',
      '慎重な判断を。大きな決断は先延ばしが吉',
      '厄落としの日。身の回りを整えて運気を入れ替えよう',
    ],
  },
];

// 項目別運勢の項目と、レベルの抽選テーブル（weight の合計は100）。
const CATEGORY_LABELS = ['仕事運', '金運', '健康運', '恋愛運'];
const LEVEL_TABLE: { level: CategoryLevel; weight: number }[] = [
  { level: '絶好調', weight: 15 },
  { level: '好調', weight: 30 },
  { level: 'まずまず', weight: 30 },
  { level: 'やや注意', weight: 15 },
  { level: '注意', weight: 10 },
];

// 重み付き抽選。random は [0, 1) を返す関数を想定するが、
// 1が返っても最後の候補に落ちるようにする。
function pickWeighted<T extends { weight: number }>(table: T[], random: () => number): T {
  const total = table.reduce((sum, entry) => sum + entry.weight, 0);
  let rest = random() * total;
  for (const entry of table) {
    rest -= entry.weight;
    if (rest < 0) return entry;
  }
  return table[table.length - 1];
}

// おみくじを1回引く。乱数・ID・日時は引数で渡してテスト可能にする。
// 乱数の消費順は 総合運勢 → メッセージ → 項目別運勢（項目順）。
export function drawOmikuji(random: () => number, id: string, drawnAt: number): OmikujiResult {
  const { grade, messages } = pickWeighted(GRADE_TABLE, random);
  const message = messages[Math.min(Math.floor(random() * messages.length), messages.length - 1)];
  const categories = CATEGORY_LABELS.map((label) => ({
    label,
    level: pickWeighted(LEVEL_TABLE, random).level,
  }));
  return { id, drawnAt, grade, message, categories };
}

// 履歴の先頭に結果を追加し、上限を超えた分は古いものから捨てる。
export function addToHistory(history: OmikujiResult[], result: OmikujiResult): OmikujiResult[] {
  return [result, ...history].slice(0, MAX_HISTORY);
}

// 引いた日時を YYYY/MM/DD HH:mm 形式にする。
export function formatDrawnAt(drawnAt: number): string {
  const date = new Date(drawnAt);
  const pad = (n: number) => String(n).padStart(2, '0');
  return (
    `${date.getFullYear()}/${pad(date.getMonth() + 1)}/${pad(date.getDate())}` +
    ` ${pad(date.getHours())}:${pad(date.getMinutes())}`
  );
}

// 結果を貼り付け用のテキストにする。引いた日時を明記し、
// 過去の結果を今日の運勢と誤認させない。
export function formatResultForCopy(result: OmikujiResult): string {
  return [
    `おみくじ（${formatDrawnAt(result.drawnAt)}）`,
    `運勢: ${result.grade}`,
    result.message,
    ...result.categories.map((category) => `${category.label}: ${category.level}`),
  ].join('\n');
}

// 履歴全体（直近の結果を含む全件）を貼り付け用のテキストにする。
// 見出しに件数を明記し、各結果は formatResultForCopy の形式で
// 新しい順（履歴の並び順）に空行区切りで並べる。空なら見出しだけ。
export function formatHistoryForCopy(history: OmikujiResult[]): string {
  const heading = `おみくじ履歴（${history.length}件）`;
  if (history.length === 0) return heading;
  return [heading, ...history.map((result) => formatResultForCopy(result))].join('\n\n');
}

// 履歴全体（直近の結果を含む）を総合運勢ごとに集計する。
// 0回の運勢も含め、大吉から凶の順に返す。
export function countByGrade(history: OmikujiResult[]): { grade: FortuneGrade; count: number }[] {
  return GRADE_TABLE.map(({ grade }) => ({
    grade,
    count: history.filter((result) => result.grade === grade).length,
  }));
}

// 今月の運勢集計。total は今月引いた合計回数、counts は運勢ごとの回数。
export interface MonthlyGradeCounts {
  total: number;
  counts: { grade: FortuneGrade; count: number }[];
}

// 今月（now と同じローカル年月）に引いた履歴だけを総合運勢ごとに集計する。
// 未来日時の履歴は含めない。0回の運勢も含め、大吉から凶の順に返す。
export function countByGradeForMonth(history: OmikujiResult[], now: number): MonthlyGradeCounts {
  const current = new Date(now);
  const thisMonth = history.filter((result) => {
    if (result.drawnAt > now) return false;
    const drawn = new Date(result.drawnAt);
    return drawn.getFullYear() === current.getFullYear() && drawn.getMonth() === current.getMonth();
  });
  return { total: thisMonth.length, counts: countByGrade(thisMonth) };
}

// 今年の運勢集計。total は今年引いた合計回数、counts は運勢ごとの回数。
export interface YearlyGradeCounts {
  total: number;
  counts: { grade: FortuneGrade; count: number }[];
}

// 今年（now と同じローカル年）に引いた履歴だけを総合運勢ごとに集計する。
// 未来日時の履歴は含めない。0回の運勢も含め、大吉から凶の順に返す。
// 履歴は最大20件のため、今年分もその範囲での集計になる。
export function countByGradeForYear(history: OmikujiResult[], now: number): YearlyGradeCounts {
  const current = new Date(now);
  const thisYear = history.filter((result) => {
    if (result.drawnAt > now) return false;
    return new Date(result.drawnAt).getFullYear() === current.getFullYear();
  });
  return { total: thisYear.length, counts: countByGrade(thisYear) };
}

// 直近7日間の運勢推移の1日分。grade が null の日は引いていない。
export interface FortuneTrendDay {
  label: string;
  grade: FortuneGrade | null;
}

// 今日を含む直近7日間（6日前〜今日）を古い順に返す。
// 日付の判定は端末のローカル日付で行う。同じ日に複数回引いた場合は、
// その日の最新1件（drawnAt が最も新しいもの。同時刻の場合は履歴で
// より新しい位置にあるもの）だけを使う。7日より前と未来の日付は対象外。
// 履歴が空・7日未満でも常に7日分を返し、引いていない日は grade が null。
export function recentFortuneTrend(history: OmikujiResult[], now: number): FortuneTrendDay[] {
  // 日付キーはローカルの年月日文字列にする。深夜0時が存在しない・重複する
  // 夏時間の移行日でも、setHours で丸める方式と違って日付がずれない。
  const dateKey = (date: Date) => `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`;
  const today = new Date(now);
  const days = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(today);
    date.setDate(date.getDate() - (6 - index));
    return date;
  });
  const latestByDay = new Map<string, OmikujiResult>();
  for (const result of history) {
    const key = dateKey(new Date(result.drawnAt));
    const current = latestByDay.get(key);
    if (!current || result.drawnAt > current.drawnAt) {
      latestByDay.set(key, result);
    }
  }
  return days.map((date) => ({
    label: `${date.getMonth() + 1}/${date.getDate()}`,
    grade: latestByDay.get(dateKey(date))?.grade ?? null,
  }));
}

// 大吉の連続記録。current は直近から遡った連続回数、longest は履歴内の最長連続回数。
export interface DaikichiStreakRecord {
  current: number;
  longest: number;
}

// 履歴（新しい順）から大吉の連続記録を導出する。保存データには持たない。
// 履歴は最大20件のため、記録もその範囲での判定になる。
export function daikichiStreak(history: OmikujiResult[]): DaikichiStreakRecord {
  let current = 0;
  for (const result of history) {
    if (result.grade !== '大吉') break;
    current += 1;
  }
  let longest = 0;
  let run = 0;
  for (const result of history) {
    run = result.grade === '大吉' ? run + 1 : 0;
    longest = Math.max(longest, run);
  }
  return { current, longest };
}

// 運勢別の出現率。rate は履歴総数に対する割合（%）で小数第1位に丸める。
export interface GradeRate {
  grade: FortuneGrade;
  count: number;
  rate: number;
}

// 履歴全体（直近の結果を含む）を対象に、運勢ごとの回数と出現率を返す。
// 履歴が空なら全て0回・0.0%。0回の運勢も含め、大吉から凶の順に返す。
// 丸めのため合計が100.0%にならないことがある。保存データには持たない。
export function gradeRates(history: OmikujiResult[]): GradeRate[] {
  const total = history.length;
  return countByGrade(history).map(({ grade, count }) => ({
    grade,
    count,
    rate: total === 0 ? 0 : Math.round((count / total) * 1000) / 10,
  }));
}

// 履歴の中で最後に大吉が出た日時（epochミリ秒）。大吉がなければ null。
// 履歴の並びに依存せず、最も新しい大吉の drawnAt を返す。保存データには持たない。
// 履歴は最大20件のため、判定もその範囲になる。
export function lastDaikichiAt(history: OmikujiResult[]): number | null {
  let latest: number | null = null;
  for (const result of history) {
    if (result.grade === '大吉' && (latest === null || result.drawnAt > latest)) {
      latest = result.drawnAt;
    }
  }
  return latest;
}

// 日時を YYYY/MM/DD 形式にする（日付だけの表示用）。
export function formatDrawnDate(drawnAt: number): string {
  const date = new Date(drawnAt);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}/${pad(date.getMonth() + 1)}/${pad(date.getDate())}`;
}

// 履歴を指定した運勢で絞り込む。grade が null（すべて）なら全件を返す。
// 元の並び順（新しい順）は変えない。保存データには持たない。
export function filterHistoryByGrade(
  history: OmikujiResult[],
  grade: FortuneGrade | null,
): OmikujiResult[] {
  if (grade === null) return history;
  return history.filter((result) => result.grade === grade);
}

// 絞り込みボタンの運勢一覧（大吉から凶の順）。
export const FORTUNE_GRADES: FortuneGrade[] = GRADE_TABLE.map(({ grade }) => grade);

// 今日を含む直近30日間（29日前〜今日、ローカル日付）に引いた大吉の回数。
// 30日以上前と未来日時の履歴は含めない。履歴は最大20件のため、その範囲での集計になる。
export function countDaikichiLast30Days(history: OmikujiResult[], now: number): number {
  const start = new Date(now);
  start.setDate(start.getDate() - 29);
  start.setHours(0, 0, 0, 0);
  const startMs = start.getTime();
  return history.filter(
    (result) => result.grade === '大吉' && result.drawnAt >= startMs && result.drawnAt <= now,
  ).length;
}

// 運勢ごとの直近出現。drawnAt はその運勢が最後に出た日時（epochミリ秒）で、
// まだ出ていなければ null。
export interface LatestGradeDraw {
  grade: FortuneGrade;
  drawnAt: number | null;
}

// 履歴全体（直近の結果を含む）を対象に、運勢ごとの直近出現日時を返す。
// 履歴の並びに依存せず最も新しい日時を使い、未出現の運勢も含め
// 大吉から凶の順に返す。保存データには持たない。履歴は最大20件のため、
// 判定もその範囲になる。
export function latestDrawnAtByGrade(history: OmikujiResult[]): LatestGradeDraw[] {
  return GRADE_TABLE.map(({ grade }) => {
    const matches = history.filter((result) => result.grade === grade);
    const drawnAt = matches.length > 0 ? Math.max(...matches.map((r) => r.drawnAt)) : null;
    return { grade, drawnAt };
  });
}

// CSVの1セル分に整形する。カンマ・ダブルクォート・改行を含む値は
// ダブルクォートで囲み、値中のダブルクォートは二重化する（RFC 4180）。
function escapeCsvCell(value: string): string {
  if (!/[",\r\n]/.test(value)) return value;
  return `"${value.replace(/"/g, '""')}"`;
}

// 履歴全体（直近の結果を含む全件）をCSV形式のテキストにする。
// ヘッダーは 日時,運勢,メッセージ,仕事運,金運,健康運,恋愛運 で、
// 各行は新しい順（履歴の並び順）。項目が欠けている場合は空セルにする。
// 履歴が空ならヘッダーだけを返す。
export function formatHistoryAsCsv(history: OmikujiResult[]): string {
  const header = ['日時', '運勢', 'メッセージ', ...CATEGORY_LABELS];
  const rows = history.map((result) => [
    formatDrawnAt(result.drawnAt),
    result.grade,
    result.message,
    ...CATEGORY_LABELS.map(
      (label) => result.categories.find((category) => category.label === label)?.level ?? '',
    ),
  ]);
  return [header, ...rows].map((row) => row.map(escapeCsvCell).join(',')).join('\n');
}

// 運勢のスコア。大吉6点から凶1点まで、大吉から凶の順に1点ずつ下がる。
const GRADE_SCORES: Record<FortuneGrade, number> = {
  大吉: 6,
  中吉: 5,
  小吉: 4,
  吉: 3,
  末吉: 2,
  凶: 1,
};

// 履歴全体（直近の結果を含む）の運勢スコア平均を小数第1位に丸めて返す。
// 履歴が空なら null。保存データには持たない。履歴は最大20件のため、
// 集計もその範囲になる。
export function averageGradeScore(history: OmikujiResult[]): number | null {
  if (history.length === 0) return null;
  const total = history.reduce((sum, result) => sum + GRADE_SCORES[result.grade], 0);
  return Math.round((total / history.length) * 10) / 10;
}

// 履歴全体（直近の結果を含む）の運勢スコア中央値を返す。スコアを昇順に並べ、
// 奇数件では中央の値、偶数件では中央2値の平均。履歴が空なら null。
// 保存データには持たない。履歴は最大20件のため、集計もその範囲になる。
export function medianGradeScore(history: OmikujiResult[]): number | null {
  if (history.length === 0) return null;
  const sorted = history.map((result) => GRADE_SCORES[result.grade]).sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 1 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

// 履歴全体（直近の結果を含む）の運勢スコア最大値を返す。履歴が空なら null。
// 保存データには持たない。履歴は最大20件のため、集計もその範囲になる。
export function maxGradeScore(history: OmikujiResult[]): number | null {
  if (history.length === 0) return null;
  return Math.max(...history.map((result) => GRADE_SCORES[result.grade]));
}

// 履歴全体（直近の結果を含む）の運勢スコア最小値を返す。履歴が空なら null。
// 保存データには持たない。履歴は最大20件のため、集計もその範囲になる。
export function minGradeScore(history: OmikujiResult[]): number | null {
  if (history.length === 0) return null;
  return Math.min(...history.map((result) => GRADE_SCORES[result.grade]));
}

// 現在連続で引いている日数。今日引いていれば今日から、今日引いて
// いなければ昨日から遡って、引いた日が連続する日数を数える。
// 同じ日に複数回引いても1日とし、未来日時の履歴は含めない。
// 最後に引いたのが2日以上前なら0。日付判定はローカル日付で、
// 保存データには持たない。履歴は最大20件のため、その範囲での判定になる。
export function consecutiveDrawDays(history: OmikujiResult[], now: number): number {
  const dateKey = (date: Date) => `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`;
  const drawnDays = new Set(
    history
      .filter((result) => result.drawnAt <= now)
      .map((result) => dateKey(new Date(result.drawnAt))),
  );
  const cursor = new Date(now);
  // 夏時間の移行日でも日付がずれないよう、正午を基準に1日ずつ遡る
  cursor.setHours(12, 0, 0, 0);
  if (!drawnDays.has(dateKey(cursor))) {
    cursor.setDate(cursor.getDate() - 1);
    if (!drawnDays.has(dateKey(cursor))) return 0;
  }
  let days = 0;
  while (drawnDays.has(dateKey(cursor))) {
    days += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return days;
}

// 履歴の月別件数の1月分。label は YYYY/MM 形式。
export interface MonthlyHistoryCount {
  label: string;
  count: number;
}

// 履歴を引いた月（ローカル年月）ごとに集計し、新しい月順に返す。
// 履歴にない月は含めず、未来日時の履歴も含めない。
// 保存データには持たない。履歴は最大20件のため、その範囲での集計になる。
export function countHistoryByMonth(history: OmikujiResult[], now: number): MonthlyHistoryCount[] {
  const counts = new Map<string, number>();
  for (const result of history) {
    if (result.drawnAt > now) continue;
    const drawn = new Date(result.drawnAt);
    const key = `${drawn.getFullYear()}/${String(drawn.getMonth() + 1).padStart(2, '0')}`;
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  return [...counts.entries()]
    .sort(([a], [b]) => b.localeCompare(a))
    .map(([label, count]) => ({ label, count }));
}

// 履歴の中で最も古い引いた日時（epochミリ秒）。未来日時の履歴は含めず、
// 対象がなければ null。履歴の並びに依存しない。保存データには持たない。
// 履歴は最大20件のため、判定もその範囲になる。
export function oldestHistoryAt(history: OmikujiResult[], now: number): number | null {
  let oldest: number | null = null;
  for (const result of history) {
    if (result.drawnAt > now) continue;
    if (oldest === null || result.drawnAt < oldest) {
      oldest = result.drawnAt;
    }
  }
  return oldest;
}
