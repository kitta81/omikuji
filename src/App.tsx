import { Button, Container, Group, MantineProvider, Stack, Text, Title } from '@mantine/core';
import { useEffect, useState } from 'react';
import { ConsecutiveDrawDays } from './components/ConsecutiveDrawDays';
import { DaikichiStreak } from './components/DaikichiStreak';
import { FortuneTrend } from './components/FortuneTrend';
import { GradeCounts } from './components/GradeCounts';
import { GradeRates } from './components/GradeRates';
import { GradeScoreAverage } from './components/GradeScoreAverage';
import { GradeScoreMax } from './components/GradeScoreMax';
import { GradeScoreMedian } from './components/GradeScoreMedian';
import { GradeScoreMin } from './components/GradeScoreMin';
import { HistoryCopyButton } from './components/HistoryCopyButton';
import { HistoryCsvCopyButton } from './components/HistoryCsvCopyButton';
import { HistoryList } from './components/HistoryList';
import { LastDaikichi } from './components/LastDaikichi';
import { LatestByGrade } from './components/LatestByGrade';
import { MonthlyGradeCounts } from './components/MonthlyGradeCounts';
import { MonthlyHistoryCounts } from './components/MonthlyHistoryCounts';
import { OldestHistory } from './components/OldestHistory';
import { RecentDaikichiCount } from './components/RecentDaikichiCount';
import { ResultCard } from './components/ResultCard';
import { YearlyGradeCounts } from './components/YearlyGradeCounts';
import { addToHistory, drawOmikuji, filterHistoryByGrade, FORTUNE_GRADES } from './domain/logic';
import { loadHistory, saveHistory } from './domain/storage';
import type { FortuneGrade, OmikujiResult } from './domain/types';

export default function App() {
  const [history, setHistory] = useState<OmikujiResult[]>(() => loadHistory());
  // 推移の「今日」の基準。日をまたいで開きっぱなしでも、引いた時点で追いつく。
  const [now, setNow] = useState(() => Date.now());
  // 履歴一覧の運勢別絞り込み。null は「すべて」。保存しない。
  const [gradeFilter, setGradeFilter] = useState<FortuneGrade | null>(null);

  useEffect(() => {
    saveHistory(history);
  }, [history]);

  const handleDraw = () => {
    const drawnAt = Date.now();
    const id = `${drawnAt}-${Math.random().toString(36).slice(2)}`;
    const result = drawOmikuji(Math.random, id, drawnAt);
    setNow(drawnAt);
    setHistory((prev) => addToHistory(prev, result));
  };

  const handleClear = () => {
    setHistory([]);
    setGradeFilter(null);
  };

  const [latest, ...past] = history;
  const filteredPast = filterHistoryByGrade(past, gradeFilter);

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
              <Title order={3}>直近7日間の運勢</Title>
              <FortuneTrend history={history} now={now} />
            </Stack>
          )}
          {history.length > 0 && (
            <Stack gap="sm">
              <Title order={3}>今月の運勢集計</Title>
              <MonthlyGradeCounts history={history} now={now} />
            </Stack>
          )}
          {history.length > 0 && (
            <Stack gap="sm">
              <Title order={3}>今年の運勢集計</Title>
              <YearlyGradeCounts history={history} now={now} />
            </Stack>
          )}
          {history.length > 0 && (
            <Stack gap="sm">
              <Title order={3}>履歴の月別件数</Title>
              <MonthlyHistoryCounts history={history} now={now} />
            </Stack>
          )}
          {history.length > 0 && (
            <Stack gap="sm">
              <Title order={3}>履歴の最古日</Title>
              <OldestHistory history={history} now={now} />
            </Stack>
          )}
          {history.length > 0 && (
            <Stack gap="sm">
              <Title order={3}>連続で引いた日数</Title>
              <ConsecutiveDrawDays history={history} now={now} />
            </Stack>
          )}
          {history.length > 0 && (
            <Stack gap="sm">
              <Title order={3}>大吉の連続記録</Title>
              <DaikichiStreak history={history} />
            </Stack>
          )}
          {history.length > 0 && (
            <Stack gap="sm">
              <Title order={3}>運勢の集計</Title>
              <GradeCounts history={history} />
            </Stack>
          )}
          {history.length > 0 && (
            <Stack gap="sm">
              <Title order={3}>運勢別の出現率</Title>
              <GradeRates history={history} />
            </Stack>
          )}
          {history.length > 0 && (
            <Stack gap="sm">
              <Title order={3}>運勢スコアの平均</Title>
              <GradeScoreAverage history={history} />
            </Stack>
          )}
          {history.length > 0 && (
            <Stack gap="sm">
              <Title order={3}>運勢スコアの中央値</Title>
              <GradeScoreMedian history={history} />
            </Stack>
          )}
          {history.length > 0 && (
            <Stack gap="sm">
              <Title order={3}>運勢スコアの最大値</Title>
              <GradeScoreMax history={history} />
            </Stack>
          )}
          {history.length > 0 && (
            <Stack gap="sm">
              <Title order={3}>運勢スコアの最小値</Title>
              <GradeScoreMin history={history} />
            </Stack>
          )}
          {history.length > 0 && (
            <Stack gap="sm">
              <Title order={3}>最後の大吉</Title>
              <LastDaikichi history={history} />
            </Stack>
          )}
          {history.length > 0 && (
            <Stack gap="sm">
              <Title order={3}>運勢ごとの直近出現日</Title>
              <LatestByGrade history={history} />
            </Stack>
          )}
          {history.length > 0 && (
            <Stack gap="sm">
              <Title order={3}>直近30日間の大吉</Title>
              <RecentDaikichiCount history={history} now={now} />
            </Stack>
          )}
          {past.length > 0 && (
            <Stack gap="sm">
              <Group justify="space-between" align="center">
                <Title order={3}>これまでの履歴</Title>
                <Group gap="xs">
                  <HistoryCopyButton history={history} />
                  <HistoryCsvCopyButton history={history} />
                  <Button variant="subtle" color="gray" size="compact-sm" onClick={handleClear}>
                    履歴を消す
                  </Button>
                </Group>
              </Group>
              <Group gap="xs" role="group" aria-label="履歴の運勢で絞り込み">
                <Button
                  size="compact-sm"
                  variant={gradeFilter === null ? 'filled' : 'light'}
                  aria-pressed={gradeFilter === null}
                  onClick={() => setGradeFilter(null)}
                >
                  すべて
                </Button>
                {FORTUNE_GRADES.map((grade) => (
                  <Button
                    key={grade}
                    size="compact-sm"
                    variant={gradeFilter === grade ? 'filled' : 'light'}
                    aria-pressed={gradeFilter === grade}
                    onClick={() => setGradeFilter(grade)}
                  >
                    {grade}
                  </Button>
                ))}
              </Group>
              {filteredPast.length > 0 ? (
                <HistoryList history={filteredPast} />
              ) : (
                <Text c="dimmed">該当する履歴はありません</Text>
              )}
            </Stack>
          )}
        </Stack>
      </Container>
    </MantineProvider>
  );
}
