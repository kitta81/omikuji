import { Badge, Group } from '@mantine/core';
import { daikichiStreak } from '../domain/logic';
import type { OmikujiResult } from '../domain/types';

interface Props {
  history: OmikujiResult[];
}

// 大吉の連続記録（現在の連続回数と、履歴内の最長記録）。
export function DaikichiStreak({ history }: Props) {
  const { current, longest } = daikichiStreak(history);
  return (
    <Group gap="sm">
      <Badge variant="light" color="red" size="lg">
        現在の連続大吉 {current}回
      </Badge>
      <Badge variant="light" size="lg">
        最長記録 {longest}回
      </Badge>
    </Group>
  );
}
