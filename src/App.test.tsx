import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from './App';
import { HISTORY_KEY } from './domain/storage';

describe('App', () => {
  beforeEach(() => {
    localStorage.clear();
    // 乱数を0に固定すると大吉・項目別は全て絶好調になる
    vi.spyOn(Math, 'random').mockReturnValue(0);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('タイトルと引くボタンが表示され、最初は結果が無い', () => {
    render(<App />);
    expect(screen.getByRole('heading', { name: 'おみくじ' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'おみくじを引く' })).toBeInTheDocument();
    expect(screen.getByText(/まだ引いていません/)).toBeInTheDocument();
  });

  it('ボタンを押すと運勢と項目別運勢が表示される', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole('button', { name: 'おみくじを引く' }));
    expect(screen.getByRole('heading', { name: '大吉' })).toBeInTheDocument();
    expect(screen.getByText('仕事運')).toBeInTheDocument();
    expect(screen.getByText('金運')).toBeInTheDocument();
    expect(screen.getByText('健康運')).toBeInTheDocument();
    expect(screen.getByText('恋愛運')).toBeInTheDocument();
    expect(screen.getAllByText('絶好調')).toHaveLength(4);
  });

  it('結果はlocalStorageに保存され、再表示時に復元される', async () => {
    const user = userEvent.setup();
    const { unmount } = render(<App />);
    await user.click(screen.getByRole('button', { name: 'おみくじを引く' }));
    expect(localStorage.getItem(HISTORY_KEY)).not.toBeNull();
    unmount();
    render(<App />);
    expect(screen.getByRole('heading', { name: '大吉' })).toBeInTheDocument();
  });

  it('2回引くと履歴が表示され、履歴を消せる', async () => {
    const user = userEvent.setup();
    render(<App />);
    const button = screen.getByRole('button', { name: 'おみくじを引く' });
    await user.click(button);
    await user.click(button);
    expect(screen.getByRole('heading', { name: 'これまでの履歴' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: '履歴を消す' }));
    expect(screen.queryByRole('heading', { name: 'これまでの履歴' })).not.toBeInTheDocument();
    expect(screen.getByText(/まだ引いていません/)).toBeInTheDocument();
  });

  it('引いた後は運勢の集計が表示され、履歴が空のときは表示されない', async () => {
    const user = userEvent.setup();
    render(<App />);
    expect(screen.queryByRole('heading', { name: '運勢の集計' })).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'おみくじを引く' }));
    expect(screen.getByRole('heading', { name: '運勢の集計' })).toBeInTheDocument();
    // 履歴全体・今月・今年の集計の3つに同じ内訳が出る
    expect(screen.getAllByText('大吉 1回')).toHaveLength(3);
    expect(screen.getAllByText('凶 0回')).toHaveLength(3);
  });

  it('今月の運勢集計は今月分だけを数え、履歴が空のときは表示しない', () => {
    // 月をまたぐ瞬間に実行されてもずれないよう、システム時刻を固定する
    vi.useFakeTimers();
    const now = new Date(2026, 11, 17, 12, 0);
    vi.setSystemTime(now);
    try {
      const { unmount } = render(<App />);
      expect(screen.queryByRole('heading', { name: '今月の運勢集計' })).not.toBeInTheDocument();
      unmount();
      const lastMonth = new Date(now);
      lastMonth.setMonth(lastMonth.getMonth() - 1);
      const item = (id: string, date: Date, grade: string) => ({
        id,
        drawnAt: date.getTime(),
        grade,
        message: 'm',
        categories: [],
      });
      localStorage.setItem(
        HISTORY_KEY,
        JSON.stringify({
          version: 1,
          items: [item('this-month', now, '大吉'), item('last-month', lastMonth, '大吉')],
        }),
      );
      render(<App />);
      expect(screen.getByRole('heading', { name: '今月の運勢集計' })).toBeInTheDocument();
      const monthly = screen.getByRole('list', { name: '今月の運勢集計一覧' });
      expect(within(monthly).getByText('大吉 1回')).toBeInTheDocument();
      expect(screen.getByText('合計 1回')).toBeInTheDocument();
    } finally {
      vi.useRealTimers();
    }
  });

  it('履歴が空のときは直近7日間の運勢推移を表示しない', () => {
    render(<App />);
    expect(screen.queryByRole('heading', { name: '直近7日間の運勢' })).not.toBeInTheDocument();
  });

  it('直近7日間の推移は同日の最新1件を使い、引いていない日は未実施になる', () => {
    const atDaysAgo = (daysAgo: number, hour: number) => {
      const date = new Date();
      date.setDate(date.getDate() - daysAgo);
      date.setHours(hour, 0, 0, 0);
      return date;
    };
    const label = (date: Date) => `${date.getMonth() + 1}/${date.getDate()}`;
    const todayLatest = atDaysAgo(0, 15);
    const todayEarly = atDaysAgo(0, 9);
    const twoDaysAgo = atDaysAgo(2, 10);
    const yesterday = atDaysAgo(1, 10);
    const item = (id: string, date: Date, grade: string) => ({
      id,
      drawnAt: date.getTime(),
      grade,
      message: 'm',
      categories: [],
    });
    localStorage.setItem(
      HISTORY_KEY,
      JSON.stringify({
        version: 1,
        items: [
          item('today-latest', todayLatest, '大吉'),
          item('today-early', todayEarly, '凶'),
          item('two-days-ago', twoDaysAgo, '吉'),
        ],
      }),
    );
    render(<App />);
    expect(screen.getByRole('heading', { name: '直近7日間の運勢' })).toBeInTheDocument();
    const trend = screen.getByRole('list', { name: '直近7日間の運勢推移' });
    const days = within(trend).getAllByRole('listitem');
    expect(days).toHaveLength(7);
    // 古い順なので、今日は末尾、昨日はその1つ前、2日前はさらに1つ前
    expect(days[6].textContent).toContain(label(todayLatest));
    expect(days[6].textContent).toContain('大吉');
    expect(days[6].textContent).not.toContain('凶');
    expect(days[5].textContent).toContain(label(yesterday));
    expect(days[5].textContent).toContain('未実施');
    expect(days[4].textContent).toContain(label(twoDaysAgo));
    expect(days[4].textContent).toContain('吉');
  });

  it('結果をコピーすると整形済みテキストがクリップボードへ入り、引き直すと表示が戻る', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    const user = userEvent.setup();
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    render(<App />);
    expect(screen.queryByRole('button', { name: '結果をコピー' })).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'おみくじを引く' }));
    expect(screen.getByRole('button', { name: '結果をコピー' })).toHaveAttribute(
      'aria-live',
      'polite',
    );
    await user.click(screen.getByRole('button', { name: '結果をコピー' }));
    expect(writeText).toHaveBeenCalledTimes(1);
    expect(writeText.mock.calls[0][0]).toContain('運勢: 大吉');
    expect(writeText.mock.calls[0][0]).toContain('仕事運: 絶好調');
    expect(await screen.findByRole('button', { name: 'コピーしました' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'おみくじを引く' }));
    expect(screen.getByRole('button', { name: '結果をコピー' })).toBeInTheDocument();
  });

  it('コピーに失敗したら失敗を表示する', async () => {
    const writeText = vi.fn().mockRejectedValue(new Error('denied'));
    const user = userEvent.setup();
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    render(<App />);
    await user.click(screen.getByRole('button', { name: 'おみくじを引く' }));
    await user.click(screen.getByRole('button', { name: '結果をコピー' }));
    expect(
      await screen.findByRole('button', { name: 'コピーできませんでした' }),
    ).toBeInTheDocument();
  });

  it('履歴をコピーすると全件分のテキストがクリップボードへ入り、引き直すと表示が戻る', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    const user = userEvent.setup();
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    render(<App />);
    const draw = screen.getByRole('button', { name: 'おみくじを引く' });
    await user.click(draw);
    // 1件のときは履歴コピーは出ない（結果コピーで足りる）
    expect(screen.queryByRole('button', { name: '履歴をコピー' })).not.toBeInTheDocument();
    await user.click(draw);
    const copyButton = screen.getByRole('button', { name: '履歴をコピー' });
    expect(copyButton).toHaveAttribute('aria-live', 'polite');
    await user.click(copyButton);
    expect(writeText).toHaveBeenCalledTimes(1);
    const text = writeText.mock.calls[0][0] as string;
    expect(text).toContain('おみくじ履歴（2件）');
    expect(text.match(/運勢: 大吉/g)).toHaveLength(2);
    expect(await screen.findByRole('button', { name: '履歴をコピーしました' })).toBeInTheDocument();
    await user.click(draw);
    expect(screen.getByRole('button', { name: '履歴をコピー' })).toBeInTheDocument();
  });

  it('履歴のコピーに失敗したら失敗を表示する', async () => {
    const writeText = vi.fn().mockRejectedValue(new Error('denied'));
    const user = userEvent.setup();
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    render(<App />);
    const draw = screen.getByRole('button', { name: 'おみくじを引く' });
    await user.click(draw);
    await user.click(draw);
    await user.click(screen.getByRole('button', { name: '履歴をコピー' }));
    expect(
      await screen.findByRole('button', { name: '履歴をコピーできませんでした' }),
    ).toBeInTheDocument();
  });

  it('Clipboard APIが無い環境では履歴コピーも失敗を表示する', async () => {
    const user = userEvent.setup();
    Object.defineProperty(navigator, 'clipboard', { value: undefined, configurable: true });
    render(<App />);
    const draw = screen.getByRole('button', { name: 'おみくじを引く' });
    await user.click(draw);
    await user.click(draw);
    await user.click(screen.getByRole('button', { name: '履歴をコピー' }));
    expect(
      await screen.findByRole('button', { name: '履歴をコピーできませんでした' }),
    ).toBeInTheDocument();
  });

  it('Clipboard APIが無い環境では失敗を表示する', async () => {
    const user = userEvent.setup();
    Object.defineProperty(navigator, 'clipboard', { value: undefined, configurable: true });
    render(<App />);
    await user.click(screen.getByRole('button', { name: 'おみくじを引く' }));
    await user.click(screen.getByRole('button', { name: '結果をコピー' }));
    expect(
      await screen.findByRole('button', { name: 'コピーできませんでした' }),
    ).toBeInTheDocument();
  });
  it('今年の運勢集計は今年分だけを数え、履歴が空のときは表示しない', () => {
    vi.useFakeTimers();
    const now = new Date(2026, 11, 17, 12, 0);
    vi.setSystemTime(now);
    try {
      const { unmount } = render(<App />);
      expect(screen.queryByRole('heading', { name: '今年の運勢集計' })).not.toBeInTheDocument();
      unmount();
      const item = (id: string, date: Date, grade: string) => ({
        id,
        drawnAt: date.getTime(),
        grade,
        message: 'm',
        categories: [],
      });
      localStorage.setItem(
        HISTORY_KEY,
        JSON.stringify({
          version: 1,
          items: [
            item('this-year', new Date(2026, 0, 5, 9, 0), '大吉'),
            item('last-year', new Date(2025, 11, 31, 9, 0), '大吉'),
          ],
        }),
      );
      render(<App />);
      expect(screen.getByRole('heading', { name: '今年の運勢集計' })).toBeInTheDocument();
      const yearly = screen.getByRole('list', { name: '今年の運勢集計一覧' });
      expect(within(yearly).getByText('大吉 1回')).toBeInTheDocument();
      expect(screen.getByText('今年の合計 1回')).toBeInTheDocument();
    } finally {
      vi.useRealTimers();
    }
  });
  it('大吉の連続記録が表示され、履歴が空のときは表示しない', () => {
    const item = (id: string, grade: string) => ({
      id,
      drawnAt: Date.now(),
      grade,
      message: 'm',
      categories: [],
    });
    const { unmount } = render(<App />);
    expect(screen.queryByRole('heading', { name: '大吉の連続記録' })).not.toBeInTheDocument();
    unmount();
    // 新しい順: 大吉・大吉・吉・大吉・大吉・大吉（現在2回連続・最長3回）
    localStorage.setItem(
      HISTORY_KEY,
      JSON.stringify({
        version: 1,
        items: [
          item('1', '大吉'),
          item('2', '大吉'),
          item('3', '吉'),
          item('4', '大吉'),
          item('5', '大吉'),
          item('6', '大吉'),
        ],
      }),
    );
    render(<App />);
    expect(screen.getByRole('heading', { name: '大吉の連続記録' })).toBeInTheDocument();
    expect(screen.getByText('現在の連続大吉 2回')).toBeInTheDocument();
    expect(screen.getByText('最長記録 3回')).toBeInTheDocument();
  });

  it('運勢別の出現率が表示され、履歴が空のときは表示しない', () => {
    const item = (id: string, grade: string) => ({
      id,
      drawnAt: Date.now(),
      grade,
      message: 'm',
      categories: [],
    });
    const { unmount } = render(<App />);
    expect(screen.queryByRole('heading', { name: '運勢別の出現率' })).not.toBeInTheDocument();
    unmount();
    localStorage.setItem(
      HISTORY_KEY,
      JSON.stringify({
        version: 1,
        items: [item('1', '大吉'), item('2', '吉'), item('3', '吉'), item('4', '凶')],
      }),
    );
    render(<App />);
    expect(screen.getByRole('heading', { name: '運勢別の出現率' })).toBeInTheDocument();
    const rates = screen.getByRole('list', { name: '運勢別の出現率一覧' });
    expect(within(rates).getByText('大吉 1回（25.0%）')).toBeInTheDocument();
    expect(within(rates).getByText('吉 2回（50.0%）')).toBeInTheDocument();
    expect(within(rates).getByText('中吉 0回（0.0%）')).toBeInTheDocument();
  });

  it('最後に大吉が出た日が表示され、履歴が空のときは表示しない', () => {
    const item = (id: string, drawnAt: number, grade: string) => ({
      id,
      drawnAt,
      grade,
      message: 'm',
      categories: [],
    });
    const { unmount } = render(<App />);
    expect(screen.queryByRole('heading', { name: '最後の大吉' })).not.toBeInTheDocument();
    unmount();
    localStorage.setItem(
      HISTORY_KEY,
      JSON.stringify({
        version: 1,
        items: [
          item('1', new Date(2026, 11, 20, 9, 0).getTime(), '吉'),
          item('2', new Date(2026, 11, 18, 15, 30).getTime(), '大吉'),
        ],
      }),
    );
    const second = render(<App />);
    expect(screen.getByRole('heading', { name: '最後の大吉' })).toBeInTheDocument();
    expect(screen.getByText('最後の大吉: 2026/12/18')).toBeInTheDocument();
    second.unmount();
    localStorage.setItem(
      HISTORY_KEY,
      JSON.stringify({
        version: 1,
        items: [item('1', new Date(2026, 11, 20, 9, 0).getTime(), '吉')],
      }),
    );
    render(<App />);
    expect(screen.getByText('最後の大吉: まだ出ていません')).toBeInTheDocument();
  });
  it('履歴一覧を運勢で絞り込める', async () => {
    const user = userEvent.setup();
    const item = (id: string, grade: string, message: string) => ({
      id,
      drawnAt: new Date(2026, 11, 20, 9, 0).getTime(),
      grade,
      message,
      categories: [],
    });
    localStorage.setItem(
      HISTORY_KEY,
      JSON.stringify({
        version: 1,
        items: [
          item('latest', '吉', '直近のメッセージ'),
          item('a', '大吉', '大吉の過去メッセージ'),
          item('b', '凶', '凶の過去メッセージ'),
        ],
      }),
    );
    render(<App />);
    expect(screen.getByText('大吉の過去メッセージ')).toBeInTheDocument();
    expect(screen.getByText('凶の過去メッセージ')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: '大吉' }));
    expect(screen.getByRole('button', { name: '大吉' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByText('大吉の過去メッセージ')).toBeInTheDocument();
    expect(screen.queryByText('凶の過去メッセージ')).not.toBeInTheDocument();

    // 該当がない運勢では案内文を表示する
    await user.click(screen.getByRole('button', { name: '中吉' }));
    expect(screen.getByText('該当する履歴はありません')).toBeInTheDocument();
    expect(screen.queryByText('大吉の過去メッセージ')).not.toBeInTheDocument();

    // すべてに戻すと全件表示される
    await user.click(screen.getByRole('button', { name: 'すべて' }));
    expect(screen.getByRole('button', { name: 'すべて' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByText('大吉の過去メッセージ')).toBeInTheDocument();
    expect(screen.getByText('凶の過去メッセージ')).toBeInTheDocument();

    // 履歴を消すと絞り込みも「すべて」にリセットされる
    await user.click(screen.getByRole('button', { name: '大吉' }));
    await user.click(screen.getByRole('button', { name: '履歴を消す' }));
    const draw = screen.getByRole('button', { name: 'おみくじを引く' });
    await user.click(draw);
    await user.click(draw);
    expect(screen.getByRole('button', { name: 'すべて' })).toHaveAttribute('aria-pressed', 'true');
  });
  it('直近30日間の大吉回数が表示され、履歴が空のときは表示しない', () => {
    vi.useFakeTimers();
    const now = new Date(2026, 11, 25, 12, 0);
    vi.setSystemTime(now);
    try {
      const { unmount } = render(<App />);
      expect(screen.queryByRole('heading', { name: '直近30日間の大吉' })).not.toBeInTheDocument();
      unmount();
      const daysAgo = (days: number) => {
        const date = new Date(now);
        date.setDate(date.getDate() - days);
        return date;
      };
      const item = (id: string, date: Date, grade: string) => ({
        id,
        drawnAt: date.getTime(),
        grade,
        message: 'm',
        categories: [],
      });
      localStorage.setItem(
        HISTORY_KEY,
        JSON.stringify({
          version: 1,
          items: [
            item('today', daysAgo(0), '大吉'),
            item('29-days-ago', daysAgo(29), '大吉'),
            item('30-days-ago', daysAgo(30), '大吉'),
          ],
        }),
      );
      render(<App />);
      expect(screen.getByRole('heading', { name: '直近30日間の大吉' })).toBeInTheDocument();
      expect(screen.getByText('直近30日間の大吉: 2回')).toBeInTheDocument();
    } finally {
      vi.useRealTimers();
    }
  });
  it('運勢ごとの直近出現日が表示され、履歴が空のときは表示しない', () => {
    const item = (id: string, drawnAt: number, grade: string) => ({
      id,
      drawnAt,
      grade,
      message: 'm',
      categories: [],
    });
    const { unmount } = render(<App />);
    expect(screen.queryByRole('heading', { name: '運勢ごとの直近出現日' })).not.toBeInTheDocument();
    unmount();
    localStorage.setItem(
      HISTORY_KEY,
      JSON.stringify({
        version: 1,
        items: [
          item('1', new Date(2026, 11, 20, 9, 0).getTime(), '吉'),
          item('2', new Date(2026, 11, 18, 15, 30).getTime(), '大吉'),
          item('3', new Date(2026, 11, 10, 9, 0).getTime(), '大吉'),
        ],
      }),
    );
    render(<App />);
    expect(screen.getByRole('heading', { name: '運勢ごとの直近出現日' })).toBeInTheDocument();
    const list = screen.getByRole('list', { name: '運勢ごとの直近出現日一覧' });
    expect(within(list).getByText('大吉 2026/12/18')).toBeInTheDocument();
    expect(within(list).getByText('吉 2026/12/20')).toBeInTheDocument();
    expect(within(list).getByText('凶 まだ出ていません')).toBeInTheDocument();
  });
  it('履歴をCSVコピーするとCSVがクリップボードへ入り、引き直すと表示が戻る', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    const user = userEvent.setup();
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    render(<App />);
    const draw = screen.getByRole('button', { name: 'おみくじを引く' });
    await user.click(draw);
    expect(screen.queryByRole('button', { name: '履歴をCSVコピー' })).not.toBeInTheDocument();
    await user.click(draw);
    const copyButton = screen.getByRole('button', { name: '履歴をCSVコピー' });
    expect(copyButton).toHaveAttribute('aria-live', 'polite');
    await user.click(copyButton);
    expect(writeText).toHaveBeenCalledTimes(1);
    const csv = writeText.mock.calls[0][0] as string;
    const lines = csv.split('\n');
    expect(lines[0]).toBe('日時,運勢,メッセージ,仕事運,金運,健康運,恋愛運');
    expect(lines).toHaveLength(3);
    expect(lines[1]).toContain(',大吉,');
    expect(
      await screen.findByRole('button', { name: '履歴をCSVコピーしました' }),
    ).toBeInTheDocument();
    await user.click(draw);
    expect(screen.getByRole('button', { name: '履歴をCSVコピー' })).toBeInTheDocument();
  });

  it('履歴のCSVコピーに失敗したら失敗を表示する', async () => {
    const writeText = vi.fn().mockRejectedValue(new Error('denied'));
    const user = userEvent.setup();
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    render(<App />);
    const draw = screen.getByRole('button', { name: 'おみくじを引く' });
    await user.click(draw);
    await user.click(draw);
    await user.click(screen.getByRole('button', { name: '履歴をCSVコピー' }));
    expect(
      await screen.findByRole('button', { name: '履歴をCSVコピーできませんでした' }),
    ).toBeInTheDocument();
  });
  it('運勢スコアの平均が表示され、履歴が空のときは表示しない', () => {
    const item = (id: string, grade: string) => ({
      id,
      drawnAt: new Date(2026, 11, 20, 9, 0).getTime(),
      grade,
      message: 'm',
      categories: [],
    });
    const { unmount } = render(<App />);
    expect(screen.queryByRole('heading', { name: '運勢スコアの平均' })).not.toBeInTheDocument();
    unmount();
    localStorage.setItem(
      HISTORY_KEY,
      JSON.stringify({
        version: 1,
        items: [item('1', '大吉'), item('2', '吉'), item('3', '凶')],
      }),
    );
    render(<App />);
    expect(screen.getByRole('heading', { name: '運勢スコアの平均' })).toBeInTheDocument();
    expect(screen.getByText('運勢スコア平均: 3.3点（大吉6点〜凶1点）')).toBeInTheDocument();
  });

  it('運勢スコアの中央値が表示され、履歴が空のときは表示しない', () => {
    const item = (id: string, grade: string) => ({
      id,
      drawnAt: new Date(2026, 11, 20, 9, 0).getTime(),
      grade,
      message: 'm',
      categories: [],
    });
    const { unmount } = render(<App />);
    expect(screen.queryByRole('heading', { name: '運勢スコアの中央値' })).not.toBeInTheDocument();
    unmount();
    localStorage.setItem(
      HISTORY_KEY,
      JSON.stringify({
        version: 1,
        items: [item('1', '大吉'), item('2', '吉'), item('3', '凶')],
      }),
    );
    render(<App />);
    expect(screen.getByRole('heading', { name: '運勢スコアの中央値' })).toBeInTheDocument();
    expect(screen.getByText('運勢スコア中央値: 3.0点（大吉6点〜凶1点）')).toBeInTheDocument();
  });

  it('運勢スコアの最大値が表示され、履歴が空のときは表示しない', () => {
    const item = (id: string, grade: string) => ({
      id,
      drawnAt: new Date(2026, 11, 20, 9, 0).getTime(),
      grade,
      message: 'm',
      categories: [],
    });
    const { unmount } = render(<App />);
    expect(screen.queryByRole('heading', { name: '運勢スコアの最大値' })).not.toBeInTheDocument();
    unmount();
    localStorage.setItem(
      HISTORY_KEY,
      JSON.stringify({
        version: 1,
        items: [item('1', '吉'), item('2', '中吉'), item('3', '凶')],
      }),
    );
    render(<App />);
    expect(screen.getByRole('heading', { name: '運勢スコアの最大値' })).toBeInTheDocument();
    expect(screen.getByText('運勢スコア最大値: 5点（大吉6点〜凶1点）')).toBeInTheDocument();
  });

  it('運勢スコアの最小値が表示され、履歴が空のときは表示しない', () => {
    const item = (id: string, grade: string) => ({
      id,
      drawnAt: new Date(2026, 11, 27, 9, 0).getTime(),
      grade,
      message: 'm',
      categories: [],
    });
    const { unmount } = render(<App />);
    expect(screen.queryByRole('heading', { name: '運勢スコアの最小値' })).not.toBeInTheDocument();
    unmount();
    localStorage.setItem(
      HISTORY_KEY,
      JSON.stringify({
        version: 1,
        items: [item('1', '吉'), item('2', '中吉'), item('3', '凶')],
      }),
    );
    render(<App />);
    expect(screen.getByRole('heading', { name: '運勢スコアの最小値' })).toBeInTheDocument();
    expect(screen.getByText('運勢スコア最小値: 1点（大吉6点〜凶1点）')).toBeInTheDocument();
  });

  it('連続で引いた日数が表示され、履歴が空のときは表示しない', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 11, 27, 12, 0));
    try {
      const { unmount } = render(<App />);
      expect(screen.queryByRole('heading', { name: '連続で引いた日数' })).not.toBeInTheDocument();
      unmount();
      const item = (id: string, day: number) => ({
        id,
        drawnAt: new Date(2026, 11, day, 9, 0).getTime(),
        grade: '吉',
        message: 'm',
        categories: [],
      });
      localStorage.setItem(
        HISTORY_KEY,
        JSON.stringify({ version: 1, items: [item('1', 27), item('2', 26), item('3', 25)] }),
      );
      render(<App />);
      expect(screen.getByRole('heading', { name: '連続で引いた日数' })).toBeInTheDocument();
      expect(screen.getByText('現在 3日連続')).toBeInTheDocument();
    } finally {
      vi.useRealTimers();
    }
  });

  it('履歴の月別件数が表示され、履歴が空のときは表示しない', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 11, 27, 12, 0));
    try {
      const { unmount } = render(<App />);
      expect(screen.queryByRole('heading', { name: '履歴の月別件数' })).not.toBeInTheDocument();
      unmount();
      const item = (id: string, month: number, day: number) => ({
        id,
        drawnAt: new Date(2026, month - 1, day, 9, 0).getTime(),
        grade: '吉',
        message: 'm',
        categories: [],
      });
      localStorage.setItem(
        HISTORY_KEY,
        JSON.stringify({
          version: 1,
          items: [item('1', 12, 20), item('2', 12, 1), item('3', 11, 15)],
        }),
      );
      render(<App />);
      expect(screen.getByRole('heading', { name: '履歴の月別件数' })).toBeInTheDocument();
      const monthly = screen.getByRole('list', { name: '履歴の月別件数一覧' });
      expect(within(monthly).getByText('2026/12 2件')).toBeInTheDocument();
      expect(within(monthly).getByText('2026/11 1件')).toBeInTheDocument();
    } finally {
      vi.useRealTimers();
    }
  });

  it('履歴が未来日時だけのときは月別件数に表示できる履歴がないと出す', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 11, 27, 12, 0));
    try {
      localStorage.setItem(
        HISTORY_KEY,
        JSON.stringify({
          version: 1,
          items: [
            {
              id: 'future',
              drawnAt: new Date(2027, 0, 1, 9, 0).getTime(),
              grade: '吉',
              message: 'm',
              categories: [],
            },
          ],
        }),
      );
      render(<App />);
      expect(screen.getByRole('heading', { name: '履歴の月別件数' })).toBeInTheDocument();
      expect(screen.getByText('表示できる履歴はありません')).toBeInTheDocument();
    } finally {
      vi.useRealTimers();
    }
  });

  it('履歴の最古日が表示され、履歴が空のときは表示しない', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 11, 27, 12, 0));
    try {
      const { unmount } = render(<App />);
      expect(screen.queryByRole('heading', { name: '履歴の最古日' })).not.toBeInTheDocument();
      unmount();
      const item = (id: string, month: number, day: number) => ({
        id,
        drawnAt: new Date(2026, month - 1, day, 9, 0).getTime(),
        grade: '吉',
        message: 'm',
        categories: [],
      });
      localStorage.setItem(
        HISTORY_KEY,
        JSON.stringify({ version: 1, items: [item('1', 12, 20), item('2', 11, 15)] }),
      );
      render(<App />);
      expect(screen.getByRole('heading', { name: '履歴の最古日' })).toBeInTheDocument();
      expect(screen.getByText('最古の履歴: 2026/11/15')).toBeInTheDocument();
    } finally {
      vi.useRealTimers();
    }
  });
});
