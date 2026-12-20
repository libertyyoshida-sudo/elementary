# Phase 0 スパイク：Neon Auth ＋ Data API を静的サイトから使えるか

確認日：2026-12-19（Neon 公式ドキュメントで確認。「要確認」は実際に試して埋める）

## 受け入れ条件
1. ビルドしない静的ページ（`spike/neon.html`）から、メール/パスワードで新規登録・ログイン・ログアウトができる（localhost と GitHub Pages の両方で）
2. ログイン中のユーザーが、Data API で自分の行を INSERT / SELECT できる。別ユーザーでログインすると、その行は見えず、更新もできない（RLS が効いている）
3. Chrome・Safari（iPhone 含む）でログイン状態が保たれる。だめなら代替案（Cloudflare Workers 無料枠）に切り替えるかを判断し、結果をこのファイルに書く

## 前提（ドキュメントで確認済み）
| 項目 | 内容 | 出典 |
|---|---|---|
| Neon Auth の中身 | 現在は Managed Better Auth（Better Auth 1.7 系）。旧版の Stack Auth ではない | neon.com/docs/auth/about |
| クライアント | `@neon/neon-js`（`createClient`、`createAuthClient` は `@neon/neon-js/auth`） | docs/auth/quick-start/react, docs/data-api/get-started |
| 許可ドメイン | Console > Auth > Configuration > Domains。localhost は最初から許可。`https://<user>.github.io` を追加する（末尾 `/` なし） | docs/auth/guides/configure-domains |
| メール確認 | 初期設定は任意（確認しなくてもログインできる） | docs/auth/guides/email-verification |
| Data API | PostgREST 互換。`Authorization: Bearer <JWT>`。JWT の有効期限は約15分 | docs/data-api/get-started |
| RLS | `auth.user_id()` が JWT の `sub` を返す | docs/data-api/get-started |
| 無料枠 | 認証 60,000 MAU、Data API の追加料金なし（計算時間と通信量にカウント） | docs/introduction/plans |

## 要確認（このスパイクで答えを出す）
- A. バンドラなしで SDK を読めるか：`import { createClient } from 'https://esm.sh/@neon/neon-js'` が動くか（公式に CDN の例はない）
- B. 別ドメインの Cookie：GitHub Pages（`github.io`）と Auth URL（`*.neonauth...neon.tech`）はドメインが違う。Safari の第三者 Cookie 制限でセッションが切れないか
- C. JWT の取り出し方：SDK が自動で付けるか。SDK なしなら `GET <AuthURL>/get-session` の `Set-Auth-Jwt` ヘッダがブラウザから読めるか（CORS で公開されているか）
- D. ~~Data API の CORS 設定~~ → 解決：初期値（空）は全オリジン許可。本番では Data API > Settings > Advanced settings の「CORS allowed origins」に `https://<user>.github.io` を入れる（docs/data-api/manage）

## 手順

### 1. Neon 側の準備（Console、約15分）
1. 無料プランでプロジェクトを作る（Postgres 18 以下。Data API は 19 未対応）
2. 「Better Auth」ページで **Enable Auth**。Settings > Better Auth > Project Info の **Auth URL** を控える
3. 同じ画面で「Sign-up with Email」を有効にする。メール確認はオフのまま（スパイクでは任意で可）
4. Auth > Configuration > Domains に `https://<GitHubユーザー名>.github.io` を追加
5. Postgres database > **Data API** を有効にする。「Use Neon Auth」にチェック。「Grant public schema access」はチェックしない（権限は下の SQL で必要な分だけ付ける）
6. API タブの **Data API URL** と、接続先の **データベース URL**（`https://ep-xxx...neon.tech/neondb`）を控える

> Auth URL・Data API URL はブラウザに出る公開値なので、HTML に書いてよい。DB の接続文字列（パスワード入り）は絶対に HTML やリポジトリに入れない。

