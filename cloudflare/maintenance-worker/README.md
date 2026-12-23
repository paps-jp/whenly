# whenly メンテナンス用 Worker

`whenly.paps.jp/*` に割り当てる Cloudflare Worker。役割は 3 つ。

1. 通常はリクエストをそのままオリジン(Cloudflare Tunnel 経由の Next.js)へ中継する。
2. メンテナンスのお知らせが設定されていれば、全ページの上部に帯を出す(開始までは予告、開始から終了までは「作業中」)。
3. オリジンが落ちたとき(530/502/503/504/52x)は、whenly と同じ見た目のメンテナンス画面を 503 で返す。
   お知らせの作業時間内なら、その日時と作業内容を画面に出す。

お知らせの控えは Cloudflare 側(KV)にあるので、オリジンのサーバーの電源が切れていても表示される。
アプリ自身の 500 は本物のエラーなので隠さない。

## ファイル

| ファイル | 内容 |
| --- | --- |
| `src/index.js` | Worker 本体(手で書く) |
| `src/generated.js` | 12 言語の文言とロゴ。`build.py` が生成する |
| `build.py` | 文言とロゴの元。編集したら `python -X utf8 build.py` で `generated.js` を作り直す |
| `wrangler.toml` | ルート、変数 `FORCE_MAINTENANCE`、KV(`ANNOUNCE`)の割り当て |

## お知らせの設定(通常)

whenly の管理画面(`/admin`)の「メンテナンスのお知らせ」で、表示のオン・オフ、種別、開始と終了(日本時間)を保存する。

- 種別: 電源工事 / メンテナンス / システム更新 / 障害。文面は種別ごとに 12 言語で用意してある。
- 保存するとアプリが `POST /__whenly/notice-sync` を呼び、Worker がオリジンの `GET /api/maintenance-notice` を
  読んで KV(キー `maintenance`)に控える。公開ページへの反映は 1 分ほど。
- 依頼が届かなかったときのために、Worker は 5 分おきにも自分から取り込む。
- オリジンが 200 の JSON を返さないとき(停止中など)は控えに触らない。だから作業中も控えは残る。
- 終了の時刻を過ぎると帯は自動で消える。

## オリジンが止まっているあいだに内容を変える(手動)

管理画面に入れないときは、KV を直接書き換える。`kind` の代わりに `reason` で作業内容を自由に書ける。

```bash
npx wrangler kv key put maintenance '{"start":"2026-12-23T09:00:00+09:00","end":"2026-12-23T12:00:00+09:00","reason":{"ja":"電源工事","en":"electrical work"}}' --binding ANNOUNCE --remote
npx wrangler kv key delete maintenance --binding ANNOUNCE --remote   # 取り消し
```

- `reason` は文字列 1 つでもよい。`announceFrom` を入れると、その時刻までは予告を出さない。
- オリジンが復帰すると、次の取り込みで管理画面の設定に置き換わる。

## 帯を CSS で描いている理由

帯は `<head>` の末尾に入れた `<style>` の `body::before` で描いている。HTML に要素を足すと(直接でも、
スクリプトで後からでも)React のハイドレーションがエラー(#418)になり、ページ全体が描き直されるため。

## デプロイ

```bash
cd cloudflare/maintenance-worker
npx wrangler login      # 初回のみ。ブラウザで Cloudflare にログイン
npx wrangler deploy     # ルート whenly.paps.jp/* に反映
```

## お知らせなしで強制的にメンテナンス画面を出す

```bash
npx wrangler deploy --var FORCE_MAINTENANCE:1   # 強制オン
npx wrangler deploy                             # 解除(wrangler.toml の "0" に戻る)
```

## 動作確認

```bash
curl -sI https://whenly.paps.jp/ | grep -i x-whenly-maintenance        # 通常時は出ない
curl -s https://whenly.paps.jp/ | grep -o 'data-whenly-announce'       # お知らせ表示中だけ出る
curl -s -X POST https://whenly.paps.jp/__whenly/notice-sync            # 取り込みを今すぐ行う
```

手元で試すときは、開発サーバー(3000 番)を中継先にして起動する。

```bash
npx wrangler dev --port 8787 --host localhost:3000 --upstream-protocol http --local
```
