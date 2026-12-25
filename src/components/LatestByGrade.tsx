import { Badge, Group } from '@mantine/core';
import { formatDrawnDate, latestDrawnAtByGrade } from '../domain/logic';
import type { OmikujiResult } from '../domain/types';

interface Props {
  history: OmikujiResult[];
}

// 運勢ごとの直近出現日（大吉から凶の順、未出現も表示する）。
export function LatestByGrade({ history }: Props) {
  return (
    <Group
      component="ul"
      aria-label="運勢ごとの直近出現日一覧"
      gap="sm"
      pl={0}
      my={0}
      style={{ listStyle: 'none' }}
    >
      {latestDrawnAtByGrade(history).map(({ grade, drawnAt }) => (
        <Badge key={grade} component="li" variant="light" size="lg">
          {grade} {drawnAt === null ? 'まだ出ていません' : formatDrawnDate(drawnAt)}
        </Badge>
      ))}
    </Group>
  );
}
