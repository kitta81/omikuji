import { Button, Container, Group, MantineProvider, Stack, Text, Title } from '@mantine/core';
import { useEffect, useState } from 'react';
import { GradeCounts } from './components/GradeCounts';
import { HistoryList } from './components/HistoryList';
import { ResultCard } from './components/ResultCard';
import { addToHistory, drawOmikuji } from './domain/logic';
import { loadHistory, saveHistory } from './domain/storage';
import type { OmikujiResult } from './domain/types';

export default function App() {
  const [history, setHistory] = useState<OmikujiResult[]>(() => loadHistory());

  useEffect(() => {
    saveHistory(history);
  }, [history]);

  const handleDraw = () => {
    const now = Date.now();
    const id = `${now}-${Math.random().toString(36).slice(2)}`;
    const result = drawOmikuji(Math.random, id, now);
    setHistory((prev) => addToHistory(prev, result));
  };

  const handleClear = () => {
    setHistory([]);
  };

  const [latest, ...past] = history;

  return (
    <MantineProvider defaultColorScheme="auto">
      <Container size="sm" py="xl">
        <Stack gap="lg">
          <div>
            <Title order={1}>おみくじ</Title>
            <Text c="dimmed">ボタンを押して、今日の運勢を引いてみましょう。</Text>
          </div>
          <Button size="lg" color="red" onClick={handleDraw}>
            おみくじを引く
          </Button>
          {latest ? (
            <ResultCard result={latest} />
          ) : (
            <Text c="dimmed">まだ引いていません。上のボタンからどうぞ。</Text>
          )}
          {history.length > 0 && (
            <Stack gap="sm">
              <Title order={3}>運勢の集計</Title>
              <GradeCounts history={history} />
            </Stack>
          )}
          {past.length > 0 && (
            <Stack gap="sm">
              <Group justify="space-between" align="center">
                <Title order={3}>これまでの履歴</Title>
                <Button variant="subtle" color="gray" size="compact-sm" onClick={handleClear}>
                  履歴を消す
                </Button>
              </Group>
              <HistoryList history={past} />
            </Stack>
          )}
        </Stack>
      </Container>
    </MantineProvider>
  );
}
