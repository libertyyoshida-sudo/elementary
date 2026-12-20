# Phase 1 進め方（ログインとデータベース）

受け入れ条件は docs/ROADMAP.md の Phase 1 を参照。ここでは順番と確認手順だけ書く。

## 作業の順番（1タスク＝1PR）
| # | タスク | 完了の目安 |
|---|---|---|
| 1 | GitHub Pages でスパイク #1〜#8（Chrome・iPhone Safari）【手動】 | 下の表がすべて ○。× があれば判定して方針を決める |
| 2 | `db/migrations/0001_profiles_reviews.sql` を Neon のテスト用ブランチへ流す | 空ブランチに流してエラーなし |
| 3 | `npm run test:rls`（RLS の自動テスト） | 条件4 の全項目が合格 |
| 4 | ログイン画面（メール/パスワード）。未ログインでも学習できる | 条件2（メール分） |
| 5 | 解答ログの送信（クイズ1回＝書き込み1回、失敗時は端末に残して再送） | 条件5 |
| 6 | 端末の記録の初回取り込み、別端末での表示 | 条件3 |
| 7 | Google ログイン（自分の OAuth クライアント） | 条件2（Google 分） |

1 の結果しだいで 4 以降の作り方（SDK を使うか、fetch で JWT を自分で持つか）が決まるので、1 を最初にやる。

## 1. GitHub Pages でのスパイク確認（手動）
ページ：https://libertyyoshida-sudo.github.io/elementary/spike/neon.html
1. Auth URL と Data API URL を入れ、「保存して初期化」（URL は端末ごとに入れる）
2. ユーザーA で新規登録 → ログイン → ページをリロードしてもログインのままか
3. メモ追加 → 一覧に出るか／ログアウト → 一覧が 0 件または 401 か
4. ユーザーB でログイン → A のメモが見えないか。「他人名義で追加」「他人の行を更新」が拒否・0件か
5. 15分以上あけて一覧 → 取れるか

| # | 確認 | Chrome（PC） | Safari（iPhone） |
|---|---|---|---|
| 1 | 新規登録 | ○ | ○ |
| 2 | ログイン、リロード後も維持 | ○ | ○ |
| 3 | メモ追加・一覧 | ○ | ○ |
| 4 | ログアウト後は 0 件/401 | ○ | ○ |
| 5 | B から A のメモが見えない | ○ | ○ |
| 6 | 他人名義の追加が拒否 | ○ | ○ |
| 7 | 他人の行の更新が 0 件 | ○ | ○ |
| 8 | 15分後も取れる | ○ | ○ |

使った方式（1：SDK／2：fetch）も記録する。
- 2026-12-20 Chrome（PC、GitHub Pages）：方式1（SDK）で #1〜#8 合格（ユーザー報告）
- 2026-12-20 Safari（iPhone、GitHub Pages）：#1〜#8 合格（ユーザー報告）
- 判定：方式1（SDK）で実装する。条件1（持ち越し分）は完了
- Safari だけ × のときは、SDK なしで JWT を自分で保持する方式を試す。

## 2・3. マイグレーションと RLS テスト
- 2026-12-20：`test` ブランチで `0001_profiles_reviews.sql` がエラーなく通った（ユーザー報告）
- `env.example` を `.env` にコピーし、`test` ブランチの Auth URL と Data API URL を入れて `npm run test:rls`。テスト用ユーザーが残るので本番ブランチには向けない
- public の全テーブルで RLS が有効かは、SQL Editor でも確認する（0 件なら OK）：
  `select tablename from pg_tables where schemaname = 'public' and not rowsecurity;`

- 2026-12-20：既存の古い `reviews`（`item_id` 列あり）・`item_state`・`points` が残っていた。3つとも 0 件、利用アプリなし（ユーザー確認）。`test` ブランチで削除して `reviews` を作り直し、`npm run test:rls` が全項目合格
- 2026-12-20 本番ブランチ：同じ3テーブルを削除して `0001` を適用済み。`profiles`・`reviews`・`spike_notes` の RLS 有効を確認（ユーザー報告）。`item_state`・`points` は Phase 2・3 で作り直す

## 決定済み（2026-12-19）
- 端末の「単元ごとの最高点」（`er-best`）：初回ログイン時に `profiles.legacy_best` へ1回だけ保存する。`legacy_imported_at` が空のときだけ書き、書いたら日時を入れる（再取り込みしない）。最高点は取り込み値とログ集計の大きいほうを表示する
- `item_key`：
  - 固定問題：`q:` ＋ SHA-256（`<単元id>\n<問題文>`）の先頭16桁（16進）。問題文を直すと別項目になる
  - 算数ジェネレータ：`gen:<単元id>:<gen名>`（毎回違う問題なので、種類単位で数える）
