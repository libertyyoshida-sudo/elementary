# 0001 技術スタック

- 状態：決定（2026-12-19）
- 根拠：[phase0-neon-spike.md](../phase0-neon-spike.md)（localhost で Auth・Data API・RLS がすべて合格）

## 決定
| 層 | 採用 | 費用 |
|---|---|---|
| 公開 | GitHub Pages（静的ファイルをそのまま配信、ビルドなし） | 0円 |
| ログイン | Neon Auth（Managed Better Auth）。メール/パスワード、Phase 1 で Google を追加 | 0円（無料枠 60,000 MAU） |
| DB | Neon Postgres ＋ Data API（PostgREST 互換）。ブラウザから JWT で直接読み書き、RLS で本人の行だけ許可 | 0円（無料枠） |
| 教材 | `content/units/*.json`（1単元1ファイル）。ブラウザが fetch で読む | 0円 |
| AI | アプリ内では使わない。教材の下書きはローカル（Ollama） | 0円 |
| チェック | `npm run check`（JSON スキーマ＋問題の検証）、`npm run typecheck`（tsc で JS を型チェック）、GitHub Actions で同じものを実行 | 0円 |

## 採用しなかった案
- Cloudflare Workers に API を置く：スパイクで Data API ＋ RLS が使えたので不要。Safari で Cookie 問題が出たときの予備として残す
- 有料 AI API で採点・会話：無料運用の方針に反する

## 未確定・要確認
- ~~GitHub Pages ＋ Safari(iPhone) のログイン維持~~：2026-12-20 に合格。数日あけた後の維持は未確認
- クライアントは SDK（`@neon/neon-js` を esm.sh から読み込む）。本番コードではバージョンを固定する
- 他リポジトリから流用する機能の棚卸し：対象リポジトリが未指定のため未実施（要確認）。上の構成ではログイン・DB は Neon、AI は不使用なので、流用が必要なのは UI 部品程度の見込み
