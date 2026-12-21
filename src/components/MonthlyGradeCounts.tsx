import { Badge, Group, Stack, Text } from '@mantine/core';
import { countByGradeForMonth } from '../domain/logic';
import type { OmikujiResult } from '../domain/types';

interface Props {
  history: OmikujiResult[];
  // 「今月」の基準日時。引くたびに App 側で更新される。
  now: number;
}

// 今月引いた分だけの運勢別集計（大吉から凶の順、0回も表示する）と合計回数。
export function MonthlyGradeCounts({ history, now }: Props) {
  const { total, counts } = countByGradeForMonth(history, now);
  return (
    <Stack gap="xs">
      <Text size="sm" c="dimmed">
        合計 {total}回
      </Text>
      <Group
        component="ul"
        aria-label="今月の運勢集計一覧"
        gap="sm"
        pl={0}
        my={0}
        style={{ listStyle: 'none' }}
      >
        {counts.map(({ grade, count }) => (
          <Badge key={grade} component="li" variant="light" size="lg">
            {grade} {count}回
          </Badge>
        ))}
      </Group>
    </Stack>
  );
}
