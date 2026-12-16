import { Badge, Group, Stack, Text, VisuallyHidden } from '@mantine/core';
import { recentFortuneTrend } from '../domain/logic';
import type { OmikujiResult } from '../domain/types';

interface Props {
  history: OmikujiResult[];
  // 「今日」の基準日時。引くたびに App 側で更新される。
  now: number;
}

// 直近7日間の運勢推移（古い順）。同じ日は最新1件、引いていない日は「—」。
export function FortuneTrend({ history, now }: Props) {
  const trend = recentFortuneTrend(history, now);
  return (
    <Group
      component="ul"
      aria-label="直近7日間の運勢推移"
      gap="xs"
      pl={0}
      my={0}
      wrap="nowrap"
      style={{ listStyle: 'none' }}
    >
      {trend.map((day) => (
        <Stack
          key={day.label}
          component="li"
          align="center"
          gap={4}
          style={{ flex: 1, minWidth: 0 }}
        >
          <Text size="xs" c="dimmed">
            {day.label}
          </Text>
          {day.grade ? (
            <Badge variant="light" size="md" fullWidth>
              {day.grade}
            </Badge>
          ) : (
            <>
              <Text size="sm" c="dimmed" aria-hidden="true">
                —
              </Text>
              <VisuallyHidden>未実施</VisuallyHidden>
            </>
          )}
        </Stack>
      ))}
    </Group>
  );
}
