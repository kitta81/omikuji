import { Badge, Group } from '@mantine/core';
import { formatDrawnDate, lastDaikichiAt } from '../domain/logic';
import type { OmikujiResult } from '../domain/types';

interface Props {
  history: OmikujiResult[];
}

// 最後に大吉が出た日の表示。大吉がまだなければその旨を表示する。
export function LastDaikichi({ history }: Props) {
  const latest = lastDaikichiAt(history);
  return (
    <Group gap="sm">
      <Badge variant="light" color="red" size="lg">
        最後の大吉: {latest === null ? 'まだ出ていません' : formatDrawnDate(latest)}
      </Badge>
    </Group>
  );
}
