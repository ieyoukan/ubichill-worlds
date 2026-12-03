# Ubichill Worlds

Ubichillで遊べるワールドを、アプリ本体やmodのリリース周期から分離して公開するリポジトリです。

## ちるわ

湖畔の屋外シアターです。ペンで自由に描きながら、みんなで動画や音楽を楽しめます。

- World: [`worlds/chillwa.yaml`](./worlds/chillwa.yaml)
- Integrity lock: [`worlds/chillwa.lock.json`](./worlds/chillwa.lock.json)
- 背景: [`mods/chillwa-scene/`](./mods/chillwa-scene/)。Three.js で湖面を動かし、WebGL2 を使えない場合は同じ風景の静止画を表示します。
- Video Player: `5.0.0`（ワールドはプロトコル 8 以降に対応）
- Video backend: `https://videoplayer.youkan.uk`
- 動画 API は mod が取得する短時間の匿名トークンを使用します。利用者のログインや Ubichill サーバーの信頼リストは不要です。

動画プレイヤーとペンは、YAML に指定した公開元と版から取得します。背景 mod はこのリポジトリでビルドします。
実行時に使う mod の版・ハッシュ・権限・取得元を `chillwa.lock.json` に固定します。

公開後は次のURLをUbichillへ入力して参加できます。

```text
https://ieyoukan.github.io/ubichill-worlds/worlds/chillwa.yaml
```

動画はワールドに同梱せず、自動再生もしません。再生するコンテンツの利用条件や権利は、URLを追加するユーザーが確認してください。

## GitHub Pagesへの公開

公開ページは <https://ieyoukan.github.io/ubichill-worlds/> です。
`main`へのpush、またはActionsの「Publish worlds to GitHub Pages」の手動実行で公開します。
GitHubのSettings → Pages → Sourceは **GitHub Actions** に設定します。

`@ubichill/cli`の`ci create`で生成した文字列を、Repository Secret `UBICHILL_CREDENTIALS`に登録します。
この認証情報にはサーバー・作者アカウント・トークン・署名用秘密鍵・公開環境IDが含まれるため、
別の鍵Secretは不要です。秘密鍵はリポジトリや公開ファイルに保存しません。

```bash
npx @ubichill/cli ci create --server=https://ubichill.com --name="GitHub Actions: ieyoukan/ubichill-worlds"
```

Actions は背景 mod とワールドの lock を検証し、背景を `dist/mods/` に、ワールドと素材を `dist/worlds/` に書いて、同じ GitHub Pages のデプロイで公開します。背景とワールドには CI の公開環境で署名します。
署名にはCIで承認した作者アカウントが入り、Ubichillは登録済み公開鍵で作者を確認します。
元のraw GitHub URLにはCIで生成した署名がないため、参加にはPagesのURLを使ってください。

## 手元で試す

描く面とワールド素材に対応した、Ubichill 本体のソースにある CLI を使います。
本体を隣の `../ubichill` に置くか、`UBICHILL_SOURCE` に本体のディレクトリを指定します。CI が使うコミットは [公開ワークフロー](./.github/workflows/publish-pages.yml) に記載しています。

```bash
pnpm --dir ../ubichill install --frozen-lockfile
pnpm --dir ../ubichill turbo build --filter=@ubichill/shared
pnpm --dir ../ubichill --filter=@ubichill/frontend build:world
go -C ../ubichill/services/instance build -o "$PWD/dist/ubichill-instance" ./cmd/instance
npm ci
UBICHILL_INSTANCE_BIN="$PWD/dist/ubichill-instance" npm run dev
```

`http://localhost:3333/` で、手元の背景と公開済みの動画プレイヤー・ペンを組み合わせて確認できます。

## ロックの更新

背景 mod またはワールド素材を変更したら、`npm run lock` を実行し、ワールド定義と lock を一緒にコミットします。
公開済みの背景 mod を変更する場合は、mod の `package.json` とワールドの依存の版も上げます。
`npm run lock:check` は、背景のビルド結果と素材がコミット済みのハッシュと一致するか検証します。
