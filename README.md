# おみくじ

![coverage](https://img.shields.io/endpoint?url=https%3A%2F%2Fraw.githubusercontent.com%2Fkitta81%2Fomikuji%2Fmetrics%2Fmetrics%2Fbadge.json)

ボタンを押すと運勢（大吉・中吉・小吉・吉・末吉・凶）と一言メッセージ、項目別の運勢（仕事運・金運・健康運・恋愛運）をランダム表示するおみくじ。引いた結果の履歴はブラウザの localStorage に保存されるため、再訪時にも見返せる。バックエンドはない。

公開先: https://kitta81.github.io/omikuji/

## 開発ルール

開発の進め方・規約は [AGENTS.md](AGENTS.md) にまとめています。作業前に必ず目を通してください。タスク別の手順書は [docs/skills/](docs/skills/) にあります。機能仕様は [docs/spec.md](docs/spec.md)、設計は [docs/design.md](docs/design.md) が正です。

## 開発

最初に依存関係をインストールしてください。

- `npm ci` — 依存関係のインストール（初回のみ）
- `npm run dev` — 開発サーバー
- `npm run typecheck` — 型チェック（tsc）
- `npm test` — テスト（Vitest + React Testing Library）
- `npm run test:coverage` — カバレッジ付きテスト
- `npm run build` — ビルド（`dist/` に出力）
- `npm run test:e2e` — E2Eテスト（Playwright、要ブラウザ）

## 機能

- 「おみくじを引く」ボタンで運勢と一言メッセージ、項目別運勢をランダム表示する
- 総合運勢と項目別レベルは重み付き抽選（大吉や絶好調は少し出にくい）
- 引いた結果の履歴を最大20件まで保存し、再訪時に復元される。履歴はまとめて消せる
- 直近7日間の運勢推移（同じ日は最新1件）と、履歴全体の運勢別集計を表示する
- PWA（ホーム画面に追加可能）

## リリース

- バージョン管理と変更履歴（CHANGELOG）の生成には release-please を使用する
- コミットメッセージの先頭に `feat:`（新機能）、`fix:`（修正）などの種別を付けると、バージョン番号と変更履歴に反映される

## CI/CD

- PR 作成時：GitHub Actions（CI）が型チェック・Lint・カバレッジ付きテスト・ビルド・E2Eテストを実行し、カバレッジレポートをアーティファクトに保存
- README 上部のバッジで最新のカバレッジ（lines）を表示（metrics ブランチの `metrics/badge.json` から自動更新。色は 90%以上で緑、80%以上で黄、それ以下で赤）
- PR 作成時：プレビュー環境が自動で用意され、確認用URLがPRにコメントされる
- main へのマージ時：GitHub Pages（gh-pages ブランチ）へ自動デプロイ
