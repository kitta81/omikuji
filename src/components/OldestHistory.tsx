import { Badge, Group, Text } from '@mantine/core';
import { formatDrawnDate, oldestHistoryAt } from '../domain/logic';
import type { OmikujiResult } from '../domain/types';

interface Props {
  history: OmikujiResult[];
  // 「今」の基準日時。未来日時の履歴を除くために使う。
  now: number;
}

// 履歴の最古日（最も古い引いた日）の表示。未来日時しかなければその旨を表示する。
export function OldestHistory({ history, now }: Props) {
  const oldest = oldestHistoryAt(history, now);
  if (oldest === null) {
    return <Text c="dimmed">表示できる最古の履歴はありません</Text>;
  }
  return (
    <Group gap="sm">
      <Badge variant="light" color="red" size="lg">
        最古の履歴: {formatDrawnDate(oldest)}
      </Badge>
    </Group>
  );
}
