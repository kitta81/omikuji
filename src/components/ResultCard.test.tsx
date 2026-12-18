import { MantineProvider } from '@mantine/core';
import { render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { FortuneGrade, OmikujiResult } from '../domain/types';
import { ResultCard } from './ResultCard';

const makeResult = (grade: FortuneGrade): OmikujiResult => ({
  id: `id-${grade}`,
  drawnAt: new Date(2026, 11, 19, 9, 0).getTime(),
  grade,
  message: 'テストメッセージ',
  categories: [{ label: '仕事運', level: '好調' }],
});

const renderCard = (grade: FortuneGrade) =>
  render(
    <MantineProvider>
      <ResultCard result={makeResult(grade)} />
    </MantineProvider>,
  );

const mockReducedMotion = (reduced: boolean) => {
  window.matchMedia = (query: string): MediaQueryList =>
    ({
      matches: reduced && query.includes('prefers-reduced-motion'),
      media: query,
      onchange: null,
      addListener: () => undefined,
      removeListener: () => undefined,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
      dispatchEvent: () => false,
    }) as MediaQueryList;
};

describe('ResultCard 大吉演出', () => {
  const originalMatchMedia = window.matchMedia;
  const originalAnimate = Element.prototype.animate;

  afterEach(() => {
    window.matchMedia = originalMatchMedia;
    if (originalAnimate) {
      Element.prototype.animate = originalAnimate;
    } else {
      delete (Element.prototype as Partial<Element>).animate;
    }
    vi.restoreAllMocks();
  });

  it('大吉のときだけお祝い表示と装飾が出て、アニメーションが実行される', () => {
    mockReducedMotion(false);
    const animate = vi.fn().mockReturnValue({ cancel: vi.fn() });
    Element.prototype.animate = animate as unknown as typeof Element.prototype.animate;

    const { container } = renderCard('大吉');

    expect(screen.getByText('大吉です！おめでとうございます')).toBeInTheDocument();
    const decoration = container.querySelector('[data-daikichi-celebration]');
    expect(decoration).not.toBeNull();
    expect(decoration).toHaveAttribute('aria-hidden', 'true');
    expect(animate).toHaveBeenCalled();
  });

  it('大吉以外のときはお祝い表示も装飾も出ない', () => {
    mockReducedMotion(false);
    const animate = vi.fn().mockReturnValue({ cancel: vi.fn() });
    Element.prototype.animate = animate as unknown as typeof Element.prototype.animate;

    const { container } = renderCard('吉');

    expect(screen.queryByText('大吉です！おめでとうございます')).not.toBeInTheDocument();
    expect(container.querySelector('[data-daikichi-celebration]')).toBeNull();
    expect(animate).not.toHaveBeenCalled();
  });

  it('prefers-reduced-motion のときは静的表示のみでアニメーションしない', () => {
    mockReducedMotion(true);
    const animate = vi.fn().mockReturnValue({ cancel: vi.fn() });
    Element.prototype.animate = animate as unknown as typeof Element.prototype.animate;

    const { container } = renderCard('大吉');

    expect(screen.getByText('大吉です！おめでとうございます')).toBeInTheDocument();
    expect(container.querySelector('[data-daikichi-celebration]')).not.toBeNull();
    expect(animate).not.toHaveBeenCalled();
  });
});