### 2. テスト用テーブルと RLS（SQL Editor）
```sql
create table spike_notes (
  id bigint generated always as identity primary key,
  user_id text not null default (auth.user_id()),
  body text not null,
  created_at timestamptz not null default now()
);
alter table spike_notes enable row level security;

grant usage on schema public to authenticated;
grant select, insert, update, delete on spike_notes to authenticated;
grant usage, select on all sequences in schema public to authenticated;

create policy own_rows on spike_notes for all to authenticated
  using (auth.user_id() = user_id)
  with check (auth.user_id() = user_id);
```
- `with check` があるので、他人の `user_id` を指定した INSERT / UPDATE も拒否される
- `anonymous` ロールには何も付けない → ログインしていないと 0 件または 401 になるはず

### 3. 静的テストページ `spike/neon.html`
バンドラなし・1ファイル。使い方：
1. `npx serve .` → `http://localhost:3000/spike/neon.html` を開く
2. Auth URL と Data API URL を貼り「保存して初期化」（URL は localStorage にだけ保存。HTML には書かない）
3. 方式を選び、登録 → ログイン → 追加 → 一覧。結果は下のログに出る
4. #6・#7：ユーザーA の `user.id` とメモの `id` をメモしておき、ユーザーB でログインして「他人名義で追加」「他人の行を更新」
- 方式1（SDK）：`esm.sh` から `@neon/neon-js` を import → `authClient.signUp.email` / `signIn.email` / `client.from('spike_notes').insert(...).select()`（→ 要確認 A）
- 方式2（SDK なし）：`fetch(<AuthURL>/sign-in/email, { credentials: 'include' })` → `get-session` の `Set-Auth-Jwt` を取得 → Data API に `Authorization: Bearer` で `fetch`（→ 要確認 C）
- 方式1が動けば採用、だめなら方式2。両方だめなら Cloudflare Workers 案へ

### 4. 確認項目（結果を記入）
| # | 確認内容 | localhost | GitHub Pages / Chrome | GitHub Pages / Safari(iPhone) |
|---|---|---|---|---|
| 1 | 新規登録（ユーザーA） | | | |
| 2 | ログイン → リロードしてもログインしたまま | | | |
| 3 | A でメモを追加 → 一覧に出る | | | |
| 4 | ログアウト → 一覧が 0 件 または 401 | | | |
| 5 | ユーザーB でログイン → A のメモが見えない | | | |
| 6 | B が `user_id` を A にして INSERT → 拒否される | | | |
| 7 | B が `?id=eq.<Aのid>` を PATCH → 0 件更新 | | | |
| 8 | 15分以上たってから一覧 → JWT が更新されて取れる | | | |

- localhost は `npx serve .` などで `http://localhost:xxxx` から開く（`file://` は Origin が null になるので不可）
- 6・7 は DevTools の Console から `fetch` を直接たたいて確認する

### 5. 判定
- 全部 ○ → 構成案どおり（GitHub Pages ＋ Neon Auth ＋ Data API）で Phase 1 へ
- Safari だけ × → カスタムドメインで Auth と同じサイトにできるか、方式2（JWT を自分で持つ）で解決するかを調べる
- 3〜7 が × → Cloudflare Workers 無料枠に小さな API を置く案を検討

## 結果（2026-12-19）
- localhost：#1〜#8 すべて合格（ユーザー報告）。ログイン成功、他人名義の INSERT は RLS で拒否、他人の行の PATCH は 0 件
- 使った方式：方式1（SDK）。要確認 A は解決（esm.sh から読めた）。C は SDK が JWT を付けるので対応不要
- 2026-12-20：GitHub Pages の Chrome と Safari(iPhone) で #1〜#8 合格（ユーザー報告）。要確認 B は解決（数日あけた後のログイン維持は未確認）
- 判定：localhost では構成案どおり使える。技術スタックは [decisions/0001-tech-stack.md](decisions/0001-tech-stack.md) で確定
