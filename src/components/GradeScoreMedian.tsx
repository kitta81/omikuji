import { Badge, Group } from '@mantine/core';
import { medianGradeScore } from '../domain/logic';
import type { OmikujiResult } from '../domain/types';

interface Props {
  history: OmikujiResult[];
}

// 運勢スコア（大吉6点〜凶1点）の中央値表示。履歴が空のときは節自体を出さない前提。
export function GradeScoreMedian({ history }: Props) {
  const median = medianGradeScore(history);
  if (median === null) return null;
  return (
    <Group gap="sm">
      <Badge variant="light" color="red" size="lg">
        運勢スコア中央値: {median.toFixed(1)}点（大吉6点〜凶1点）
      </Badge>
    </Group>
  );
}
