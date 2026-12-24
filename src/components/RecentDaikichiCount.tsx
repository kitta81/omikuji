import { Badge, Group } from '@mantine/core';
import { countDaikichiLast30Days } from '../domain/logic';
import type { OmikujiResult } from '../domain/types';

interface Props {
  history: OmikujiResult[];
  now: number;
}

// 直近30日間（今日を含む29日前〜今日）の大吉回数の表示。
export function RecentDaikichiCount({ history, now }: Props) {
  return (
    <Group gap="sm">
      <Badge variant="light" color="red" size="lg">
        直近30日間の大吉: {countDaikichiLast30Days(history, now)}回
      </Badge>
    </Group>
  );
}
