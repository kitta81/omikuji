import { Badge, Card, Group, Stack, Text } from '@mantine/core';
import { formatDrawnAt } from '../domain/logic';
import type { OmikujiResult } from '../domain/types';

interface Props {
  history: OmikujiResult[];
}

// これまでに引いたおみくじの履歴一覧（新しい順）。
export function HistoryList({ history }: Props) {
  return (
    <Stack gap="sm">
      {history.map((result) => (
        <Card key={result.id} withBorder padding="sm" radius="md">
          <Group justify="space-between" wrap="nowrap">
            <Group gap="sm" wrap="nowrap">
              <Badge variant="light">{result.grade}</Badge>
              <Text size="sm" lineClamp={1}>
                {result.message}
              </Text>
            </Group>
            <Text size="xs" c="dimmed" style={{ whiteSpace: 'nowrap' }}>
              {formatDrawnAt(result.drawnAt)}
            </Text>
          </Group>
        </Card>
      ))}
    </Stack>
  );
}
