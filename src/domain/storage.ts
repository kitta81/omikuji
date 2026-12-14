import type { CategoryLevel, FortuneGrade, OmikujiResult } from './types';

export const HISTORY_KEY = 'omikuji-history';
export const SCHEMA_VERSION = 1;

type StorageLike = Pick<Storage, 'getItem' | 'setItem'>;

const GRADES: FortuneGrade[] = ['大吉', '中吉', '小吉', '吉', '末吉', '凶'];
const LEVELS: CategoryLevel[] = ['絶好調', '好調', 'まずまず', 'やや注意', '注意'];

function isCategory(value: unknown): boolean {
  if (typeof value !== 'object' || value === null) return false;
  const category = value as Record<string, unknown>;
  return (
    typeof category.label === 'string' &&
    category.label !== '' &&
    LEVELS.includes(category.level as CategoryLevel)
  );
}

function isResult(value: unknown): value is OmikujiResult {
  if (typeof value !== 'object' || value === null) return false;
  const item = value as Record<string, unknown>;
  return (
    typeof item.id === 'string' &&
    item.id !== '' &&
    typeof item.drawnAt === 'number' &&
    Number.isFinite(item.drawnAt) &&
    GRADES.includes(item.grade as FortuneGrade) &&
    typeof item.message === 'string' &&
    Array.isArray(item.categories) &&
    item.categories.every(isCategory)
  );
}

// 保存文字列を読み解く。壊れたデータや未知のバージョンは空配列にし、
// 不正な要素だけを除いて読み込む。
export function parseHistory(raw: string | null): OmikujiResult[] {
  if (raw === null) return [];
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return [];
  }
  if (typeof parsed !== 'object' || parsed === null) return [];
  const data = parsed as Record<string, unknown>;
  if (data.version !== SCHEMA_VERSION || !Array.isArray(data.items)) return [];
  return data.items.filter(isResult);
}

export function loadHistory(storage: StorageLike = localStorage): OmikujiResult[] {
  return parseHistory(storage.getItem(HISTORY_KEY));
}

export function saveHistory(items: OmikujiResult[], storage: StorageLike = localStorage): void {
  storage.setItem(HISTORY_KEY, JSON.stringify({ version: SCHEMA_VERSION, items }));
}
