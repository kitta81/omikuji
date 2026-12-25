import { Badge, Group } from '@mantine/core';
import { averageGradeScore } from '../domain/logic';
import type { OmikujiResult } from '../domain/types';

interface Props {
  history: OmikujiResult[];
}

// 運勢スコア（大吉6点〜凶1点）の平均表示。履歴が空のときは節自体を出さない前提。
export function GradeScoreAverage({ history }: Props) {
  const average = averageGradeScore(history);
  if (average === null) return null;
  return (
    <Group gap="sm">
      <Badge variant="light" color="red" size="lg">
        運勢スコア平均: {average.toFixed(1)}点（大吉6点〜凶1点）
      </Badge>
    </Group>
  );
}
