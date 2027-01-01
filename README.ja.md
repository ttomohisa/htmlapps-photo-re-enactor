# Photo Re-Enactor — 同じ構図で撮る

[![GitHub Pages](https://github.com/ttomohisa/htmlapps-photo-re-enactor/actions/workflows/deploy-pages.yml/badge.svg)](https://github.com/ttomohisa/htmlapps-photo-re-enactor/actions/workflows/deploy-pages.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![Single HTML](https://img.shields.io/badge/distribution-single%20HTML-0ea5e9)](https://ttomohisa.github.io/htmlapps-photo-re-enactor/)

[English README](README.md)

昔の写真や Before 写真をカメラ映像へ重ね、できるだけ同じ構図で撮り直すための Browser Kitty アプリです。元写真とカメラ映像は端末内だけで処理し、アプリから外部へ送信しません。

## 🚀 デモ

### [GitHub PagesでPhoto Re-Enactorを開く](https://ttomohisa.github.io/htmlapps-photo-re-enactor/)

GitHub Pagesから最初のHTMLを読み込んだ後、元写真の読み込み、カメラ映像、構図ガイド、撮影、比較、保存はブラウザ内で処理されます。選んだ写真やカメラ映像をアプリがサーバーへ送信することはありません。

[![Photo Re-Enactorの画面](assets/screenshot.png)](https://ttomohisa.github.io/htmlapps-photo-re-enactor/)

## 主な機能

- **元写真を見ながら同じ構図へ近づける** — JPEG / PNG / WebP（最大50 MB）を読み込み、ライブカメラへ重ねて撮影できます。
- **4種類の重ね表示** — Ghost / Outline / Blink / Split を場面に応じて切り替えられます。
- **次の動きを1つずつ案内** — 左右・上下・距離・傾きのうち大きなずれを端末内で推定し、平易な文言で表示します。
- **手動でも最後まで使える** — 自動ガイドが使いにくい場面では「元写真を手動調整」をONにして、移動・拡大縮小・回転を調整できます。
- **撮影タイマー** — OFF / 3 / 5 / 10秒。カウント中のキャンセルにも対応します。
- **その場でBefore / After比較** — Split / Ghost / Blink を切り替えられ、Splitでは画像上の境界ハンドルを直接左右へ動かせます。
- **3種類の保存** — 撮影したJPEG、左右または上下比較JPEG、写真を内包した比較用単一HTMLを書き出せます。比較HTMLでも Split / Ghost / Blink を切り替え、Before / After の写真を個別保存できます。
- **QRコードリーダーと揃えたカメラUI** — スマートフォンではカメラを全画面表示し、縦画面・横画面とも半透明の操作UIを映像上へ重ねます。
- **完全ローカル処理** — ランタイム外部通信、analytics、telemetry、アカウント登録はありません。

## すぐに使う

### Webで使う

[デモを開く](https://ttomohisa.github.io/htmlapps-photo-re-enactor/)だけで利用できます。インストールやアカウント登録は不要です。

カメラAPIのセキュリティ制約があるため、撮影用途では **HTTPS のGitHub Pages版を推奨**します。

### 単一HTMLを使う

[GitHub Releases](https://github.com/ttomohisa/htmlapps-photo-re-enactor/releases) から通常版と自己展開版のHTMLを取得できます。ローカルビルドの出力は `dist/index.html` と `dist/index.self-extract.html` です。

ただしブラウザによっては `file://` から開いたHTMLへカメラ利用を許可しません。カメラ撮影を確認するときは HTTPS または localhost で開いてください。

## 使い方

1. 「元写真を選ぶ」で、撮り直したい JPEG / PNG / WebP を選びます。この時点ではカメラ権限を要求しません。スマートフォンでは「ファイルから選択」も使えます。
2. 元写真を確認して「撮影を開始」を押します。
3. Ghost / Outline / Blink / Split から見やすい表示を選び、構図ガイドが利用できる場合は案内に合わせてカメラを動かします。
4. 「重ね方を調整」で元写真の大きさや傾きを変えられます。パソコンではプレビューの横に調整欄があります。ドラッグ・ピンチ・回転操作には「元写真を手動調整」をONにします。OFFに戻すと、調整後の位置を基準に構図ガイドが再開します。
5. タイマーを OFF / 3 / 5 / 10秒から選び、撮影ボタンを押します。カウント中に「タイマーをキャンセル」を押すか Esc キーを押すと、秒数の設定を残したまま中止できます。
6. 撮影後は Split / Ghost / Blink を切り替えて Before / After を確認します。Splitでは画像上の境界を直接動かせます。
7. 「比較JPEGの配置」で「左右」（初期値）または「上下（上がBefore、下がAfter）」を選び、撮影した写真、比較画像、比較HTMLから必要な形式を個別に保存します。比較HTMLには任意のコメントを付けられます。比較HTML内でも表示方式を切り替え、Before / After を個別に保存できます。「撮り直す」は確認後に撮影画面へ戻ります。

比較保存には保存開始時の写真・ファイル名・配置・HTMLの情報を使います。保存中の入力変更は次の保存に反映されます。別の元写真や新しい撮影結果へ変わった場合は、未完了の保存を中止します。上下比較のファイル名は `-compare-stacked.jpg`、左右比較は従来の `-compare.jpg` です。配置はページを再読み込みすると初期値へ戻り、写真の縦横比や画面上の比較表示は変えません。

保存前にファイル名を編集できます。例えば `庭.png` と入力すると、撮影した写真は `庭.jpg`、比較HTMLは `庭-compare.html` になります。使えない文字をハイフンに置き換え、末尾の空白・ピリオド・ハイフンを取り除きます。空になった場合は日付入りの既定名を使います。比較HTMLの確認ダイアログは「キャンセル」、Esc キー、または背景のタップで保存せずに閉じられます。

## 構図ガイドについて

構図ガイドは、撮影結果の Before と同じ位置・大きさ・傾きに合わせた元写真を、縮小したカメラ映像と端末内で比較します。元写真をリセットするとガイドの基準も元に戻ります。透明度はプレビューだけに反映されます。

- 一致度は**写真品質ではなく構図の近さの目安**です。
- 一致度を撮影条件にはせず、ユーザーはいつでも撮影できます。
- 特徴が少ない場面、暗所、ぼけ、大きく変化した風景などでは自動ガイドを利用できない場合があります。
- 解析できない場合も、重ね表示と手動調整で撮影を続けられます。
- 解析は間欠的にWorkerで行い、ライブ映像や撮影操作をブロックしません。

## GitHub Pagesで公開する

このリポジトリには、Windows runner でテンプレート標準の Repository Check と単一HTMLビルドを実行し、GitHub Pagesへ公開するワークフローが含まれています。

1. `ttomohisa/htmlapps-photo-re-enactor` としてGitHubへプッシュします。
2. **Settings → Pages → Build and deployment → Source** で **GitHub Actions** を選択します。
3. `main` へプッシュするか、Actionsから **Deploy standalone app to GitHub Pages** を手動実行します。
4. 成功後、`https://ttomohisa.github.io/htmlapps-photo-re-enactor/` で公開されます。

`main` へのプッシュ時には `scripts/check-repository.ps1` が Windows 上で実行され、単一HTMLと自己展開HTMLを再生成・検証してから公開します。

`main` で `app.config.json` のバージョンが上がると **Publish release** も実行されます。検証成功後に対応する `vX.Y.Z` タグとGitHub Releaseを作り、2種類のHTMLと `SHA256SUMS.txt` を添付します。既存タグは上書きしません。手動実行は `main` の現在のバージョンを指定します。

バージョン、生成日時、MITライセンス全文は「使い方と注意事項」の「アプリ情報」で確認できます。

## 開発とビルド

全体検証に含まれるオフラインの比較保存テストには Node.js 20 以降が必要です。npm依存パッケージは不要です。

Windowsではテンプレート標準のビルドを使用します。

```powershell
.\build-standalone.bat
```

リポジトリ全体の検査を含めて実行する場合:

```powershell
.\scripts\check-repository.ps1
```

カメラ確認時は `file://` ではなく HTTPS または localhost で開いてください。

## プライバシーと外部通信

- 元写真、カメラ映像、撮影画像はブラウザ内だけで処理します。
- 写真を LocalStorage / IndexedDB へ自動保存しません。
- ユーザーが明示的に保存したときだけファイルを出力します。
- 比較HTMLには元写真と撮影した写真が埋め込まれます。共有すると写真も相手へ渡ることを保存前に案内します。
- ランタイムCSPは `connect-src 'none'` です。
- CDN、外部API、analytics、telemetryは使用しません。

GitHub Pages版ではページを開くためのHTML配信自体は発生しますが、ユーザーが選んだ写真やカメラ映像をアプリから外部へ送信する処理はありません。

## 制限事項

- 自動構図ガイドは補助機能であり、大きな視点差や特徴の少ない場面では利用できないことがあります。
- 人物ポーズの自動一致、人物識別、構図一致を条件にした自動撮影は現在のリリースには含みません。
- 利用できるカメラ、解像度、Wake Lock、振動フィードバックはブラウザや端末によって異なります。カメラが起動しないときは「詳細」で対処方法を確認できます。
- `file://` で開いた単一HTMLからのカメラ利用はブラウザのセキュリティ制約を受けます。

## コントリビューション

バグ報告や機能提案はIssueからお願いします。開発への参加方法は [CONTRIBUTING.md](CONTRIBUTING.md) を確認してください。

## ライセンス

Copyright © 2026 ttomohisa

このプロジェクトは [MIT License](LICENSE) で公開されています。

## バージョンとライセンス

ヘルプの「アプリ情報」で、このファイルの版、生成日時（UTC）、本体のライセンス全文とソースコードの入手先を確認できます。画面幅が820px以下のときも同じ場所から開けます。「バージョン情報をコピー」に含まれるのは公開ビルド情報だけです。入力内容やファイル名は含みません。

## v1.2.1

支援技術で撮影と保存の操作を区別できるよう、まとまりごとに名前を付けました。見出しの階層を画面の構成に合わせ、見出し間を順に移動できるようにしました。
