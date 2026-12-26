# おみくじ 設計書

この文書は、おみくじの設計・構成の「正」である。機能の振る舞いについては [spec.md](spec.md)、開発のルールと手順については [AGENTS.md](../AGENTS.md) と [docs/skills/](skills/) を参照。

## 1. 全体構成

- シングルページアプリケーション（SPA）。ビルド成果物は静的ファイルのみで、GitHub Pages（`/omikuji/`）から配信される。バックエンドはない
- React + Vite + TypeScript。UIは Mantine。独自CSSは持たない
- 保存するのは引いた結果の履歴のみで、localStorage に置く。外部サービスとの通信は行わない
- PWA対応（vite-plugin-pwa、自動更新）

| ファイル                                 | 主な公開物                                                                                                                                                                                                    | 役割                                                                                                                                                                         |
| ---------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/domain/types.ts`                    | `OmikujiResult` / `FortuneGrade` / `CategoryLevel`                                                                                                                                                            | データの形の定義                                                                                                                                                             |
| `src/domain/logic.ts`                    | `drawOmikuji` / `addToHistory` / `countByGrade` / `countByGradeForMonth` / `countByGradeForYear` / `recentFortuneTrend` / `daikichiStreak` / `gradeRates` / `averageGradeScore` / `lastDaikichiAt` / `latestDrawnAtByGrade` / `countDaikichiLast30Days` / `consecutiveDrawDays` / `countHistoryByMonth` / `formatDrawnDate` / `formatDrawnAt` / `formatResultForCopy` / `formatHistoryForCopy` / `formatHistoryAsCsv` / `filterHistoryByGrade` / `FORTUNE_GRADES` | 抽選・履歴追加・運勢別集計（全体・今月分・今年分）・直近7日間の推移・大吉の連続記録・運勢別出現率・運勢スコアの平均・最後の大吉・運勢ごとの直近出現日・直近30日間の大吉回数・連続で引いた日数・履歴の月別件数・日時整形・コピー用テキスト整形（直近1件・履歴全件・履歴CSV）・履歴の運勢別絞り込み。すべて純粋関数で、乱数は引数で渡す |
| `src/domain/storage.ts`                  | `loadHistory` / `saveHistory` / `parseHistory`                                                                                                                                                                | localStorage への保存・読み込みと、壊れたデータの防御                                                                                                                        |
| `src/components/ResultCard.tsx`          | `ResultCard`                                                                                                                                                                                                  | 直近の結果の表示（運勢・メッセージ・項目別運勢）と結果のコピー                                                                                                               |
| `src/components/DaikichiCelebration.tsx` | `DaikichiCelebration`                                                                                                                                                                                         | 大吉のときだけのお祝い表示と紙吹雪風の装飾（reduced-motion 時は静的表示）                                                                                                    |
| `src/components/HistoryList.tsx`         | `HistoryList`                                                                                                                                                                                                 | 履歴一覧の表示                                                                                                                                                               |
| `src/components/HistoryCopyButton.tsx`   | `HistoryCopyButton`                                                                                                                                                                                           | 履歴全件のまとめコピーボタン（成否表示は直近結果の id に紐付け）                                                                                                             |
| `src/components/HistoryCsvCopyButton.tsx` | `HistoryCsvCopyButton`                                                                                                                                                                                        | 履歴全件のCSVコピーボタン（成否表示は直近結果の id に紐付け）                                                                                                               |
| `src/components/GradeCounts.tsx`         | `GradeCounts`                                                                                                                                                                                                 | 履歴全体の運勢別集計の表示                                                                                                                                                   |
| `src/components/MonthlyGradeCounts.tsx`  | `MonthlyGradeCounts`                                                                                                                                                                                          | 今月分の運勢別集計と合計回数の表示                                                                                                                                           |
| `src/components/YearlyGradeCounts.tsx`   | `YearlyGradeCounts`                                                                                                                                                                                           | 今年分の運勢別集計と合計回数の表示                                                                                                                                           |
| `src/components/MonthlyHistoryCounts.tsx` | `MonthlyHistoryCounts` | 履歴の月別件数（新しい月順）の表示 |
| `src/components/ConsecutiveDrawDays.tsx` | `ConsecutiveDrawDays` | 連続で引いた日数（現在何日連続か）の表示 |
| `src/components/DaikichiStreak.tsx`      | `DaikichiStreak`                                                                                                                                                                                              | 大吉の連続記録（現在の連続・最長記録）の表示                                                                                                                                 |
| `src/components/GradeRates.tsx`        | `GradeRates`                                                                                                                                                                                                 | 履歴全体の運勢別出現率（回数と%）の表示                                                                                                                                      |
| `src/components/GradeScoreAverage.tsx`  | `GradeScoreAverage`                                                                                                                                                                                           | 運勢スコア（大吉6点〜凶1点）の平均表示                                                                                                                                                                       |
| `src/components/LastDaikichi.tsx`      | `LastDaikichi`                                                                                                                                                                                               | 最後に大吉が出た日の表示                                                                                                                                                     |
| `src/components/LatestByGrade.tsx`      | `LatestByGrade`                                                                                                                                                                                               | 運勢ごとの直近出現日（未出現含む）の表示                                                                                                                                                                     |
| `src/components/RecentDaikichiCount.tsx` | `RecentDaikichiCount`                                                                                                                                                    | 直近30日間の大吉回数の表示                                                                                                                                                   |
| `src/components/FortuneTrend.tsx`        | `FortuneTrend`                                                                                                                                                                                                | 直近7日間の運勢推移の表示                                                                                                                                                    |
| `src/App.tsx`                            | `App` コンポーネント                                                                                                                                                                                          | 組み立て専用。履歴の状態、抽選の実行、保存の同期                                                                                                                             |
| `src/main.tsx`                           | —                                                                                                                                                                                                             | エントリポイント                                                                                                                                                             |

## 2. 状態と更新

- 履歴は React の state で持ち、初期値は localStorage から読み込む。新しい順に並んだ配列で、先頭が直近の結果
- 「おみくじを引く」で `drawOmikuji(Math.random, id, Date.now())` を実行し、`addToHistory` で先頭に追加する
- 履歴が変わるたびに localStorage へ保存する（`useEffect`）
- 「履歴を消す」で履歴を空にする
- 履歴一覧の運勢別絞り込みは `App` の state（`gradeFilter`、null は「すべて」）で持ち、保存しない。表示は `filterHistoryByGrade(past, gradeFilter)` で導出し、直近の結果カード・各種集計には適用しない。該当なしのときは案内文を表示する。履歴を消すと絞り込みも null に戻す
- 結果のコピーは `formatResultForCopy` で整形したテキストを `navigator.clipboard.writeText` で書き込む。コピー成否の表示はコピーした結果オブジェクトに紐付け、新しい結果では初期表示に戻る
- 履歴のまとめコピーは `HistoryCopyButton` が `formatHistoryForCopy`（見出し＋各結果を新しい順に空行区切り）で整形したテキストを書き込む。成否表示は直近結果の id に紐付け、引き直して直近結果が変わると初期表示に戻る。ボタンは履歴一覧が表示されるとき（2件以上）だけ出す
- 履歴のCSVコピーは `HistoryCsvCopyButton` が `formatHistoryAsCsv`（ヘッダー＋全件を新しい順、RFC 4180 形式のエスケープ）で整形したテキストを書き込む。成否表示と表示条件は履歴のまとめコピーと同じ（直近結果の id に紐付け、2件以上で表示）
- 大吉演出は `ResultCard` が直近の結果の運勢が大吉のときだけ `DaikichiCelebration` を描画する（結果IDを key にし、引き直すたびに再生する）。紙吹雪は自前CSSを持たず Web Animations API（`Element.animate`）で動かし、装飾要素は `aria-hidden` にする。`useReducedMotion`（`@mantine/hooks`）で `prefers-reduced-motion: reduce` を初回描画から判定し、その場合はアニメーションせず静的表示のみにする。演出の状態は保存データに持たず、履歴スキーマ（v1）は変えない

## 3. 抽選の計算

- 総合運勢と項目別レベルは重み付き抽選（`pickWeighted`）。乱数は `[0, 1)` を返す関数を引数で受け取り、テストでは固定値や列を注入する
- 乱数の消費順は 総合運勢 → メッセージ → 項目別運勢（項目順）で固定する
- 重みテーブルとメッセージ候補は `src/domain/logic.ts` 内に持ち、仕様書の数値と一致させる
- 履歴の上限は `MAX_HISTORY = 20` 件
- 運勢別集計は `countByGrade` が履歴全体から導出する。保存データには持たず、0回の運勢も含めて大吉から凶の順に返す
- 今月の運勢集計は `countByGradeForMonth(history, now)` が履歴から導出し、保存データには持たない。`now` と同じローカル年月に引いた分だけを数え、未来日時の履歴は含めない。合計回数と運勢ごとの回数（0回含む）を返し、画面側は履歴が空のとき節自体を表示しない
- 今年の運勢集計は `countByGradeForYear(history, now)` が履歴から導出し、保存データには持たない。`now` と同じローカル年に引いた分だけを数え、未来日時の履歴は含めない。合計回数と運勢ごとの回数（0回含む）を返し、画面側は履歴が空のとき節自体を表示しない。履歴上限20件の範囲での集計になる
- 履歴の月別件数は `countHistoryByMonth(history, now)` が履歴から導出し、保存データには持たない。引いたローカル年月ごとに集計して新しい月順に返し、履歴にない月と未来日時の履歴は含めない。未来日時しかなければ空配列で、画面側は「表示できる履歴はありません」と表示する。履歴が空のときは節自体を表示しない。履歴上限20件の範囲での集計になる
- 連続で引いた日数は `consecutiveDrawDays(history, now)` が履歴から導出し、保存データには持たない。今日引いていれば今日から、なければ昨日から遡り、引いたローカル日付が連続する日数を数える（同日複数回は1日、未来日時は除外、最後が2日以上前なら0）。画面側は履歴が空のとき節自体を表示しない。履歴上限20件の範囲での判定になる
- 大吉の連続記録は `daikichiStreak(history)` が履歴（新しい順）から導出し、保存データには持たない。現在の連続は先頭から大吉が続く件数、最長記録は履歴内の最大連続件数で、画面側は履歴が空のとき節自体を表示しない。履歴上限20件の範囲での判定になる
- 運勢別出現率は `gradeRates(history)` が履歴全体から導出し、保存データには持たない。rate は回数/履歴総数を%で小数第1位に丸め、履歴が空なら全て0。画面側は履歴が空のとき節自体を表示しない
- 運勢スコアの平均は `averageGradeScore(history)` が履歴全体から導出し、保存データには持たない。スコアは大吉6点から凶1点までで、平均は小数第1位に丸める。履歴が空なら `null` で、画面側は節自体を表示しない。履歴上限20件の範囲での集計になる
- 最後の大吉は `lastDaikichiAt(history)` が履歴から導出し、保存データには持たない。並びに依存せず最も新しい大吉の `drawnAt` を返し、大吉がなければ `null`。表示は `formatDrawnDate` で日付のみに整形し、画面側は履歴が空のとき節自体を表示しない。履歴上限20件の範囲での判定になる
- 運勢ごとの直近出現日は `latestDrawnAtByGrade(history)` が履歴全体から導出し、保存データには持たない。運勢ごとに最も新しい `drawnAt` を返し（未出現は `null`）、大吉から凶の順に並べる。表示は `formatDrawnDate` で日付のみに整形し、画面側は履歴が空のとき節自体を表示しない。履歴上限20件の範囲での判定になる
- 直近30日間の大吉回数は `countDaikichiLast30Days(history, now)` が履歴から導出し、保存データには持たない。今日を含む29日前〜今日（ローカル日付）に引いた大吉だけを数え、30日以上前と未来日時は含めない。画面側は履歴が空のとき節自体を表示しない。履歴上限20件の範囲での集計になる
- 直近7日間の推移は `recentFortuneTrend(history, now)` が履歴から導出し、保存データには持たない。`now` は引数で渡してテスト可能にする。今日を含む7日分を古い順に返し、日付の判定は端末のローカル日付で行う
- 同じ日に複数回引いた場合は、その日の最新1件（`drawnAt` が最も新しいもの。同時刻の場合は履歴でより新しい位置にあるもの）だけを使う。7日より前・未来の日付は対象外で、引いていない日は `grade: null` として「—」で表示する。履歴が空・7日未満でも常に7日分を返し、画面側は履歴が空のとき推移の節自体を表示しない

## 4. 保存スキーマ

- キーは `omikuji-history`、形式は `{ version: 1, items: [...] }`（`SCHEMA_VERSION = 1`）
- 読み込みは防御的に行う。壊れたJSON・未知のバージョンは空配列、不正な要素（型違い・未知の運勢やレベル）は除いて読み込む
- スキーマを変えるときは AGENTS.md の「スキーマ変更の作法」に従い、旧形式からの移行とテストを入れる

## 5. テスト

- ロジック（抽選の重み境界・履歴の上限・日時整形）と保存（読み書き・壊れたデータ）は純粋関数として単体テストする。乱数はスタブを注入して決定的にする
- 画面は React Testing Library で、抽選表示・復元・履歴表示・履歴削除を確認する（`Math.random` をモックして固定する）
- カバレッジ閾値は全項目90%。E2E（Playwright）は引く→再読み込みで復元、の流れを確認する

## 6. 配信・CI・リリース

- デプロイは GitHub Actions から gh-pages ブランチへ（deploy.yml）。PRプレビューも gh-pages 方式前提（preview.yml）
- CI（ci.yml）は型チェック・Lint・カバレッジ付きテスト・ビルド・E2E・npm audit。CodeQL は別ワークフロー
- バージョン管理と CHANGELOG は release-please。リリースPRのマージ条件は AGENTS.md の「リリース方針」を参照
- 死活監視（uptime.yml）の対象は公開サイト1つ: おみくじ（https://kitta81.github.io/omikuji/）
- メトリクス履歴は metrics ブランチに記録し、README のカバレッジバッジに使う

## 7. バックエンド・エラー監視を使わない判断

- テンプレート元（todo-app）には Supabase 同期と Sentry があるが、このアプリは端末内だけで完結する小さな道具のため、どちらも外した
- 環境変数は不要（`.env.example` 参照）。deploy.yml でも環境変数を渡さない
- 将来必要になったら、ユーザーの判断を仰いでから導入する
