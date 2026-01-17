# Schedule App ビルド・起動ガイド

## 必要な環境

### 共通
- Node.js 18以上
- npm または yarn
- Rust (rustup経由でインストール推奨)

### macOS
- Xcode Command Line Tools
  ```bash
  xcode-select --install
  ```

### Windows
- Microsoft Visual Studio C++ Build Tools
- WebView2 (Windows 10/11には標準搭載)

### Linux
- webkit2gtk, libayatana-appindicator 等
  ```bash
  # Ubuntu/Debian
  sudo apt update
  sudo apt install libwebkit2gtk-4.1-dev build-essential curl wget file libxdo-dev libssl-dev libayatana-appindicator3-dev librsvg2-dev
  ```

## セットアップ

### 1. リポジトリのクローン（既存の場合はスキップ）
```bash
git clone <repository-url>
cd schedule-app
```

### 2. 依存パッケージのインストール
```bash
# フロントエンド依存関係
npm install
```

Rust依存関係は初回ビルド時に自動でダウンロードされます。

## 開発モードで起動

```bash
npm run tauri dev
```

初回起動時はRustの依存関係のコンパイルに数分かかります。
コンパイル完了後、アプリウィンドウが自動で開きます。

### ホットリロード
- フロントエンド（React）の変更は即座に反映されます
- Rust側の変更は再コンパイルが必要です

## プロダクションビルド

```bash
npm run tauri build
```

ビルド成果物の出力先:
- **macOS**: `src-tauri/target/release/bundle/dmg/` (DMGファイル)
- **Windows**: `src-tauri/target/release/bundle/msi/` (MSIインストーラー)
- **Linux**: `src-tauri/target/release/bundle/deb/` または `appimage/`

## フロントエンドのみビルド

```bash
npm run build
```

出力先: `dist/`

## データベースの場所

SQLiteデータベースファイルは以下の場所に保存されます:

- **macOS**: `~/Library/Application Support/com.schedule-app/schedule.db`
- **Windows**: `C:\Users\<USER>\AppData\Roaming\com.schedule-app\schedule.db`
- **Linux**: `~/.local/share/com.schedule-app/schedule.db`

### データベースの確認方法
```bash
# macOS/Linux
sqlite3 ~/Library/Application\ Support/com.schedule-app/schedule.db

# SQLiteプロンプト内で
.tables                    # テーブル一覧
SELECT * FROM schedules;   # スケジュール一覧
SELECT * FROM todos;       # TODO一覧
.quit                      # 終了
```

## トラブルシューティング

### Rustのインストール
```bash
curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh
source $HOME/.cargo/env
```

### コンパイルエラーが出る場合
```bash
# キャッシュをクリアして再ビルド
rm -rf src-tauri/target
npm run tauri dev
```

### ポートが使用中の場合
Viteはデフォルトでポート1420を使用します。使用中の場合は以下で確認:
```bash
lsof -i :1420
```

### macOSでセキュリティ警告が出る場合
開発ビルドは署名されていないため、初回起動時に警告が出ることがあります。
システム環境設定 > セキュリティとプライバシー から許可してください。

## コマンド一覧

| コマンド | 説明 |
|---------|------|
| `npm install` | 依存パッケージのインストール |
| `npm run dev` | フロントエンドのみ起動（Vite dev server） |
| `npm run build` | フロントエンドのビルド |
| `npm run tauri dev` | 開発モードでアプリ起動 |
| `npm run tauri build` | プロダクションビルド |

## アプリの使い方

### スケジュール（左パネル）
1. タイムグリッド上でドラッグして時間範囲を選択
2. モーダルでタイトルを入力してCreate
3. スケジュールをダブルクリックで編集
4. ホバーして×ボタンで削除

### TODO（右パネル）
1. 入力欄にタスクを入力してEnterまたはAddボタン
2. チェックボックスで完了/未完了を切り替え
3. テキストをクリックしてインライン編集
4. テキストを空にして保存すると削除
