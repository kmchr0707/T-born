// LEAK/LOCK ゲームデータ
// 敵・守り・必殺技・ステージ・「その後の町」の文章はすべてここにまとめています。
// プログラム（game.js）を触らずに、ここを書き換えるだけで要素を追加・変更できます。
window.LL_DATA = {

  // ゲーム全体の数値
  rules: {
    info: 100,        // 情報ゲージの初期値
    work: 100,        // 業務ゲージの初期値
    budgetStart: 4,   // ステージ開始時の予算
    budgetGain: 3,    // 毎ターン増える予算
    budgetMax: 6,     // 予算の上限
    workRegen: 1,     // 毎ターン回復する業務ゲージ
    skillToAwaken: 2  // 必殺技に覚醒するまでに必要な「止めた回数」
  },

  // マップ上の場所の種類
  // entrance: 入口 / desk: 社員の机 / shared: 共有フォルダ / vault: 金庫 / exit: 出口
  nodeKinds: {
    entrance: { color: "#39c6ff", label: "GATEWAY" },
    desk: { color: "#2ef2c0", label: "ENDPOINT" },
    shared: { color: "#a78bfa", label: "SHARED" },
    vault: { color: "#ffd23f", label: "DATA VAULT" },
    exit: { color: "#ff3b5c", label: "EXIT" }
  },

  // 守りのアクション（日常の言葉）
  // target: 置ける場所の種類（"global" は場所を選ばず全体にかかる）
  // cost: 予算 / upkeep: 毎ターンの業務ゲージの負担 / once: 使い切り（業務への一回だけの負担）
  // term: 振り返りの「現実では」に出す用語 / ult: 覚醒すると使える必殺技
  actions: [
    { id: "door", name: "扉を閉める", target: ["entrance"], cost: 2, upkeep: 3,
      desc: "入口を閉じる。合鍵やひびから入る敵を止める。その入口の仕事も止まる。",
      term: "ファイアウォール", ult: "firewall" },
    { id: "mfa", name: "鍵を二重にする", target: ["entrance"], cost: 2, upkeep: 1,
      desc: "合鍵を持った敵が入口を通れなくなる。",
      term: "多要素認証", ult: "mfa" },
    { id: "patch", name: "隙間をふさぐ", target: ["entrance"], cost: 1, once: 2, duration: 3,
      desc: "入口のひびを消し、3ターンの間ひびができなくなる。",
      term: "ソフトの更新（パッチ）", ult: "zeroday" },
    { id: "watch", name: "見張りを置く", target: ["desk", "shared", "vault"], cost: 2, upkeep: 0,
      desc: "その部屋に潜んでいる敵を見つけて追い出す。",
      term: "ログ監視", ult: "soc" },
    { id: "split", name: "部屋を分ける", target: ["desk", "shared"], cost: 2, upkeep: 2,
      desc: "その部屋から奥へ進むのに2ターンかかるようになる。",
      term: "アクセス権の最小化", ult: "zerotrust" },
    { id: "encrypt", name: "中身を隠す", target: ["vault"], cost: 2, upkeep: 1,
      desc: "金庫の情報が持ち出されても、ほとんど読めなくなる。",
      term: "暗号化", ult: "encrypt" },
    { id: "backup", name: "控えをとる", target: ["global"], cost: 2, upkeep: 0,
      desc: "凍らされた部屋を次のターンに元に戻せる。",
      term: "バックアップ", ult: "restore" },
    { id: "patrol", name: "見回る", target: ["shared"], cost: 1, upkeep: 0,
      desc: "開けっぱなしの共有リンクを見つけて閉じる。",
      term: "設定の見直し" },
    { id: "train", name: "練習する", target: ["desk"], cost: 1, once: 5, duration: 3,
      desc: "3ターンの間、社員がだましにかかりにくくなる。練習中は仕事が少し止まる。",
      term: "セキュリティ訓練" },
    { id: "test", name: "外から試す", target: ["global"], cost: 1, once: 0, duration: 2,
      desc: "2ターン先までの敵の動きと入口をすべて予告する。",
      term: "侵入テスト", ult: "blackbox" },
    { id: "carry", name: "持ち出しを決める", target: ["global"], cost: 1, upkeep: 1,
      desc: "大事な情報を端末に入れて持ち歩かない決まりを作る。",
      term: "持ち出しルール" },
    { id: "airule", name: "AIの使い方を決める", target: ["global"], cost: 1, upkeep: 1,
      desc: "会社が認めたAIだけを使い、機密を入力しない決まりを作る。",
      term: "AI利用ルール" }
  ],

  // 必殺技（用語の名前を持つ、覚醒した守り）
  ultimates: {
    firewall: { name: "ファイアウォール", turns: 3,
      desc: "3ターンの間、すべての入口で怪しい通信だけを止める。業務は止まらない。",
      real: "現実のファイアウォールも、許可していない通信だけを入口で止める仕組みです。" },
    mfa: { name: "多要素認証", turns: 99,
      desc: "このステージの間、合鍵による侵入をすべて無効にする。",
      real: "パスワードに加えてスマホでの確認などを求めるので、盗まれたパスワードだけでは入れません。" },
    zeroday: { name: "ゼロデイパッチ", turns: 5,
      desc: "すべてのひびを消し、5ターンの間ひびができなくなる。",
      real: "弱点が見つかったらすぐ更新することで、攻撃に使われる前に穴をふさげます。" },
    soc: { name: "SOC（セキュリティ監視センター）", turns: 0,
      desc: "マップ上のすべての敵を見つけて追い出す。",
      real: "SOCは、会社全体の記録を一か所で見張り、異常をすぐに見つけるチームです。" },
    zerotrust: { name: "ゼロトラスト", turns: 3,
      desc: "3ターンの間、すべての部屋で敵の移動に2ターンかかる。",
      real: "「中にいるから安全」と考えず、毎回確認するという考え方です。" },
    encrypt: { name: "暗号化", turns: 3,
      desc: "3ターンの間、持ち出された情報がまったく読めなくなる。",
      real: "暗号化されたデータは、鍵を持たない人には意味のない文字の並びに見えます。" },
    restore: { name: "バックアップ復旧", turns: 0,
      desc: "凍らされた部屋をすべて元に戻し、人質を取る敵を追い出す。",
      real: "別の場所に控えがあれば、身代金を払わずに元に戻せます。" },
    blackbox: { name: "ブラックボックステスト", turns: 3,
      desc: "3ターンの間、敵がどこから来るかをすべて予告し、ひびも消す。",
      real: "中身を見ずに攻撃者と同じ目線で試し、弱点を先に見つけるテストです。" },
    deepfake: { name: "ディープフェイク検知", turns: 99,
      desc: "このステージの間、なりすましの依頼をすべて自動で見破る。",
      real: "AIで作られた偽の声や映像には不自然な点があり、確認の手順で見破れます。" }
  },

  // 敵（漏洩の手口をキャラにしたもの）
  // kind: ゲームでの動き方（game.js の処理と対応）
  // block: そのアクションで止めたときの解説 / win: 止められなかったときの解説
  enemies: {
    turibari: { name: "ツリバリ", kind: "bait", color: "#2f8fd6", mark: "釣",
      method: "だましのメール（フィッシング）",
      block: { train: "練習していた社員は、急かす文面のおかしさに気づいてリンクを開かなかった。",
               firewall: "怪しいリンク先への通信が入口で止められた。" },
      win: "社員がエサに食いつき、偽の画面にパスワードを入れてしまった。ツリバリはその社員の机から中に入り込んだ。扉を閉めていても、人がだまされると内側から開けられてしまう。",
      term: "フィッシング" },
    kaginusumi: { name: "カギヌスミ", kind: "key", color: "#8a6a2f", mark: "鍵",
      method: "盗まれたパスワードの使い回し",
      block: { door: "入口が閉まっていて、合鍵を使えなかった。",
               mfa: "合鍵は正しかったが、二つ目の確認ができず入れなかった。",
               firewall: "怪しいログインが入口で止められた。" },
      win: "よそで漏れたパスワードが、この場所でも使い回されていた。カギヌスミは本人のふりをして堂々と入り込んだ。",
      term: "パスワードリスト攻撃" },
    akeppa: { name: "アケッパ", kind: "open", color: "#d1495b", mark: "開",
      method: "公開設定のミス",
      block: { patrol: "見回りで、誰でも見られる状態の共有リンクを見つけて閉じた。" },
      win: "共有フォルダのリンクが「誰でも見られる」設定のままだった。アケッパは攻撃すらせず、開いた扉から情報を持ち出した。",
      term: "クラウドの設定ミス" },
    sukima: { name: "スキマ", kind: "crack", color: "#5a7d2a", mark: "隙",
      method: "古いソフトの弱点",
      block: { patch: "ひびがふさがれていて、入り込む隙間がなかった。",
               door: "入口が閉まっていて、ひびまでたどり着けなかった。",
               firewall: "ひびを狙う怪しい通信が入口で止められた。" },
      win: "更新を後回しにしていたソフトのひびから、スキマが入り込んだ。ひびは放っておくほど増えていく。",
      term: "脆弱性" },
    hitojichi: { name: "ヒトジチ", kind: "ransom", color: "#6b3fa0", mark: "人",
      method: "データを人質に取る（ランサムウェア）",
      block: { patch: "ひびがふさがれていて、入り込めなかった。",
               door: "入口が閉まっていて、入り込めなかった。",
               firewall: "怪しい通信が入口で止められた。",
               backup: "控えから部屋を元に戻し、身代金を払わずに済んだ。" },
      win: "ヒトジチが部屋を凍らせ、ファイルが開けなくなった。仕事が止まり、業務ゲージが減り続ける。",
      term: "ランサムウェア" },
    uchigawa: { name: "ウチガワ", kind: "insider", color: "#4a4a4a", mark: "内",
      method: "内部の人による持ち出し",
      block: { watch: "見張りが、担当外の情報を大量に開く動きに気づいた。",
               soc: "監視センターが、いつもと違う動きを見つけた。" },
      win: "ウチガワは正しいIDを持つ社内の人だったので、外の扉では止まらなかった。",
      term: "内部不正" },
    narisuma: { name: "ナリスマ", kind: "spoof", color: "#c2185b", mark: "偽",
      method: "なりすましの依頼",
      block: { verify: "いつもの連絡先にかけ直して確かめ、偽物だと見抜いた。" },
      win: "上司からの依頼だと信じて、情報を送ってしまった。信頼につけ込む手口は、技術だけでは止まらない。",
      term: "ソーシャルエンジニアリング" },
    okiwasure: { name: "オキワスレ", kind: "lost", color: "#7d8b99", mark: "忘",
      method: "端末の紛失や置き忘れ",
      block: { carry: "大事な情報を持ち歩かない決まりだったので、端末には何も入っていなかった。",
               encrypt: "端末の中身が隠されていて、拾った人には読めなかった。" },
      win: "持ち歩いていた端末をなくし、中の情報が読まれてしまった。漏洩は攻撃だけでなく、うっかりでも起きる。",
      term: "紛失・置き忘れ" },
    mirage: { name: "ミラージュ", kind: "boss", color: "#e0457b", mark: "幻", hp: 2,
      method: "2026年型：AIのなりすましと、許可のないAIからの漏洩",
      block: { verify: "本物そっくりの声と映像でも、別の手段で確かめれば偽物だとわかった。",
               airule: "決まりのおかげで、社外のAIに町の情報を貼り付ける人がいなくなった。" },
      win: "町長そっくりの偽動画と、許可のないAIへの貼り付けで、町の情報が少しずつ流れ出している。",
      term: "ディープフェイク、シャドーAI" }
  },

  // ステージ
  // nodes: マップの場所（x,y は 0〜100 の位置）
  // path: 敵が奥へ進む順番（机 → 共有 → 金庫）
  // spawns: turn: 何ターン目の終わりに来るか / enemy / at: 入口 / hint: 予兆
  // town: 「その後の町」の文章（守り切れた / 少し漏れた / たくさん漏れた）
  stages: [
    {
      id: "tutorial", name: "見習い初日：町のパン屋さん", place: "町のパン屋さん", turns: 3, tutorial: true,
      intro: "ミナトハラの町で一番古いパン屋さん。予約のお客さん名簿を守ろう。",
      nodes: [
        { id: "mail", name: "メール", kind: "entrance", x: 10, y: 30 },
        { id: "web", name: "予約サイト", kind: "entrance", x: 10, y: 70 },
        { id: "desk", name: "店員さんの机", kind: "desk", x: 40, y: 50 },
        { id: "shared", name: "注文ファイル", kind: "shared", x: 65, y: 50 },
        { id: "vault", name: "お客さん名簿", kind: "vault", x: 90, y: 50 }
      ],
      path: ["desk", "shared", "vault"],
      spawns: [
        { turn: 1, enemy: "kaginusumi", at: "web", hint: "予約サイトに、海外から何度もログインしようとする動きがある。" },
        { turn: 2, enemy: "uchigawa", at: "desk", hint: "閉店後も残っている店員さんが、お客さん名簿をじっと見ている。" }
      ],
      town: {
        safe: "パン屋さんのお客さん名簿は守られた。明日も焼きたてのパンが予約どおりに届く。",
        small: "名簿の一部が漏れ、何人かのお客さんに「予約の確認」を装った怪しい電話がかかってきた。",
        big: "名簿が丸ごと漏れた。お客さんの家に次々と詐欺の電話が届き、パン屋さんは信用を失ってしまった。"
      }
    },
    {
      id: "shop", name: "ステージ1：町のネットショップ", place: "町のネットショップ", turns: 6,
      intro: "町の特産品を売るネットショップ。会員の名前、住所、パスワードが狙われている。",
      nodes: [
        { id: "mail", name: "メール", kind: "entrance", x: 10, y: 25 },
        { id: "web", name: "ログイン画面", kind: "entrance", x: 10, y: 75 },
        { id: "desk", name: "店員のPC", kind: "desk", x: 40, y: 50 },
        { id: "shared", name: "注文データ", kind: "shared", x: 65, y: 50 },
        { id: "vault", name: "会員情報", kind: "vault", x: 90, y: 50 }
      ],
      path: ["desk", "shared", "vault"],
      spawns: [
        { turn: 1, enemy: "turibari", at: "mail", hint: "「至急：アカウントが停止されます」という見慣れないメールが届き始めた。" },
        { turn: 2, enemy: "kaginusumi", at: "web", hint: "ログイン画面で、深夜に何百回もログイン失敗が続いている。" },
        { turn: 3, enemy: "turibari", at: "mail", hint: "取引先を名乗るメールに、ログイン画面へのリンクが付いている。" },
        { turn: 4, enemy: "kaginusumi", at: "web", hint: "他のサービスから流出したパスワード一覧が出回っているらしい。" },
        { turn: 5, enemy: "turibari", at: "mail", hint: "「請求書を確認してください」というメールが、知らない送信元から届いた。" },
        { turn: 5, enemy: "kaginusumi", at: "web", hint: "普段使われない国からのログインが記録された。" }
      ],
      town: {
        safe: "会員情報は守られた。町の人は今日も安心して特産品を注文している。",
        small: "一部の会員に、本物そっくりの「ショップからのお知らせ」が届くようになった。偽のサイトでカード番号を入れてしまった人もいる。",
        big: "会員情報が丸ごと漏れた。盗まれたパスワードで勝手に買い物をされ、町中に詐欺メールが届いている。"
      }
    },
    {
      id: "school", name: "ステージ2：ミナトハラ小学校", place: "ミナトハラ小学校", turns: 6,
      intro: "子どもたちの名簿や写真を扱う小学校。先生たちは忙しく、設定や持ち物の確認が後回しになりがち。",
      nodes: [
        { id: "mail", name: "メール", kind: "entrance", x: 10, y: 30 },
        { id: "desk", name: "職員室のPC", kind: "desk", x: 38, y: 50 },
        { id: "shared", name: "共有フォルダ", kind: "shared", x: 63, y: 35 },
        { id: "vault", name: "児童名簿", kind: "vault", x: 90, y: 50 },
        { id: "link", name: "共有リンク", kind: "exit", x: 63, y: 85 },
        { id: "device", name: "持ち帰りPC", kind: "exit", x: 38, y: 88 }
      ],
      path: ["desk", "shared", "vault"],
      spawns: [
        { turn: 1, enemy: "akeppa", at: "link", hint: "運動会の写真フォルダのリンクが、保護者以外にも開かれている。" },
        { turn: 2, enemy: "okiwasure", at: "device", hint: "先生が成績をまとめるため、PCを家に持ち帰ろうとしている。" },
        { turn: 3, enemy: "turibari", at: "mail", hint: "「教育委員会」を名乗るメールに、ファイルが添付されている。" },
        { turn: 4, enemy: "akeppa", at: "link", hint: "新しく作った共有フォルダが「リンクを知っている全員」に公開されている。" },
        { turn: 5, enemy: "okiwasure", at: "device", hint: "名簿を入れたUSBメモリが一本見当たらない。" },
        { turn: 6, enemy: "akeppa", at: "link", hint: "検索サイトで、学校の資料のファイル名が見つかったと連絡があった。" }
      ],
      town: {
        safe: "子どもたちの名前も写真も守られた。保護者も安心して学校に通わせている。",
        small: "運動会の写真の一部がネットに出回った。一度出回った写真は、もう消すことができない。",
        big: "児童名簿と写真が出回り、子どもの名前と顔と住所が結びついてしまった。保護者たちは不安で眠れない。"
      }
    },
    {
      id: "delivery", name: "ステージ3：配送センター", place: "配送センター", turns: 6, crackEvery: 2,
      intro: "町中の荷物を届ける配送センター。古い配送システムの更新が後回しになっている。",
      nodes: [
        { id: "mail", name: "メール", kind: "entrance", x: 10, y: 25 },
        { id: "web", name: "配送システム", kind: "entrance", x: 10, y: 75 },
        { id: "desk", name: "受付のPC", kind: "desk", x: 40, y: 50 },
        { id: "shared", name: "配送予定表", kind: "shared", x: 65, y: 50 },
        { id: "vault", name: "お届け先リスト", kind: "vault", x: 90, y: 50 }
      ],
      path: ["desk", "shared", "vault"],
      spawns: [
        { turn: 2, enemy: "sukima", at: "web", hint: "配送システムに重大な弱点が見つかったというニュースが流れた。" },
        { turn: 3, enemy: "hitojichi", at: "web", hint: "「データを返してほしければ支払え」という予告文が届いた。" },
        { turn: 4, enemy: "sukima", at: "web", hint: "配送システムに、おかしな文字列が何度も送られている。" },
        { turn: 5, enemy: "hitojichi", at: "web", hint: "社内のファイル名が、見慣れない名前に変わり始めた。" },
        { turn: 6, enemy: "sukima", at: "web", hint: "更新されていないソフトが、まだ残っているらしい。" }
      ],
      town: {
        safe: "荷物は今日も時間どおりに届いた。お店の棚にも商品が並んでいる。",
        small: "配送が半日止まり、病院に届くはずだった薬が遅れた。",
        big: "配送システムが止まり、町中の荷物が届かなくなった。お店の棚は空になり、薬も食べ物も足りない。"
      }
    },
    {
      id: "hospital", name: "ステージ4：町の病院", place: "町の病院", turns: 6,
      intro: "町の人の病気や薬の記録（カルテ）を守る病院。中で働く人の動きにも目を配ろう。",
      nodes: [
        { id: "mail", name: "メール", kind: "entrance", x: 10, y: 25 },
        { id: "phone", name: "電話", kind: "entrance", x: 10, y: 75 },
        { id: "desk", name: "受付のPC", kind: "desk", x: 38, y: 50 },
        { id: "shared", name: "診察の予定表", kind: "shared", x: 63, y: 50 },
        { id: "vault", name: "カルテ", kind: "vault", x: 90, y: 50 }
      ],
      path: ["desk", "shared", "vault"],
      spawns: [
        { turn: 1, enemy: "uchigawa", at: "desk", hint: "退職予定の職員が、担当外のカルテを何度も開いている。" },
        { turn: 2, enemy: "narisuma", at: "phone", hint: "院長を名乗る人から、急ぎの電話がかかってきそうだ。" },
        { turn: 3, enemy: "turibari", at: "mail", hint: "「保険の手続き」を名乗るメールが受付に届いた。" },
        { turn: 4, enemy: "uchigawa", at: "desk", hint: "深夜に一人の職員が、大量のファイルをダウンロードしている。" },
        { turn: 5, enemy: "narisuma", at: "phone", hint: "取引先の薬局を名乗る人が、患者リストを送ってほしいと言っている。" }
      ],
      town: {
        safe: "カルテは守られた。町の人は安心して病院に通っている。",
        small: "何人かの病気のことが他人に知られてしまった。知られたくないことほど、取り返しがつかない。",
        big: "カルテが大量に漏れ、病気や薬の記録が出回った。診察の予約も混乱し、病院に行けない人が出ている。"
      }
    },
    {
      id: "townhall", name: "ステージ5：町役場（ボス）", place: "町役場", turns: 7, boss: "mirage",
      intro: "町民全員の情報を持つ町役場。2026年型の敵、ミラージュが現れた。",
      nodes: [
        { id: "mail", name: "メール", kind: "entrance", x: 10, y: 20 },
        { id: "web", name: "町のサイト", kind: "entrance", x: 10, y: 50 },
        { id: "phone", name: "動画通話", kind: "entrance", x: 10, y: 80 },
        { id: "desk", name: "職員のPC", kind: "desk", x: 38, y: 50 },
        { id: "shared", name: "会議資料", kind: "shared", x: 63, y: 35 },
        { id: "vault", name: "住民情報", kind: "vault", x: 90, y: 50 },
        { id: "ai", name: "社外のAI", kind: "exit", x: 63, y: 85 }
      ],
      path: ["desk", "shared", "vault"],
      spawns: [
        { turn: 2, enemy: "narisuma", at: "phone", hint: "町長そっくりの顔と声で、動画通話がかかってきそうだ。" },
        { turn: 3, enemy: "kaginusumi", at: "web", hint: "前のステージで漏れたパスワードで、町のサイトにログインしようとする動きがある。" },
        { turn: 4, enemy: "uchigawa", at: "desk", hint: "一人の職員が、住民情報を大量に開いている。" },
        { turn: 4, enemy: "narisuma", at: "phone", hint: "町長から「至急、住民リストを送って」と動画通話が来そうだ。" },
        { turn: 6, enemy: "narisuma", at: "phone", hint: "また町長そっくりの動画通話がかかってきそうだ。" }
      ],
      town: {
        safe: "ミラージュの幻は消えた。偽の動画にだまされる人も、AIから情報が流れ出すこともなくなった。",
        small: "偽の町長動画を信じた人が何人かいて、住民の情報が少し流れ出した。",
        big: "偽の町長動画が町中に広まり、住民の情報が社外のAIから流れ出し続けた。何が本物かわからない町になってしまった。"
      }
    }
  ],

  // ダメージなどの数値
  damage: { vault: 20, open: 12, lost: 15, spoof: 15, aiDrip: 6, freeze: 8, encryptRate: 0.25 },

  // チュートリアルの台本
  // wait: next（次へボタン）/ place:アクションid / end（ターン終了）
  tutorial: [
    { text: "ようこそ、見習いホワイトハッカーさん。わたしは先輩のアオイ。今日はこの町のパン屋さんを一緒に守ってもらうよ。", wait: "next" },
    { text: "まず「サイバー攻撃」とは、ネットやパソコンを使って、情報やシステムを狙い、盗む、止める、だますことだよ。盗まれた情報は、町の人の暮らしを直接おびやかすんだ。", wait: "next" },
    { text: "これがパン屋さんのマップ。左の「入口」から敵が入り、机、ファイルと進んで、右の「金庫」（お客さん名簿）を持ち出すと情報漏洩になる。", wait: "next", focus: "board" },
    { text: "上のゲージを見て。情報ゲージは漏れると減る。業務ゲージは守りを固めすぎると減る。どちらかが0になったら負け。守りすぎもダメなのがこのゲームのポイントだよ。", wait: "next", focus: "gauges" },
    { text: "右の「予兆」を見て。予約サイトに、合鍵を持った敵が来そうだ。「扉を閉める」を選んで、マップの「予約サイト」をタップしてみて。", wait: "place:door", only: ["door"] },
    { text: "扉を閉めると敵は入れない。でも、業務ゲージの負担が増えたのがわかるかな。予約サイトの仕事も止まるからなんだ。準備ができたら「ターン終了」を押そう。", wait: "end" },
    { text: "合鍵の敵を止めた！次の予兆を見て。今度の敵は最初から中にいる「見えない敵」だ。扉では止まらないよ。「見張りを置く」を選んで「店員さんの机」に置いてみて。", wait: "place:watch", only: ["watch"] },
    { text: "見張りがあれば、潜んでいる敵を見つけて追い出せる。扉と見張り、守りを重ねるのが大事なんだ。「ターン終了」を押そう。", wait: "end" },
    { text: "見えない敵も追い出せた！最後のターンは自由に動いてみて。使わない守りはタップで外せるよ。業務ゲージを回復させてもいい。「ターン終了」でチュートリアルは終わりだよ。", wait: "end" }
  ]
};
