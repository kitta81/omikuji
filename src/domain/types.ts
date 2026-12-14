// おみくじの総合運勢。
export type FortuneGrade = '大吉' | '中吉' | '小吉' | '吉' | '末吉' | '凶';

// 項目別運勢のレベル。
export type CategoryLevel = '絶好調' | '好調' | 'まずまず' | 'やや注意' | '注意';

// 項目別運勢1件（例: 仕事運・絶好調）。
export interface CategoryFortune {
  label: string;
  level: CategoryLevel;
}

// おみくじを1回引いた結果。drawnAt は引いた日時の epoch ミリ秒。
export interface OmikujiResult {
  id: string;
  drawnAt: number;
  grade: FortuneGrade;
  message: string;
  categories: CategoryFortune[];
}
