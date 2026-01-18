# GitHub Actions ワークフロー

## 概要

このリポジトリでは、GitHub Actionsを使用してPull Request作成時に自動的にテストを実行します。

## ワークフロー: PR Tests

**ファイル**: `.github/workflows/pr-tests.yml`

### トリガー条件

- 全ブランチでPull Request作成時・更新時に実行

### ジョブ構成

#### 1. Unit Tests (ユニットテスト)

React コンポーネント、ストア、ビジネスロジックのユニットテストを実行します。

**実行内容**:
- Node.js 20 環境のセットアップ
- 依存関係のインストール（`npm ci`）
- Vitestによるユニットテスト実行
- カバレッジレポートの生成
- カバレッジレポートのアーティファクト保存（7日間保持）

**使用ツール**:
- Vitest
- React Testing Library

**実行コマンド**:
```bash
npm run test -- --run
npm run test:coverage -- --run
```

**成果物**:
- カバレッジレポート（HTML形式）: `coverage/`

#### 2. E2E Tests (エンドツーエンドテスト)

実際のブラウザ環境でアプリケーション全体の動作を検証します。

**実行内容**:
- Node.js 20 環境のセットアップ
- 依存関係のインストール（`npm ci`）
- Playwright Chromium ブラウザのインストール
- E2Eテスト実行（開発サーバー自動起動）
- テストレポートのアーティファクト保存（7日間保持）

**使用ツール**:
- Playwright
- Chromium ブラウザ

**実行コマンド**:
```bash
npm run test:e2e
```

**テスト対象**:
- `e2e/navigation.spec.ts`: 日付ナビゲーション
- `e2e/schedule.spec.ts`: スケジュール管理
- `e2e/todo.spec.ts`: TODO管理

**成果物**:
- Playwrightテストレポート（HTML形式）: `playwright-report/`

**注意事項**:
- Playwright設定で開発サーバー（`npm run dev`）が自動起動されます
- テスト実行後、自動的にサーバーは停止します

#### 3. Rust Tests (Rustテスト)

Tauri バックエンドの Rust コードのテストを実行します。

**実行内容**:
- Rust Stable ツールチェーンのセットアップ
- Cargo依存関係のキャッシュ（レジストリ、Git、ビルド成果物）
- Tauriシステム依存関係のインストール
- Rust テスト実行

**使用ツール**:
- Cargo
- Rust Stable

**実行コマンド**:
```bash
cd src-tauri
cargo test --verbose
```

**システム依存関係**:
- libwebkit2gtk-4.1-dev
- build-essential
- libssl-dev
- libayatana-appindicator3-dev
- librsvg2-dev

## テストレポートの確認方法

### カバレッジレポート

1. GitHub PR ページの「Checks」タブを開く
2. 「Unit Tests」ジョブを選択
3. 「Artifacts」セクションから `coverage-report` をダウンロード
4. ダウンロードしたファイルを解凍
5. `index.html` をブラウザで開く

### Playwrightレポート

1. GitHub PR ページの「Checks」タブを開く
2. 「E2E Tests」ジョブを選択
3. 「Artifacts」セクションから `playwright-report` をダウンロード
4. ダウンロードしたファイルを解凍
5. `index.html` をブラウザで開く

## ローカルでの実行

### ユニットテスト

```bash
# テスト実行
npm run test

# カバレッジ付き
npm run test:coverage
```

### E2Eテスト

```bash
# ヘッドレスモードで実行
npm run test:e2e

# UIモード（開発時に便利）
npm run test:e2e:ui
```

### Rustテスト

```bash
cd src-tauri
cargo test
```

## トラブルシューティング

### E2Eテストが失敗する場合

1. Playwrightレポートをダウンロードして詳細を確認
2. スクリーンショットやビデオを確認（失敗時に自動保存）
3. ローカルで `npm run test:e2e:ui` を実行して再現

### ユニットテストが失敗する場合

1. カバレッジレポートで失敗したテストを確認
2. ローカルで `npm run test` を実行して詳細確認
3. `npm run test -- --reporter=verbose` で詳細ログ出力

### Rustテストが失敗する場合

1. GitHub Actions のログで詳細エラーを確認
2. ローカルで `cd src-tauri && cargo test` を実行
3. `cargo test -- --nocapture` でprintデバッグ出力を確認

## パフォーマンス最適化

### キャッシュ戦略

**Node.js依存関係**:
- `actions/setup-node@v4` の `cache: 'npm'` で自動キャッシュ
- `package-lock.json` をキーに使用

**Cargo依存関係**:
- `~/.cargo/registry`: Cargoレジストリキャッシュ
- `~/.cargo/git`: Git依存関係キャッシュ
- `src-tauri/target`: ビルド成果物キャッシュ
- `Cargo.lock` をキーに使用

### 並列実行

3つのジョブは並列実行されるため、テスト時間を短縮できます。

## セキュリティ

### git-secrets連携

GitHub Actionsでのコミットは、ローカルと同様にgit-secretsによるチェックを受けます。機密情報が含まれるコミットはブロックされます。

詳細は [git-secrets-setup.md](./git-secrets-setup.md) を参照してください。

## 参考リンク

- [Vitest Documentation](https://vitest.dev/)
- [Playwright Documentation](https://playwright.dev/)
- [Tauri Testing Guide](https://tauri.app/v1/guides/testing/)
- [GitHub Actions Documentation](https://docs.github.com/en/actions)
