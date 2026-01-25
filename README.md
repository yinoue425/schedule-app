# Schedule App

![PR Tests](https://github.com/yinoue425/schedule-app/actions/workflows/pr-tests.yml/badge.svg)

日付ごとのスケジュールとTODOを管理するデスクトップアプリケーションです。

## 主な機能

- **スケジュール管理**: 時間軸に沿ったスケジュールブロックの作成・編集
- **TODO管理**: 日付ごとのタスク管理
- **日付切り替え**: カレンダーから日付を選択して表示切り替え
- **自動タスク引き継ぎ**: 未完了のタスクは自動的に次の日付に引き継がれる
- **データ削除**: 日付ごとのスケジュールとタスクを一括削除

## 技術スタック

- **Tauri 2**: クロスプラットフォームデスクトップアプリケーションフレームワーク
- **React 19**: UIライブラリ
- **TypeScript**: 型安全な開発
- **Tailwind CSS 4**: モダンなスタイリング
- **Zustand**: シンプルな状態管理
- **date-fns**: 日付操作ライブラリ

## 開発環境

### 必要なツール

- Node.js (LTS推奨)
- Rust
- システム依存のライブラリ（Tauriの要件）

### セットアップ

```bash
# 依存関係のインストール
npm install

# 開発サーバー起動
npm run dev

# ビルド
npm run build
```

### テスト

```bash
# ユニットテスト
npm test

# テストカバレッジ
npm run test:coverage

# E2Eテスト
npm run test:e2e

# E2EテストUI
npm run test:e2e:ui
```

## 推奨開発環境

- [VS Code](https://code.visualstudio.com/)
- [Tauri Extension](https://marketplace.visualstudio.com/items?itemName=tauri-apps.tauri-vscode)
- [rust-analyzer](https://marketplace.visualstudio.com/items?itemName=rust-lang.rust-analyzer)
