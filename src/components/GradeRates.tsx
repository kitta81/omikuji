import { Badge, Group } from '@mantine/core';
import { gradeRates } from '../domain/logic';
import type { OmikujiResult } from '../domain/types';

interface Props {
  history: OmikujiResult[];
}

// 履歴全体の運勢別出現率（大吉から凶の順、0回・0.0%も表示する）。
export function GradeRates({ history }: Props) {
  return (
    <Group
      component="ul"
      aria-label="運勢別の出現率一覧"
      gap="sm"
      pl={0}
      my={0}
      style={{ listStyle: 'none' }}
    >
      {gradeRates(history).map(({ grade, count, rate }) => (
        <Badge key={grade} component="li" variant="light" size="lg">
          {grade} {count}回（{rate.toFixed(1)}%）
        </Badge>
      ))}
    </Group>
  );
}
