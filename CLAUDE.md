# Elementary review in English

日本の義務教育（小1〜中3）の内容を、日本人が英語で理解し、英語で説明・会話できるようになるための学習アプリ。
暗記ではなく「自分で考え、組み立て、話す」ことがゴール。計画と優先順位は docs/ROADMAP.md。

## 現在の構成（プロトタイプ）
- `index.html` / `style.css` / `loader.js`（`content/catalog.json` を読み、単元のファイルは使うときに読む）/ `app.js` / `mascot.js` / `auth.js`（ログイン）/ `sync.js`（解答ログ送信）/ `config.js`（公開URL）/ `vendor/*.js`（Neon SDK・ts-fsrs。手で編集せず `npm run vendor`）/ `memory.js`（記憶の計算と「My memory」の値、テストは `tests/`）/ `review.js`（今日の復習）/ `points.js`（XP・連続日数・バッジの計算）。外部サイトの JavaScript は読み込まない：ビルド不要の静的アプリ
- `content/units/<id>.json`：1単元1ファイル（形式は `content/schema/unit.schema.json`）。作る単元は先に `content/curriculum.json` に載せる。表示順と教科は `content/index.json`。算数は `app.js` の `GEN` で自動出題
- `mascot.js`：マスコット「Hoot」(SVG、表情 happy/think/cheer/oops)
- 本番構成へ移行するときも、問題データの形式と Hoot は引き継ぐ

## コマンド
- `npm run check`：スキーマ検証＋データとジェネレータの自己チェック（失敗だけ表示）。変更のたびに必ず通す
- `npm run quality`：全単元の品質チェック（`--all` で全件）。`npm run check` は draft と checked の単元だけを失敗にし、既存73単元（unreviewed）の分はこちらで見る
- `npm run catalog`：単元ファイルを足す・変えたら実行する（アプリが最初に読む `content/catalog.json` を作り直す。古いと `npm run check` が失敗）
- `npm run ids`：新しい固定問題に、変わらない ID を付ける（問題文を直しても学習履歴が切れない）。ID は直さない
- `npm run coverage`：`content/curriculum.json`（小1〜中3の単元一覧）に対する、単元ファイルの有無（教科×学年）
- `npm run typecheck`：tsc で JS を型チェック。`npm test` で両方。CI でも同じものが走る
- 画面確認：`npm start` → http://localhost:3000/（`file://` では JSON を読めない）

## 作業ルール（ループ）
1. 1タスク = 1つの小さな成果。着手前に受け入れ条件を1〜3行で書く
2. 実装 → `npm run check`（とテスト）→ 失敗したものだけ直して再実行
3. 通ったらコミット。1コミット1目的。main へ直接 push しない（ブランチ → PR）
4. 同じ失敗が3回続いたら止めて、原因と選択肢を報告する

## コストを抑えるためのモデル・思考量の使い分け
- 設計・難しいバグ・アーキテクチャ判断：Opus、effort high（計画を書いたら下げる）
- 通常の実装・リファクタ・UI：Sonnet、effort medium
- 教材の量産：`content-writer` で下書き（2026-12-21 から Claude の使用を許可）。ローカルAI（gemma3）は事実の誤りが出たので使わない。モデルは 5B の試験バッチで決める
- レビュー・事実確認：サブエージェント `reviewer`（Sonnet）
- 調べものは必要なファイルだけ読む。大きなファイルは範囲指定で読む
- このファイルは毎回読み込まれるので短く保つ。詳細は docs/ に置く

## コンテンツの品質基準
- 問題・解説・ヒントは英語。日本語は用語の対訳とヒントのみ
- 学習指導要領の学年・教科・単元に対応させ、`ja` に日本語の単元名を入れる
- 単語は日本語との対訳を付け、日本特有の語は英語での言い方も添える（日本の学習を英語で説明するため）
- 事実（年号・数値・地名）は教科書レベルで確認できるものだけ。不確かなら入れない
- 正解1つ・誤答3つ。誤答はよくある間違いから作る
- 説明・会話型の問題は「理由」「手順」「比較」を自分の言葉で言わせる形にする

## 無料で運用する（必須）
- アプリから有料のAI API（Claude API など）を呼ばない。採点・会話はブラウザ内のルールとデータで行う
- 使ってよいのは無料枠のサービスだけ：GitHub Pages、Neon 無料プラン（Neon Auth ＋ Postgres ＋ Data API）
- 教材の下書きは `content-writer`（Claude）で作ってよい。下書き → `npm run check` → `reviewer` → 人の抜き取り。新しい単元は `"status": "draft"`（公開サイトに出ない。`?draft=1` で確認、解答は記録されない）。機械チェックと `reviewer` を通ったら `beta`（BETA の印つきで公開。知り合いの試用で直す）。`checked` にするのは人だけ。`unreviewed` は既存73単元だけ
- 規則で作れる問題（計算・単語・漢字など）は AI を使わずジェネレータで作る

## してはいけないこと
- APIキー・パスワード・個人データをコミットしない（`.env` は git 管理外）
- 子どもの個人情報を外部 AI に送らない（送るのは回答テキストだけ）
