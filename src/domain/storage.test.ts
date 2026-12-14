import { describe, expect, it } from 'vitest';
import { HISTORY_KEY, loadHistory, parseHistory, saveHistory, SCHEMA_VERSION } from './storage';
import type { OmikujiResult } from './types';

const sample: OmikujiResult = {
  id: 'id-1',
  drawnAt: 1_700_000_000_000,
  grade: '大吉',
  message: 'よいことがありそう',
  categories: [{ label: '仕事運', level: '絶好調' }],
};

describe('parseHistory', () => {
  it('保存形式の文字列を読み戻せる', () => {
    const raw = JSON.stringify({ version: SCHEMA_VERSION, items: [sample] });
    expect(parseHistory(raw)).toEqual([sample]);
  });

  it('null・壊れたJSON・未知のバージョンは空配列になる', () => {
    expect(parseHistory(null)).toEqual([]);
    expect(parseHistory('{broken')).toEqual([]);
    expect(parseHistory(JSON.stringify({ version: 999, items: [sample] }))).toEqual([]);
    expect(parseHistory(JSON.stringify({ version: SCHEMA_VERSION, items: 'x' }))).toEqual([]);
    expect(parseHistory(JSON.stringify('text'))).toEqual([]);
  });

  it('不正な要素だけを除いて読み込む', () => {
    const raw = JSON.stringify({
      version: SCHEMA_VERSION,
      items: [
        sample,
        { ...sample, id: '' },
        { ...sample, grade: '超大吉' },
        { ...sample, drawnAt: 'now' },
        { ...sample, message: 42 },
        { ...sample, categories: [{ label: '仕事運', level: '最高' }] },
        { ...sample, categories: 'none' },
        null,
      ],
    });
    expect(parseHistory(raw)).toEqual([sample]);
  });
});

describe('loadHistory / saveHistory', () => {
  it('localStorageへ保存して読み戻せる', () => {
    saveHistory([sample]);
    expect(localStorage.getItem(HISTORY_KEY)).not.toBeNull();
    expect(loadHistory()).toEqual([sample]);
  });

  it('保存が無ければ空配列になる', () => {
    localStorage.clear();
    expect(loadHistory()).toEqual([]);
  });
});
