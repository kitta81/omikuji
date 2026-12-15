import { render, screen } from '@testing-library/react';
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
    expect(screen.getByText('大吉 1回')).toBeInTheDocument();
    expect(screen.getByText('凶 0回')).toBeInTheDocument();
  });
});
