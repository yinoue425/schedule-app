# Schedule App 実装計画

## 概要
Tauri + React + SQLiteを使用した日次スケジュール・TODO管理デスクトップアプリ

## 技術スタック

| 項目 | 技術 |
|------|------|
| フレームワーク | Tauri v2 |
| フロントエンド | React + TypeScript + Vite |
| スタイリング | Tailwind CSS v4 |
| 状態管理 | Zustand |
| 日付処理 | date-fns |
| データベース | SQLite (tauri-plugin-sql) |

## ディレクトリ構造

```
schedule-app/
├── src/                          # React frontend
│   ├── components/
│   │   ├── layout/
│   │   │   └── Header.tsx        # 日付選択メニュー
│   │   ├── schedule/
│   │   │   ├── ScheduleView.tsx  # 予定設定コンテナ
│   │   │   ├── TimeGrid.tsx      # 7:00-24:00 タイムグリッド
│   │   │   └── ScheduleBlock.tsx # 個別予定ブロック
│   │   └── todo/
│   │       ├── TodoList.tsx      # TODOリストコンテナ
│   │       └── TodoItem.tsx      # 個別TODOアイテム
│   ├── stores/
│   │   ├── scheduleStore.ts      # 予定状態管理
│   │   ├── todoStore.ts          # TODO状態管理
│   │   └── dateStore.ts          # 選択日付管理
│   ├── lib/
│   │   └── database.ts           # SQLラッパー
│   ├── types/
│   │   └── index.ts              # 型定義
│   ├── App.tsx                   # メインレイアウト
│   ├── App.css                   # グローバルスタイル
│   └── main.tsx                  # エントリーポイント
├── src-tauri/
│   ├── src/
│   │   ├── main.rs               # Tauriエントリーポイント
│   │   └── lib.rs                # プラグイン設定・マイグレーション
│   ├── capabilities/
│   │   └── default.json          # 権限設定
│   ├── Cargo.toml                # Rust依存関係
│   └── tauri.conf.json           # Tauri設定
├── package.json
├── vite.config.ts
└── tsconfig.json
```

## データベーススキーマ

```sql
-- schedules テーブル
CREATE TABLE IF NOT EXISTS schedules (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    date TEXT NOT NULL,              -- "2026-01-17"
    title TEXT NOT NULL,
    start_time INTEGER NOT NULL,     -- 分単位 (420 = 7:00)
    end_time INTEGER NOT NULL,       -- 分単位 (540 = 9:00)
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_schedules_date ON schedules(date);

-- todos テーブル
CREATE TABLE IF NOT EXISTS todos (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    date TEXT NOT NULL,              -- "2026-01-17"
    content TEXT NOT NULL,
    is_completed INTEGER DEFAULT 0,  -- 0/1
    sort_order INTEGER DEFAULT 0,
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_todos_date ON todos(date);
```

## 機能一覧

### ヘッダー (Header)
- 日付ピッカー（カレンダーから日付選択）
- 前日/翌日ナビゲーションボタン
- 今日ボタン
- 選択中の日付表示

### 予定設定（左半分 - ScheduleView）
- **TimeGrid**: 7:00-24:00 の時間グリッド表示
- **ドラッグ操作による予定作成**:
  - mousedown で開始位置記録
  - mousemove でプレビュー表示（半透明ブロック）
  - mouseup で時間範囲確定 → タイトル入力モーダル
- **ScheduleBlock**: 予定ブロック表示
  - ダブルクリックでタイトル編集
  - ホバー時に削除ボタン表示
- 15分単位でスナップ

### タスク設定（右半分 - TodoList）
- 追加入力欄 + Addボタン（Enterキーでも追加可能）
- **TodoItem**:
  - チェックボックス（完了/未完了トグル）
  - 完了時は `line-through` スタイル適用
  - クリックでインライン編集
  - 内容を空にして保存すると削除

## 実装フェーズ

### Phase 1: プロジェクト基盤
1. Tauri + React プロジェクト作成
2. Tailwind CSS 設定
3. SQLiteプラグイン設定・マイグレーション作成
4. 型定義 (`src/types/index.ts`)
5. DBラッパー関数 (`src/lib/database.ts`)

### Phase 2: 状態管理
1. Zustand stores作成 (date, schedule, todo)
2. DB操作との連携

### Phase 3: UI レイアウト
1. Header コンポーネント（日付ピッカー、前後ナビ）
2. 左右分割レイアウト (flex w-1/2)
3. Tailwind CSS スタイリング

### Phase 4: 予定設定（左半分）
1. TimeGrid: 7:00-24:00 の時間グリッド表示
2. ドラッグ操作による予定作成
3. ScheduleBlock: 予定ブロック表示・編集

### Phase 5: タスク設定（右半分）
1. TodoList: 追加入力欄 + リスト表示
2. TodoItem: チェックボックス・インライン編集

### Phase 6: 仕上げ
1. エラーハンドリング
2. ローディング状態
3. UIポリッシュ

## 主要コンポーネント詳細

### TimeGrid (ドラッグ操作)
- 定数: `START_HOUR=7`, `END_HOUR=24`, `HOUR_HEIGHT=60px`
- Y座標 → 分への変換、15分単位でスナップ
- ドラッグ状態管理: `{isDragging, startY, currentY}`
- プレビュー: 半透明の青いブロック表示

### TodoItem (チェックボックス)
- `isCompleted` で `line-through text-gray-400` 適用
- クリックでインライン編集モードに切り替え
- Enter で保存、Escape でキャンセル
