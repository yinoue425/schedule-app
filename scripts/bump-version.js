#!/usr/bin/env node

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

// 今日の日付を取得 (YYYY.MM.DD)
const today = new Date();
const dateVersion = `${today.getFullYear()}.${String(today.getMonth() + 1).padStart(2, '0')}.${String(today.getDate()).padStart(2, '0')}`;

// 対象ファイルのパス
const packageJsonPath = path.join(__dirname, '../package.json');
const tauriConfPath = path.join(__dirname, '../src-tauri/tauri.conf.json');
const cargoTomlPath = path.join(__dirname, '../src-tauri/Cargo.toml');

// package.jsonを読み込み
const packageJson = JSON.parse(fs.readFileSync(packageJsonPath, 'utf8'));
const currentVersion = packageJson.version;

// 今日の日付で始まるバージョンかチェック
let newVersion;
if (currentVersion.startsWith(dateVersion + '.')) {
  // 同じ日付なら、ビルド番号をインクリメント
  const buildNumber = parseInt(currentVersion.split('.')[3] || '0') + 1;
  newVersion = `${dateVersion}.${buildNumber}`;
} else {
  // 新しい日付なら、ビルド番号を1にリセット
  newVersion = `${dateVersion}.1`;
}

console.log(`Current version: ${currentVersion}`);
console.log(`New version: ${newVersion}`);

// package.json更新
packageJson.version = newVersion;
fs.writeFileSync(packageJsonPath, JSON.stringify(packageJson, null, 2) + '\n');
console.log('✓ Updated package.json');

// tauri.conf.json更新
const tauriConf = JSON.parse(fs.readFileSync(tauriConfPath, 'utf8'));
tauriConf.version = newVersion;
fs.writeFileSync(tauriConfPath, JSON.stringify(tauriConf, null, 2) + '\n');
console.log('✓ Updated tauri.conf.json');

// Cargo.toml更新
let cargoToml = fs.readFileSync(cargoTomlPath, 'utf8');
cargoToml = cargoToml.replace(/^version = ".*"$/m, `version = "${newVersion}"`);
fs.writeFileSync(cargoTomlPath, cargoToml);
console.log('✓ Updated Cargo.toml');

// Gitタグを作成（オプション: --no-tagフラグで無効化可能）
if (!process.argv.includes('--no-tag')) {
  try {
    execSync(`git tag -a v${newVersion} -m "Release v${newVersion}"`, { stdio: 'inherit' });
    console.log(`✓ Created git tag v${newVersion}`);
  } catch (error) {
    console.warn('⚠ Failed to create git tag (changes are still saved)');
  }
}

console.log(`\n✅ Version bumped to ${newVersion}`);
console.log(`\nNext steps:`);
console.log(`  1. git add package.json src-tauri/tauri.conf.json src-tauri/Cargo.toml`);
console.log(`  2. git commit -m "chore: bump version to ${newVersion}"`);
console.log(`  3. git push --follow-tags`);
