import { Button } from '@mantine/core';
import { useState } from 'react';
import { formatHistoryAsCsv } from '../domain/logic';
import type { OmikujiResult } from '../domain/types';

interface Props {
  history: OmikujiResult[];
}

// 履歴全体（直近の結果を含む全件）をCSV形式でコピーするボタン。
export function HistoryCsvCopyButton({ history }: Props) {
  // コピー結果の表示は、その履歴をコピーしたときだけ出す（引き直すと自動的に戻る）。
  // 履歴配列の参照ではなく直近結果の id で判定し、配列が再生成されても表示が消えないようにする
  const [copyState, setCopyState] = useState<{ latestId: string | undefined; ok: boolean } | null>(
    null,
  );
  const latestId = history[0]?.id;
  const copied = copyState && copyState.latestId === latestId ? copyState.ok : null;

  const handleCopy = async () => {
    try {
      // 非セキュアなコンテキスト等では Clipboard API 自体が無い
      if (!navigator.clipboard) throw new Error('Clipboard API is not supported');
      await navigator.clipboard.writeText(formatHistoryAsCsv(history));
      setCopyState({ latestId, ok: true });
    } catch {
      setCopyState({ latestId, ok: false });
    }
  };

  return (
    <Button variant="subtle" color="gray" size="compact-sm" onClick={handleCopy} aria-live="polite">
      {copied === null
        ? '履歴をCSVコピー'
        : copied
          ? '履歴をCSVコピーしました'
          : '履歴をCSVコピーできませんでした'}
    </Button>
  );
}
