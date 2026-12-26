import { Badge, Group } from '@mantine/core';
import { consecutiveDrawDays } from '../domain/logic';
import type { OmikujiResult } from '../domain/types';

interface Props {
  history: OmikujiResult[];
  // 「今日」の基準日時。引くたびに App 側で更新される。
  now: number;
}

// 連続で引いた日数（今日または昨日を起点に遡った連続日数）の表示。
export function ConsecutiveDrawDays({ history, now }: Props) {
  return (
    <Group gap="sm">
      <Badge variant="light" color="red" size="lg">
        現在 {consecutiveDrawDays(history, now)}日連続
      </Badge>
    </Group>
  );
}
