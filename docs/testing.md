# テスト構成ガイド

## テストライブラリ構成

| テスト種別 | ライブラリ | 用途 |
|-----------|-----------|------|
| ユニットテスト | Vitest | Zustand ストアのロジックテスト |
| コンポーネントテスト | React Testing Library | UIコンポーネントの動作テスト |
| E2Eテスト | Playwright | ユーザーフロー全体のテスト |

### 選定理由

#### Vitest
- Viteとのネイティブ統合により高速な実行
- Jest互換APIで学習コストが低い
- ESMをネイティブサポート
- ホットモジュールリロード対応で開発体験が良好

#### React Testing Library
- ユーザーの視点からテストを記述
- 実装詳細ではなく動作をテスト
- アクセシビリティを意識したクエリ
- Vitestとの組み合わせが容易

#### Playwright
- クロスブラウザ対応（Chromiumを使用）
- 自動待機機能で安定したテスト
- 強力なセレクタとアサーション
- UIモードでデバッグが容易

---

## テスト実行方法

### ユニット/コンポーネントテスト

```bash
# 全テスト実行（watchモード）
npm test

# 単発実行
npm test -- --run

# カバレッジ付きで実行
npm run test:coverage

# 特定ファイルのみ実行
npm test -- src/stores/__tests__/dateStore.test.ts
```

### E2Eテスト

```bash
# 全E2Eテスト実行
npm run test:e2e

# UIモードで実行（デバッグ用）
npm run test:e2e:ui

# 特定テストのみ実行
npx playwright test e2e/schedule.spec.ts

# ヘッドフルモードで実行
npx playwright test --headed
```

#### Tauri アプリケーションでの E2E テスト

このプロジェクトは Tauri（Rust + React）で構築されています。E2E テストの実行環境によって動作が異なります。

**フロントエンドのみのテスト（`npm run dev`）:**
- Vite 開発サーバー（`http://localhost:1420`）に対してテスト実行
- Tauri バックエンド（Rust）の機能は利用不可
- データベース操作などは Tauri の `invoke` が失敗するため、UI のみのテストに限定

**フルスタックテスト（`npm run tauri dev`）:**
- Tauri アプリケーション全体を起動
- Rust バックエンドの機能（SQLite データベース等）が利用可能
- 実際のユーザー操作に近いテストが可能

```bash
# フロントエンドのみでE2Eテスト
npm run dev &
npm run test:e2e

# Tauriアプリ全体でE2Eテスト（バックエンド機能を含む）
npm run tauri dev &
# 別ターミナルで
npm run test:e2e
```

> **注意**: 現在の E2E テストは `playwright.config.ts` で `npm run dev` を webServer として設定しています。Tauri バックエンドが必要なテストを実行する場合は、手動で `npm run tauri dev` を起動し、`webServer` 設定をコメントアウトするか、既存のサーバーを再利用する設定に変更してください。

---

## テストファイル配置規則

### ディレクトリ構造

```
src/
├── components/
│   ├── common/
│   │   ├── DatePicker.tsx
│   │   └── __tests__/
│   │       └── DatePicker.test.tsx
│   ├── schedule/
│   │   ├── ScheduleBlock.tsx
│   │   └── __tests__/
│   │       └── ScheduleBlock.test.tsx
│   └── todo/
│       ├── TodoItem.tsx
│       └── __tests__/
│           └── TodoItem.test.tsx
├── stores/
│   ├── dateStore.ts
│   ├── scheduleStore.ts
│   ├── todoStore.ts
│   └── __tests__/
│       ├── dateStore.test.ts
│       ├── scheduleStore.test.ts
│       └── todoStore.test.ts
├── test/
│   └── setup.ts
e2e/
├── schedule.spec.ts
├── todo.spec.ts
└── navigation.spec.ts
```

### 命名規則

- ユニットテスト: `*.test.ts`
- コンポーネントテスト: `*.test.tsx`
- E2Eテスト: `*.spec.ts`

### 配置ルール

1. **ユニット/コンポーネントテスト**
   - テスト対象ファイルと同じディレクトリ内の `__tests__/` フォルダに配置
   - ファイル名は `{対象ファイル名}.test.{ts|tsx}`

2. **E2Eテスト**
   - プロジェクトルートの `e2e/` フォルダに配置
   - 機能単位でファイルを分割

---

## モック戦略

### Tauri API のモック

Tauri の `invoke` 関数は `src/test/setup.ts` でグローバルにモックされています。

```typescript
// src/test/setup.ts
import { vi } from "vitest";

vi.mock("@tauri-apps/api/core", () => ({
  invoke: vi.fn(),
}));
```

### データベース関数のモック

各テストファイルで必要に応じてデータベース関数をモックします。

```typescript
// 例: scheduleStore.test.ts
vi.mock("../../lib/database", () => ({
  getSchedulesByDate: vi.fn(),
  createSchedule: vi.fn(),
  updateSchedule: vi.fn(),
  deleteSchedule: vi.fn(),
}));

import { getSchedulesByDate } from "../../lib/database";

const mockGetSchedulesByDate = vi.mocked(getSchedulesByDate);

// テスト内でモックの戻り値を設定
mockGetSchedulesByDate.mockResolvedValue([
  { id: 1, title: "Test", /* ... */ }
]);
```

### Zustand ストアのモック

コンポーネントテストでは、ストアをモックしてコンポーネントを分離してテストします。

```typescript
// 例: TodoItem.test.tsx
const mockEditTodo = vi.fn();
const mockToggleTodo = vi.fn();

vi.mock("../../../stores/todoStore", () => ({
  useTodoStore: () => ({
    editTodo: mockEditTodo,
    toggleTodo: mockToggleTodo,
  }),
}));
```

### ストア状態のリセット

ユニットテストでは、各テスト前にストアの状態をリセットします。

```typescript
beforeEach(() => {
  // ストアを初期状態にリセット
  useScheduleStore.setState({
    schedules: [],
    loading: false,
  });
  vi.clearAllMocks();
});
```

---

## ベストプラクティス

### 1. テストの独立性
- 各テストは他のテストに依存しない
- `beforeEach` でモックとストア状態をリセット

### 2. ユーザー中心のテスト
- 実装詳細ではなくユーザーの操作をテスト
- `getByRole`, `getByText` などのアクセシブルなクエリを優先

### 3. 非同期処理の適切な待機
- `waitFor` を使用して非同期更新を待つ
- 不要な `setTimeout` や固定待機を避ける

### 4. エラーケースのテスト
- 正常系だけでなくエラーケースもテスト
- API エラー時の graceful な処理を確認

---

## トラブルシューティング

### テストが不安定な場合
- `waitFor` のタイムアウトを調整
- 非同期処理の完了を適切に待機しているか確認

### モックが機能しない場合
- `vi.mock` がファイルのトップレベルにあるか確認
- インポート順序を確認（モックはインポート前に設定）

### E2Eテストの失敗
- 開発サーバーが起動しているか確認
- ブラウザがインストールされているか確認 (`npx playwright install chromium`)
- Tauri バックエンドが必要な機能をテストする場合は `npm run tauri dev` で起動

### Tauri 関連のエラー

**`invoke` が undefined または失敗する場合:**
- ユニット/コンポーネントテスト: `src/test/setup.ts` で Tauri API がモックされているか確認
- E2E テスト: Tauri アプリ（`npm run tauri dev`）で起動しているか確認。`npm run dev` のみではバックエンド機能は利用不可

**データベース操作が動作しない場合:**
- E2E テストで実際のデータベース操作をテストする場合は `npm run tauri dev` が必要
- ユニットテストではデータベース関数をモックして使用
