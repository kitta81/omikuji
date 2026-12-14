import { Badge, Card, Group, SimpleGrid, Stack, Text, Title } from '@mantine/core';
import { formatDrawnAt } from '../domain/logic';
import type { CategoryLevel, FortuneGrade, OmikujiResult } from '../domain/types';

const GRADE_COLORS: Record<FortuneGrade, string> = {
  大吉: 'red',
  中吉: 'orange',
  小吉: 'yellow',
  吉: 'green',
  末吉: 'teal',
  凶: 'gray',
};

const LEVEL_COLORS: Record<CategoryLevel, string> = {
  絶好調: 'red',
  好調: 'orange',
  まずまず: 'green',
  やや注意: 'yellow',
  注意: 'gray',
};

interface Props {
  result: OmikujiResult;
}

// 直近に引いたおみくじの結果カード。
export function ResultCard({ result }: Props) {
  return (
    <Card withBorder padding="lg" radius="md">
      <Stack gap="md" align="center">
        <Text size="sm" c="dimmed">
          {formatDrawnAt(result.drawnAt)} の運勢
        </Text>
        <Title order={2} c={GRADE_COLORS[result.grade]}>
          {result.grade}
        </Title>
        <Text ta="center">{result.message}</Text>
        <SimpleGrid cols={2} spacing="sm" w="100%">
          {result.categories.map((category) => (
            <Group key={category.label} justify="space-between" wrap="nowrap">
              <Text size="sm">{category.label}</Text>
              <Badge color={LEVEL_COLORS[category.level]} variant="light">
                {category.level}
              </Badge>
            </Group>
          ))}
        </SimpleGrid>
      </Stack>
    </Card>
  );
}
