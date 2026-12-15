import { Badge, Group } from '@mantine/core';
import { countByGrade } from '../domain/logic';
import type { OmikujiResult } from '../domain/types';

interface Props {
  history: OmikujiResult[];
}

// 履歴全体の運勢別集計（大吉から凶の順、0回も表示する）。
export function GradeCounts({ history }: Props) {
  return (
    <Group component="ul" gap="sm" pl={0} my={0} style={{ listStyle: 'none' }}>
      {countByGrade(history).map(({ grade, count }) => (
        <Badge key={grade} component="li" variant="light" size="lg">
          {grade} {count}回
        </Badge>
      ))}
    </Group>
  );
}
