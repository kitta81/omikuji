import { Badge, Group, Text } from '@mantine/core';
import { countHistoryByMonth } from '../domain/logic';
import type { OmikujiResult } from '../domain/types';

interface Props {
  history: OmikujiResult[];
  // 「今」の基準日時。未来日時の履歴を除くために使う。
  now: number;
}

// 履歴の月別件数（新しい月順、履歴にない月は表示しない）。
export function MonthlyHistoryCounts({ history, now }: Props) {
  const monthly = countHistoryByMonth(history, now);
  if (monthly.length === 0) {
    return <Text c="dimmed">表示できる履歴はありません</Text>;
  }
  return (
    <Group
      component="ul"
      aria-label="履歴の月別件数一覧"
      gap="sm"
      pl={0}
      my={0}
      style={{ listStyle: 'none' }}
    >
      {monthly.map(({ label, count }) => (
        <Badge key={label} component="li" variant="light" size="lg">
          {label} {count}件
        </Badge>
      ))}
    </Group>
  );
}
