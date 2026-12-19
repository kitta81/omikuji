import { Button } from '@mantine/core';
import { useState } from 'react';
import { formatHistoryForCopy } from '../domain/logic';
import type { OmikujiResult } from '../domain/types';

interface Props {
  history: OmikujiResult[];
}

// 履歴全体（直近の結果を含む全件）をまとめてコピーするボタン。
export function HistoryCopyButton({ history }: Props) {
  // コピー結果の表示は、その履歴をコピーしたときだけ出す（引き直すと自動的に戻る）
  const [copyState, setCopyState] = useState<{ history: OmikujiResult[]; ok: boolean } | null>(
    null,
  );
  const copied = copyState?.history === history ? copyState.ok : null;

  const handleCopy = async () => {
    try {
      // 非セキュアなコンテキスト等では Clipboard API 自体が無い
      if (!navigator.clipboard) throw new Error('Clipboard API is not supported');
      await navigator.clipboard.writeText(formatHistoryForCopy(history));
      setCopyState({ history, ok: true });
    } catch {
      setCopyState({ history, ok: false });
    }
  };

  return (
    <Button variant="subtle" color="red" size="compact-sm" onClick={handleCopy} aria-live="polite">
      {copied === null
        ? '履歴をコピー'
        : copied
          ? '履歴をコピーしました'
          : '履歴をコピーできませんでした'}
    </Button>
  );
}
