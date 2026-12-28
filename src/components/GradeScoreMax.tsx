import { Badge, Group } from '@mantine/core';
import { maxGradeScore } from '../domain/logic';
import type { OmikujiResult } from '../domain/types';

interface Props {
  history: OmikujiResult[];
}

// 運勢スコア（大吉6点〜凶1点）の最大値表示。履歴が空のときは節自体を出さない前提。
export function GradeScoreMax({ history }: Props) {
  const max = maxGradeScore(history);
  if (max === null) return null;
  return (
    <Group gap="sm">
      <Badge variant="light" color="red" size="lg">
        運勢スコア最大値: {max}点（大吉6点〜凶1点）
      </Badge>
    </Group>
  );
}
