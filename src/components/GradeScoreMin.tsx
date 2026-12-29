import { Badge, Group } from '@mantine/core';
import { minGradeScore } from '../domain/logic';
import type { OmikujiResult } from '../domain/types';

interface Props {
  history: OmikujiResult[];
}

// 運勢スコア（大吉6点〜凶1点）の最小値表示。履歴が空のときは節自体を出さない前提。
export function GradeScoreMin({ history }: Props) {
  const min = minGradeScore(history);
  if (min === null) return null;
  return (
    <Group gap="sm">
      <Badge variant="light" color="red" size="lg">
        運勢スコア最小値: {min}点（大吉6点〜凶1点）
      </Badge>
    </Group>
  );
}
