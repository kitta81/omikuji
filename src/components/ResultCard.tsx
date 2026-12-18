import { Badge, Button, Card, Group, SimpleGrid, Stack, Text, Title } from '@mantine/core';
import { useState } from 'react';
import { formatDrawnAt, formatResultForCopy } from '../domain/logic';
import type { CategoryLevel, FortuneGrade, OmikujiResult } from '../domain/types';
import { DaikichiCelebration } from './DaikichiCelebration';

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
  // コピー結果の表示は、その結果をコピーしたときだけ出す（引き直すと自動的に戻る）
  const [copyState, setCopyState] = useState<{ result: OmikujiResult; ok: boolean } | null>(null);
  const copied = copyState?.result === result ? copyState.ok : null;

  const handleCopy = async () => {
    try {
      // 非セキュアなコンテキスト等では Clipboard API 自体が無い
      if (!navigator.clipboard) throw new Error('Clipboard API is not supported');
      await navigator.clipboard.writeText(formatResultForCopy(result));
      setCopyState({ result, ok: true });
    } catch {
      setCopyState({ result, ok: false });
    }
  };

  return (
    <Card withBorder padding="lg" radius="md" style={{ position: 'relative', overflow: 'hidden' }}>
      <Stack gap="md" align="center">
        <Text size="sm" c="dimmed">
          {formatDrawnAt(result.drawnAt)} の運勢
        </Text>
        <Title order={2} c={GRADE_COLORS[result.grade]}>
          {result.grade}
        </Title>
        {result.grade === '大吉' && <DaikichiCelebration key={result.id} />}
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
        <Button variant="light" color="red" onClick={handleCopy} aria-live="polite">
          {copied === null ? '結果をコピー' : copied ? 'コピーしました' : 'コピーできませんでした'}
        </Button>
      </Stack>
    </Card>
  );
}
