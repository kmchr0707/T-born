// LEAK/LOCK ゲームデータ
// 敵・守り・必殺技・ステージ・「その後の町」の文章はすべてここにまとめています。
// プログラム（game.js）を触らずに、ここを書き換えるだけで要素を追加・変更できます。
window.LL_DATA = {

  // ゲーム全体の数値
  rules: {
    info: 100,          // 情報ゲージの初期値
    work: 100,          // 業務ゲージの初期値
    budgetStart: 4,     // ステージ開始時の予算
    budgetEvery: 4,     // 予算が1回復するまでの秒数（levels の regen がないときに使う。業務ゲージが低いほど遅くなる）
    budgetMax: 10,      // 予算の上限
    budgetCarry: 0.5,   // クリアしたとき、残った予算のうち次のステージへ持ち越す割合
    // 維持費：置いている守りに、feeEvery 秒ごとにかかる予算（使い切りの守りにはかからない）
    // 守りを置きっぱなしにすると予算が減り続け、払えなくなると古い守りから外れていく
    feeEvery: 10,
    fees: { door: 1, mfa: 1, watch: 1, split: 1, encrypt: 1, backup: 1, patrol: 1, carry: 1, airule: 1 },
    // rules.v2.wallHold のとき、セグメント・ウォールには予算の維持費がかからない（払えずに外れて、閉じこめた敵が逃げることがない）。
    // かわりに、閉じこめている敵1体につき heldUpkeep ずつ、10秒ごとの業務ゲージの負担が増える。閉じこめたままにせず、見張りで追い出そう
    heldUpkeep: 1,
    // クールタイム：守りを一度使うと、同じ守りを次に使えるまでの秒数（全部の守りで共通。チュートリアルと練習では使わない）
    cooldown: 5,
    workRegen: 1,       // 10秒ごとに回復する業務ゲージ
    // 一度敵を止めると外れる守り（同じ場面をもう一度防ぐには、置き直す）。ここにない守りは置いている間ずっと効く
    singleUse: ["door", "mfa", "watch", "patrol", "encrypt", "backup", "carry"],
    singleUseTimed: ["train", "patch"], // 時間で効く守りも、一度敵を止めたら効果が切れる（[] にすると30秒の間ずっと効く前の形に戻る）
    skillToAwaken: 2,   // 必殺技に覚醒するまでに必要な「止めた回数」（ステージで最初の1回）
    // 必殺技を一度使ったあと：ultCooldown 秒はゲージがたまらず、その後 ultRecharge 回止めると再び使える
    // （ultCooldown: 0, ultRecharge: 2 にすると前の形＝2回止めればすぐまた使える、に戻る。練習では使わない）
    ultCooldown: 50,
    ultRecharge: 4,
    warnSec: 8,         // 敵が来る何秒前に予兆を出すか
    drillUlts: true,    // 本番前の練習で、そのステージの新しい必殺技も一度押してみる（false で前の形に戻る）
    // チュートリアル改善（2026-12-18）。項目ごとに false か 0 にすると、その部分だけ前の形に戻る
    v2: {
      tutorial: true,    // チュートリアルを短い新しい台本（tutorialV2）にし、自由に守る時間を長くする（false：前の台本・25秒）
      tutorialInShop: true, // パン屋の練習ステージをなくし、ステージ1（ネットショップ）の最初にチュートリアルを入れる。終わったらそのまま本番スタート（false：パン屋のチュートリアル → ステージ1の練習 → 本番）
      tutorialOnce: true, // チュートリアルは制限時間なし。守りのコマンドを1回ずつ体験したら終わり、次は本番（false：誘導のあと約60秒、自分で守る）
      bigGuide: true,    // 先輩AOIの吹き出しを大きくする（false：前の大きさ）
      aoiStyle: true,    // 先輩AOIのセリフをキャラクターらしく：ドット文字（DotGothic16）、名札、吹き出し、セリフに合わせて表情が変わる（false：前の見た目）
      softTips: true,    // 本番中の「先輩アオイより」で止めず、画面のはしに「ひとこと」を出す（false：止めて説明）
      extraSec: 30,      // 本番ステージの制限時間に足す秒数（0：前の長さ）
      rush: true,        // 本番の真ん中あたりに、予兆が重なる「ラッシュ」を10秒入れる（false：なし）
      aiShort: 60,       // ゲームオーバー時のAIのひとことを、この文字数くらいまで出して残りは「続きを読む」に（0：全文）
      aiNoRepeat: true,  // 予兆の「町の声」で、1ステージに同じ文は1回まで（false：くり返し出る）
      modeLabel: true,   // 「練習」と「本番」の区別をはっきりさせる：上にいつも今のモードを出し、本番に入る瞬間に大きく知らせる（false：出さない）
      ultFx: true,       // 必殺技ごとに、用語に合わせた演出を出す（false：前の共通のカットインだけ）
      tryOnce: true,     // 体験フェーズは守りを1回ずつ試すだけにし、最後の1枚から「本番スタート」（ステージ前の説明は、ボスの紹介があるステージだけ出す）。false：2回目は自分で守る＋早見カード＋ステージ前の説明
      oneThing: true,    // 1画面に出すのは今必要な1〜2点だけ。ステージ前・体験のまとめ・クリア・ゲームオーバーの残りの情報は「くわしく」に畳み、ステージのコツは始まってから「ひとこと」で出す（false：前の、一度に並べる画面）
      aoiDo: true,       // 先輩AOIの吹き出しに「やること」を大きく1行で出し、セリフは短くする（false：前の、1文で説明する吹き出し）
      aoiAnim: true,     // セリフに合わせて先輩AOIの表情・動き・エフェクトを変える（うれしい・注意・見守る・必殺技）（false：表情だけ）
      startCard: true,   // 体験フェーズ（制限時間なし）が終わったら「ここから本番」の短い区切りを1枚出し、ボタンを押した瞬間に本番の制限時間が動き出す。体験と本番を混ぜない（false：区切りなしでそのまま本番）
      bigSay: true,      // 本番中の先輩AOIの「ひとこと」を大きな吹き出しにして1つずつ出す（false：小さなひとこと）
      tutorialFirst: true, // 新しい守り・敵・必殺技があるステージは、ステージ1から必ず最初にチュートリアル（体験）を1回やってから本番。以前の保存記録は使わず、この形でもう一度出る。本番中にステージのコツの説明は出さない（先輩のメモに移す）（false：前の保存記録を使い、本番の最初にコツを出す）
      aoiLog: true,      // 左下のログ欄をなくし、その場所に先輩AOIのひとこと・チュートリアルの吹き出しを出す。マップにかぶらない（false：ログ欄とマップの上に重なる吹き出し）
      ultShow: true,     // 必殺技を派手に：画面フラッシュ、広がる輪、火花、かけ声つきの大きな技名、マップのゆれ（見た目だけ。効果・数値は変えない）。今までの演出に重ねて出る（false：今までの演出だけ）
      ultMotif: true,    // 必殺技に、用語に合った大きなモチーフ演出を足す：炎の壁、南京錠、レーダー、パッチ画面、監視モニター、検問ゲート、暗号の雨、巻き戻し時計、ブラックボックス、偽の顔の崩壊（ultShow が true のときに働く。見た目だけ）（false：共通の派手な演出だけ）
      ultSfx: true,      // 必殺技ごとの専用の効果音（コードで合成。外部の素材なし。音量は設定の効果音の音量に従う）（false：必殺技の音なし）
      freshCopy: true,   // ZIPを新しく展開して file:// で開いたとき、前に別のフォルダで遊んだ進み具合（チュートリアル済みなど）を引き継がず、必ずまっさらな状態でチュートリアルから始める。保存データの名前に、フォルダの場所を付けて分ける（http(s) では何もしない）（false：ブラウザの保存データをそのまま共有）
      wallHold: true,    // セグメント・ウォール（部屋を分ける）を置いた部屋から奥へ、敵が進めなくなる（閉じこめる）。追い出すのは見張り。壁を外すか維持費が払えずに外れると、閉じこめた敵はまた進む（false：前の、敵の速さが半分になるだけ）
      verifyButton: true, // なりすまし（ナリスマ・ミラージュ）が来るステージでは、守りの一覧にも「コールバック・チェック」（下の verify）を出し、対応表にも載せる。効果は電話のカードと同じ（false：電話のカードだけ）
      leakLockNames: true, // 画面の呼び名を、ゲーム名とそろえて「予兆」→「LEAK」、「守り」→「LOCK」にする（js/terms.js が表示の直前に置きかえる。AIの文も表示のときだけ置きかえ、モデルの出力は変えない）（false：前の「予兆」「守り」）
      devMode: true,     // 開発者モードの入口を用意する。URLの最後に ?dev=1 を付けて開くか、タイトル画面でキーボードから「leakdev」と打つ（スマホはロゴを7回すばやくタップ）と入れる。全ステージを最初から選べ、コマンドで好きなステージへ飛べる。保存データは開発者用に分けるので、ふつうの進み具合は変わらない。ふつうに開いたときは画面に何も出ない（false：入口をなくす）
      drill: true        // 本番前の練習を「ためしステージ」に：説明ページを1行にし、1回目は案内つき、2回目は自分で守る（false：前の練習）
    },
    spawnGap: [5, 2.5], // 本番で予兆と予兆の間隔（秒）。始め→終わりに向けて短くなる（＋0〜2秒のゆらぎ）
    edgeSec: 4.8,         // 敵が隣の場所へ進むのにかかる秒数
    replySec: 7,        // なりすましの依頼に答えるまでの制限時間（秒）
    // ステージの危険度（ステージの level で選ぶ）。設定の「むずかしさ」と掛け合わせて使う
    // edge: 敵の移動時間の倍率 / warn: 練習時の予兆時間の補正
    // regen: 予算が1回復するまでの秒数（業務ゲージが100のとき）。ゲームバランスはまずここで調整する
    levels: [
      { edge: 1.6, regen: 6, warn: 5, note: "慣らしのステージ。敵はゆっくり進み、予兆もかなり早めに出る。" },
      { edge: 1.3, regen: 5.5, warn: 3, note: "敵が少し速くなり、トラブルも増えてくる。" },
      { edge: 1.1, regen: 5, warn: 1, note: "予兆から敵が来るまでの時間が短くなる。" },
      { edge: 0.95, regen: 5, warn: 0, note: "敵が速く、トラブルが次々にやって来る。" },
      { edge: 0.8, regen: 5, warn: -1, note: "いちばん危険。休むひまはない。" }
    ]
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
  // cost: 予算 / upkeep: 10秒ごとの業務ゲージの負担 / once: 使い切り（業務への一回だけの負担）/ duration: 効果の秒数
  // term: 振り返りの「現実では」に出す用語 / ult: 覚醒すると使える必殺技
  actions: [
    // skill：ボタンに大きく出す技名（現実の用語がもと）。name：何をするかの言葉（ボタンの下に小さく出す）
    { id: "door", skill: "ポートクローズ", name: "扉を閉める", target: ["entrance"], cost: 1, upkeep: 3,
      desc: "入口を閉じる。合鍵やひびから入る敵を止める。その入口の仕事も止まる。",
      term: "ファイアウォール", ult: "firewall" },
    { id: "mfa", skill: "ダブルロック（MFA）", name: "鍵を二重にする", target: ["entrance"], cost: 1, upkeep: 1,
      desc: "合鍵を持った敵が入口を通れなくなる。",
      term: "多要素認証", ult: "mfa" },
    { id: "patch", skill: "パッチ・シール", name: "隙間をふさぐ", target: ["entrance"], cost: 1, once: 2, duration: 30,
      desc: "入口のひびを消し、30秒の間ひびができなくなる。一度敵を止めると効果が切れる。",
      term: "ソフトの更新（パッチ）", ult: "zeroday" },
    { id: "watch", skill: "ログ・ウォッチャー", name: "見張りを置く", target: ["desk", "shared", "vault"], cost: 1, upkeep: 0,
      desc: "その部屋に潜んでいる敵を見つけて追い出す。凍らされた部屋は元に戻せない。",
      term: "ログ監視", ult: "soc" },
    { id: "split", skill: "セグメント・ウォール", name: "部屋を分ける", target: ["desk", "shared"], cost: 2, upkeep: 2,
      desc: "その部屋から奥へ、敵を進ませない。追い出すのは見張り。",
      descSlow: "その部屋から奥へ進む敵の速さが半分になる。", // rules.v2.wallHold が false のときの説明
      term: "ネットワークの分離", ult: "zerotrust" },
    { id: "encrypt", skill: "クリプト・ヴェール", name: "中身を隠す", target: ["vault"], cost: 1, upkeep: 1,
      desc: "金庫の情報が持ち出されたり、端末ごとなくしたりしても、ほとんど読めなくなる。",
      term: "暗号化", ult: "encrypt" },
    { id: "backup", skill: "バックアップ・リザーブ", name: "控えをとる", target: ["global"], cost: 1, upkeep: 0,
      desc: "データの控えを別の場所にとっておく。部屋を凍らされても、すぐに元に戻せる。",
      term: "バックアップ", ult: "restore" },
    { id: "patrol", skill: "コンフィグ・パトロール", name: "見回る", target: ["shared"], cost: 1, upkeep: 0,
      desc: "開けっぱなしの共有リンクを見つけて閉じる。",
      term: "設定の見直し", ult: "sweep" },
    { id: "train", skill: "フィッシング・ドリル", name: "練習する", target: ["desk"], cost: 1, once: 5, duration: 30,
      desc: "30秒の間、その机の社員がだましのメールにかからなくなる。一度だましのメールを止めると効果が切れる。練習中は仕事が少し止まる。",
      term: "セキュリティ訓練" },
    { id: "test", skill: "ペネトレーション・スキャン", name: "外から試す", target: ["global"], cost: 1, once: 0, duration: 20,
      desc: "攻撃する側の目線で自分の町を試し、弱いところを先に見つける。20秒の間、どの入口がどの敵に狙われるかがわかる。",
      term: "侵入テスト", ult: "blackbox" },
    { id: "carry", skill: "デバイス・ルール", name: "持ち出しを決める", target: ["global"], cost: 1, upkeep: 1,
      desc: "大事な情報を端末に入れて持ち歩かない決まりを作る。",
      term: "持ち出しルール" },
    { id: "airule", skill: "AIガバナンス", name: "AIの使い方を決める", target: ["global"], cost: 1, upkeep: 1,
      desc: "会社が認めたAIだけを使い、機密を入力しない決まりを作る。",
      term: "AI利用ルール" }
  ],

  // ナリスマ（なりすまし）への守り。actions には入れず、電話のカードと守りの一覧のボタンで使う（ゲーム中の id は verify）
  // skill：技名（ほかの守りと同じ形）。name：何をするか。term：振り返りの「現実では」に出す用語
  // ※ Adaption の文は、この名前を引用していない（変えても AI の文に影響しない）
  verify: { skill: "コールバック・チェック", name: "かけ直して確かめる", term: "本人確認（コールバック）",
    desc: "いつもの連絡先にかけ直して、本物かどうか確かめる。" },

  // 必殺技（用語の名前を持つ、覚醒した守り）
  ultimates: {
    // skill：必殺技の技名。name：もとになった現実の用語（技名の下に小さく出す）
    firewall: { skill: "ファイアウォール・オーバードライブ", name: "ファイアウォール", sec: 25,
      desc: "25秒、すべての入口で怪しい通信を止める。",
      real: "現実のファイアウォールも、許可していない通信だけを入口で止める仕組みです。" },
    mfa: { skill: "マルチファクター・フルロック", name: "多要素認証", sec: 999,
      desc: "このステージ中、合鍵での侵入を止める。",
      real: "パスワードに加えてスマホでの確認などを求めるので、盗まれたパスワードだけでは入れません。" },
    sweep: { skill: "コンフィグ・オールスキャン", name: "一斉パトロール", sec: 30,
      desc: "30秒、共有リンクの設定ミスをまとめて直す。",
      real: "クラウドの設定をまとめて自動で点検する仕組み（CSPM）のように、人の見落としを仕組みで見つけます。" },
    zeroday: { skill: "ゼロデイ・インスタントパッチ", name: "ゼロデイパッチ", sec: 45,
      desc: "ひびを全部消し、45秒ひびができない。",
      real: "ゼロデイは、まだ直し方がない弱点のこと。見つかったらすぐ届く緊急の更新で、穴をふさぎます。" },
    soc: { skill: "SOC・オールサイト", name: "SOC（セキュリティ監視センター）", sec: 0,
      desc: "潜んでいる敵をすべて見つけて追い出す。",
      real: "SOCは、会社全体の記録を一か所で見張り、異常をすぐに見つけるチームです。" },
    zerotrust: { skill: "ゼロトラスト・ゲート", name: "ゼロトラスト", sec: 12,
      desc: "12秒、敵が次の部屋へ進めなくなる。",
      real: "「中にいるから安全」と考えず、毎回確認するという考え方です。" },
    encrypt: { skill: "フルディスク・クリプト", name: "暗号化", sec: 25,
      desc: "25秒、持ち出された情報が読めなくなる。",
      real: "暗号化されたデータは、鍵を持たない人には意味のない文字の並びに見えます。" },
    restore: { skill: "バックアップ・リザレクション", name: "バックアップ復旧", sec: 0,
      desc: "凍らされた部屋をすべて控えから戻す。",
      real: "別の場所に控えがあれば、身代金を払わずに元に戻せます。" },
    blackbox: { skill: "ブラックボックス・プローブ", name: "ブラックボックステスト", sec: 45,
      desc: "45秒、狙われる入口が早めにわかる。",
      real: "中身を見ずに攻撃者と同じ目線で試し、弱点を先に見つけるテストです。" },
    deepfake: { skill: "ディープフェイク・スキャナー", name: "ディープフェイク検知", sec: 999,
      desc: "このステージ中、なりすましを自動で見破る。",
      real: "AIで作られた偽の声や映像には不自然な点があり、確認の手順で見破れます。" }
  },

  // 敵（漏洩の手口をキャラにしたもの）
  // kind: ゲームでの動き方（game.js の処理と対応）
  // block: そのアクションで止めたときの解説 / win: 止められなかったときの解説
  enemies: {
    turibari: { name: "ツリバリ", kind: "bait", color: "#2f8fd6", mark: "釣",
      img: "assets/enemies/turibari.png", token: "assets/enemies/turibari_token.png",
      quote: "「お得なお知らせだよ〜。ちょっとクリックするだけ！」",
      trait: "釣りざおの先にメールのエサをぶら下げた、口のうまい釣り師。「至急」「お得」で人を急がせる。",
      method: "だましのメール（フィッシング）",
      block: { train: "練習していた社員は、急かす文面のおかしさに気づいてリンクを開かなかった。",
               firewall: "怪しいリンク先への通信が入口で止められた。" },
      win: "社員がエサに食いつき、偽の画面にパスワードを入れてしまった。ツリバリはその社員の机から中に入り込んだ。扉を閉めていても、人がだまされると内側から開けられてしまう。",
      term: "フィッシング" },
    kaginusumi: { name: "カギヌスミ", kind: "key", color: "#8a6a2f", mark: "鍵",
      img: "assets/enemies/kaginusumi.png", token: "assets/enemies/kaginusumi_token.png",
      quote: "「この合鍵、よそで拾ったんだ。ここでも使えるかな？」",
      trait: "よそで漏れたパスワードのリストと、拾い集めた合鍵を持ち歩くコレクター。本人のふりをして正面から入ってくる。",
      method: "盗まれたパスワードの使い回し",
      block: { door: "入口が閉まっていて、合鍵を使えなかった。",
               mfa: "合鍵は正しかったが、二つ目の確認ができず入れなかった。" },
      win: "よそで漏れたパスワードが、この場所でも使い回されていた。カギヌスミは本人のふりをして堂々と入り込んだ。",
      term: "パスワードリスト攻撃" },
    akeppa: { name: "アケッパ", kind: "open", color: "#d1495b", mark: "開",
      img: "assets/enemies/akeppa.png", token: "assets/enemies/akeppa_token.png",
      quote: "「鍵、開いてたよ？ 設定を見直さないほうが悪いのさ。」",
      trait: "雲の帽子をかぶった設定いじり屋。「誰でも見られる」設定のまま放っておかれたクラウドのフォルダを見つけては、攻撃もせずに中身を持ち出す。",
      method: "公開設定のミス",
      block: { patrol: "見回りで、誰でも見られる状態の共有リンクを見つけて閉じた。" },
      win: "共有フォルダのリンクが「誰でも見られる」設定のままだった。アケッパは攻撃すらせず、開いた扉から情報を持ち出した。",
      term: "クラウドの設定ミス" },
    sukima: { name: "スキマ", kind: "crack", color: "#5a7d2a", mark: "隙",
      img: "assets/enemies/sukima.png", token: "assets/enemies/sukima_token.png",
      quote: "「古いところには、すき間がいっぱいあるねぇ…」",
      trait: "更新されていない古いソフトのひびに住みつく、すき間マニア。ひびに引っかけて入り込み、そこから仲間も呼び込む。",
      method: "古いソフトの弱点",
      block: { patch: "ひびがふさがれていて、入り込む隙間がなかった。",
               door: "入口が閉まっていて、ひびまでたどり着けなかった。",
               firewall: "ひびを狙う怪しい通信が入口で止められた。" },
      win: "更新を後回しにしていたソフトのひびから、スキマが入り込んだ。ひびは放っておくほど増えていく。",
      term: "脆弱性" },
    hitojichi: { name: "ヒトジチ", kind: "ransom", color: "#6b3fa0", mark: "人",
      img: "assets/enemies/hitojichi.png", token: "assets/enemies/hitojichi_token.png",
      quote: "「データは預かった。返してほしければ、わかってるよな？」",
      trait: "データに鎖と錠をかけて「身代金」を要求する人質屋。部屋を凍らせ、仕事を止める。",
      method: "データを人質に取る（ランサムウェア）",
      block: { patch: "ひびがふさがれていて、入り込めなかった。",
               door: "入口が閉まっていて、入り込めなかった。",
               firewall: "怪しい通信が入口で止められた。",
               backup: "控えがあったので、凍らされた部屋をすぐ元に戻せた。身代金は払わずに済んだ。" },
      win: "ヒトジチが部屋を凍らせ、ファイルが開けなくなった。仕事が止まり、業務ゲージが減り続ける。",
      term: "ランサムウェア" },
    uchigawa: { name: "ウチガワ", kind: "insider", color: "#4a4a4a", mark: "内",
      img: "assets/enemies/uchigawa.png", token: "assets/enemies/uchigawa_token.png",
      quote: "「わたしは本物の社員証と鍵を持ってるよ。仲間でしょ？」",
      trait: "本物の社員証と鍵を持つ、内側の人。外の扉では止まらず、書類やUSBでこっそり情報を持ち出す。",
      method: "内部の人による持ち出し",
      block: { watch: "見張りが、担当外の情報を大量に開く動きに気づいた。",
               soc: "監視センターが、いつもと違う動きを見つけた。" },
      win: "ウチガワは正しいIDを持つ社内の人だったので、外の扉では止まらなかった。",
      term: "内部不正" },
    narisuma: { name: "ナリスマ", kind: "spoof", color: "#c2185b", mark: "偽",
      img: "assets/enemies/narisuma.png", token: "assets/enemies/narisuma_token.png",
      quote: "「わたしだよ、部長の。急いでるから今すぐ送ってくれ！」",
      trait: "仮面と偽の社員証で、上司や取引先になりすます策略家。電話やメールで、信頼と焦りにつけ込む。",
      method: "なりすましの依頼",
      block: { verify: "いつもの連絡先にかけ直して確かめ、偽物だと見抜いた。" },
      win: "上司からの依頼だと信じて、情報を送ってしまった。信頼につけ込む手口は、技術だけでは止まらない。",
      term: "ソーシャルエンジニアリング" },
    okiwasure: { name: "オキワスレ", kind: "lost", color: "#7d8b99", mark: "忘",
      img: "assets/enemies/okiwasure.png", token: "assets/enemies/okiwasure_token.png",
      quote: "「ベンチに置きっぱなし？ ありがたくいただくよ〜」",
      trait: "置き忘れられたパソコンやスマホ、鍵を拾い集める忘れ物の怪盗。持ち主のうっかりが、そのまま漏洩になる。",
      method: "端末の紛失や置き忘れ",
      block: { carry: "大事な情報を持ち歩かない決まりだったので、端末には何も入っていなかった。",
               encrypt: "端末の中身が隠されていて、拾った人には読めなかった。" },
      win: "持ち歩いていた端末をなくし、中の情報が読まれてしまった。漏洩は攻撃だけでなく、うっかりでも起きる。",
      term: "紛失・置き忘れ" },
    mirage: { name: "ミラージュ", kind: "boss", color: "#e0457b", mark: "幻", hp: 2,
      img: "assets/enemies/mirage.png", token: "assets/enemies/mirage_token.png",
      quote: "「本物かどうか、もう誰にもわからない。それが2026年さ。」",
      trait: "AIで作った偽の顔と声、偽の動画をまとうボス。便利な社外のAIのすき間からも、町の情報を吸い出す。",
      method: "2026年型：AIのなりすましと、許可のないAIからの漏洩",
      block: { verify: "本物そっくりの声と映像でも、別の手段で確かめれば偽物だとわかった。",
               airule: "決まりのおかげで、社外のAIに町の情報を貼り付ける人がいなくなった。" },
      win: "町長そっくりの偽動画と、許可のないAIへの貼り付けで、町の情報が少しずつ流れ出している。",
      term: "ディープフェイク、シャドーAI" }
  },

  // ステージ
  // nodes: マップの場所（x,y は 0〜100 の位置）
  // path: 敵が奥へ進む順番（机 → 共有 → 金庫）
  // level: 危険度（rules.levels の何番目か。1〜5）
  // time: ステージの長さ（秒） / crackEvery: ひびができる間隔（秒）
  // unlock: このステージから使えるようになる守り（前のステージの分はそのまま使える）
  // ults: このステージから覚醒できるようになる必殺技（ultimates のキー。前のステージの分もそのまま使える）
  // briefing: ステージの前の説明に添える一言
  // 本編は waves の順に進む。cap は予兆・侵入・着信を合わせた上限、warn は予兆の秒数。
  // チュートリアルのみ固定時刻。各ステージの node.id は共通の配置先を使う。
  attacks: {
    kaginusumi: { at: "web", hint: "合鍵を使った不審なログインが続いている。" },
    turibari: { at: "mail", hint: "「至急、添付ファイルを開いて」というメールが届いた。" },
    akeppa: { at: "link", hint: "共有リンクが誰でも開ける設定になっている。" },
    sukima: { at: "web", hint: "古いシステムのひびが狙われている。" },
    hitojichi: { at: "web", hint: "「データを返してほしければ支払え」という予告が届いた。" },
    uchigawa: { at: "desk", hint: "職員が内部の資料をまとめて持ち出そうとしている。" },
    okiwasure: { at: "device", hint: "持ち帰った端末が見当たらない。" },
    narisuma: { at: "phone", hint: "町長そっくりの声で住民情報の送信を求められた。" }
  },
  stages: [
    {
      id: "tutorial",
      level: 1,
      guide: true,
      name: "見習い初日：町のパン屋さん",
      place: "町のパン屋さん",
      time: 25,
      tutorial: true,
      intro: "ミナトハラの町で一番古いパン屋さん。予約のお客さん名簿を守ろう。",
      unlock: ["door", "watch"],
      ults: [],
      nodes: [
        {id: "mail", name: "メール", kind: "entrance", x: 10, y: 30},
        {id: "web", name: "予約サイト", kind: "entrance", x: 10, y: 70},
        {id: "desk", name: "店員さんの机", kind: "desk", x: 40, y: 50},
        {id: "shared", name: "注文ファイル", kind: "shared", x: 65, y: 50},
        {id: "vault", name: "お客さん名簿", kind: "vault", x: 90, y: 50}
      ],
      path: ["desk", "shared", "vault"],
      spawns: [
        {time: 6, enemy: "kaginusumi", at: "web", hint: "予約サイトに、海外から何度もログインしようとする動きがある。"},
        {time: 14, enemy: "kaginusumi", at: "mail", hint: "今度はメールの合鍵が盗まれた。机で待ち伏せしよう。"}
      ],
      // rules.v2.tutorial が true のとき、上の time と spawns の代わりに使う（誘導のあと、自由に守る時間が約60秒）
      v2: {
        time: 75,
        spawns: [
          {time: 6, enemy: "kaginusumi", at: "web", hint: "予約サイトに、海外から何度もログインしようとする動きがある。"},
          {time: 14, enemy: "kaginusumi", at: "mail", hint: "今度はメールの合鍵が盗まれた。机で待ち伏せしよう。"},
          {time: 24, enemy: "kaginusumi", at: "web", hint: "また予約サイトに、知らない場所からのログインが続いている。"},
          {time: 33, enemy: "kaginusumi", at: "mail", hint: "店長のメールに、見覚えのないログインのお知らせが届いた。"},
          {time: 42, enemy: "kaginusumi", at: "web", hint: "予約サイトで、パスワードを次々に試す動きがある。"},
          {time: 50, enemy: "kaginusumi", at: "mail", hint: "メールの合鍵が、また誰かに使われそうだ。"},
          {time: 58, enemy: "kaginusumi", at: "web", hint: "予約サイトに、閉店後のログインが何度も来ている。"},
          {time: 65, enemy: "kaginusumi", at: "mail", hint: "最後のひと押し。メールの合鍵をねらっている。"}
        ]
      },
      town: {safe: "パン屋さんのお客さん名簿は守られた。明日も焼きたてのパンが予約どおりに届く。", small: "名簿の一部が漏れ、何人かのお客さんに「予約の確認」を装った怪しい電話がかかってきた。", big: "名簿が丸ごと漏れた。お客さんの家に次々と詐欺の電話が届き、パン屋さんは信用を失ってしまった。"}
    },
    {
      id: "shop",
      time: 75, // 制限時間（秒）。この時間を守り切ればクリア
      level: 1,
      name: "ステージ1：町のネットショップ",
      place: "町のネットショップ",
      intro: "町の特産品を売るネットショップ。会員の名前、住所、パスワードが狙われている。",
      unlock: ["mfa", "train"],
      ults: ["firewall", "mfa"],
      briefing: "だましのメールは扉では止まらない。人の側の守り「フィッシング・ドリル」（練習する）がカギになる。",
      nodes: [
        {id: "mail", name: "メール", kind: "entrance", x: 10, y: 25},
        {id: "web", name: "ログイン画面", kind: "entrance", x: 10, y: 75},
        {id: "desk", name: "店員のPC", kind: "desk", x: 40, y: 50},
        {id: "shared", name: "注文データ", kind: "shared", x: 65, y: 50},
        {id: "vault", name: "会員情報", kind: "vault", x: 90, y: 50}
      ],
      path: ["desk", "shared", "vault"],
      town: {safe: "会員情報は守られた。町の人は今日も安心して特産品を注文している。", small: "一部の会員に、本物そっくりの「ショップからのお知らせ」が届くようになった。偽のサイトでカード番号を入れてしまった人もいる。", big: "会員情報が丸ごと漏れた。盗まれたパスワードで勝手に買い物をされ、町中に詐欺メールが届いている。"},
      goal: "会員情報を守ろう",
      cap: 3,
      warn: 11,
      waves: [
        ["kaginusumi"],
        ["kaginusumi"],
        ["turibari"],
        ["turibari"],
        ["kaginusumi", "turibari", "kaginusumi"]
      ]
    },
    {
      id: "school",
      time: 80, // 制限時間（秒）。この時間を守り切ればクリア
      level: 2,
      name: "ステージ2：ミナトハラ小学校",
      place: "ミナトハラ小学校",
      intro: "子どもたちの名簿や写真を扱う小学校。先生たちは忙しく、設定や持ち物の確認が後回しになりがち。",
      unlock: ["patrol"],
      ults: ["sweep"],
      briefing: "メールと合鍵を復習したら、共有リンクの公開設定を見直そう。",
      nodes: [
        {id: "mail", name: "メール", kind: "entrance", x: 10, y: 30},
        {id: "desk", name: "職員室のPC", kind: "desk", x: 38, y: 50},
        {id: "shared", name: "共有フォルダ", kind: "shared", x: 63, y: 35},
        {id: "vault", name: "児童名簿", kind: "vault", x: 90, y: 50},
        {id: "link", name: "共有リンク", kind: "exit", x: 63, y: 85},
        {id: "device", name: "持ち帰りPC", kind: "exit", x: 38, y: 88}
      ],
      path: ["desk", "shared", "vault"],
      town: {safe: "子どもたちの名前も写真も守られた。保護者も安心して学校に通わせている。", small: "運動会の写真の一部がネットに出回った。一度出回った写真は、もう消すことができない。", big: "児童名簿と写真が出回り、子どもの名前と顔と住所が結びついてしまった。保護者たちは不安で眠れない。"},
      goal: "児童名簿を守ろう",
      cap: 3,
      warn: 9,
      waves: [
        ["kaginusumi"],
        ["turibari"],
        ["akeppa"],
        ["akeppa"],
        ["kaginusumi", "turibari", "kaginusumi"]
      ]
    },
    {
      id: "delivery",
      time: 90, // 制限時間（秒）。この時間を守り切ればクリア
      level: 3,
      name: "ステージ3：配送センター",
      place: "配送センター",
      crackEvery: 20,
      intro: "町中の荷物を届ける配送センター。古い配送システムの更新が後回しになっている。",
      unlock: ["patch", "test"],
      ults: ["zeroday", "blackbox"],
      briefing: "入口には時間とともに「ひび」ができる。ひびを放っておくと、そこから入り込まれる。",
      nodes: [
        {id: "mail", name: "メール", kind: "entrance", x: 10, y: 25},
        {id: "web", name: "配送システム", kind: "entrance", x: 10, y: 75},
        {id: "desk", name: "受付のPC", kind: "desk", x: 40, y: 50},
        {id: "shared", name: "配送予定表", kind: "shared", x: 65, y: 50},
        {id: "vault", name: "お届け先リスト", kind: "vault", x: 90, y: 50}
      ],
      path: ["desk", "shared", "vault"],
      town: {safe: "荷物は今日も時間どおりに届いた。お店の棚にも商品が並んでいる。", small: "配送が半日止まり、病院に届くはずだった薬が遅れた。", big: "配送システムが止まり、町中の荷物が届かなくなった。お店の棚は空になり、薬も食べ物も足りない。"},
      goal: "お届け先リストを守ろう",
      cap: 4,
      warn: 8,
      waves: [
        ["kaginusumi"],
        ["turibari"],
        ["sukima"],
        ["sukima", "kaginusumi"],
        ["turibari", "kaginusumi"]
      ]
    },
    {
      id: "hostage",
      time: 100, // 制限時間（秒）。この時間を守り切ればクリア
      level: 3,
      name: "ステージ4：配送センター・中ボス",
      place: "配送センター・中ボス",
      crackEvery: 20,
      intro: "ヒトジチが配送システムを狙っている。荷物が届くまでセンターを守ろう。",
      unlock: ["backup"],
      ults: [],
      briefing: "侵入を止めるか、凍結後に「バックアップ・リザーブ」（控えをとる）で復旧すると1回分。撃破すると必殺技「バックアップ・リザレクション」（バックアップ復旧）が解放される。",
      nodes: [
        {id: "mail", name: "メール", kind: "entrance", x: 10, y: 25},
        {id: "web", name: "配送システム", kind: "entrance", x: 10, y: 75},
        {id: "desk", name: "受付のPC", kind: "desk", x: 40, y: 50},
        {id: "shared", name: "配送予定表", kind: "shared", x: 65, y: 50},
        {id: "vault", name: "お届け先リスト", kind: "vault", x: 90, y: 50}
      ],
      path: ["desk", "shared", "vault"],
      town: {safe: "荷物は今日も時間どおりに届いた。お店の棚にも商品が並んでいる。", small: "配送が半日止まり、病院に届くはずだった薬が遅れた。", big: "配送システムが止まり、町中の荷物が届かなくなった。お店の棚は空になり、薬も食べ物も足りない。"},
      mid: "hitojichi",
      goal: "ヒトジチを3回防ごう",
      cap: 4,
      warn: 8,
      waves: [
        ["kaginusumi", "turibari"],
        ["hitojichi"],
        ["sukima", "hitojichi"],
        ["turibari", "kaginusumi"],
        ["sukima", "hitojichi"]
      ]
    },
    {
      id: "hospital",
      time: 100, // 制限時間（秒）。この時間を守り切ればクリア
      level: 4, crackEvery: 20,
      name: "ステージ5：町の病院",
      place: "町の病院",
      intro: "町の人の病気や薬の記録（カルテ）を守る病院。中で働く人の動きにも目を配ろう。",
      unlock: ["split", "carry", "encrypt"],
      ults: ["soc", "zerotrust", "encrypt", "restore"],
      briefing: "内側からの持ち出しと端末の置き忘れに注意しよう。",
      nodes: [
        {id: "web", name: "予約サイト", kind: "entrance", x: 10, y: 75},
        {id: "mail", name: "メール", kind: "entrance", x: 10, y: 25},
        {id: "desk", name: "受付のPC", kind: "desk", x: 38, y: 50},
        {id: "shared", name: "診察の予定表", kind: "shared", x: 63, y: 50},
        {id: "vault", name: "カルテ", kind: "vault", x: 90, y: 50},
        {id: "device", name: "持ち帰りPC", kind: "exit", x: 38, y: 86}
      ],
      path: ["desk", "shared", "vault"],
      town: {safe: "カルテは守られた。町の人は安心して病院に通っている。", small: "何人かの病気のことが他人に知られてしまった。知られたくないことほど、取り返しがつかない。", big: "カルテが大量に漏れ、病気や薬の記録が出回った。診察の予約も混乱し、病院に行けない人が出ている。"},
      goal: "患者のカルテを守ろう",
      cap: 4,
      warn: 6,
      waves: [
        ["kaginusumi", "turibari"],
        ["uchigawa"],
        ["okiwasure"],
        ["turibari", "uchigawa"],
        ["kaginusumi", "turibari", "hitojichi", "turibari"]
      ]
    },
    {
      id: "civic",
      time: 110, // 制限時間（秒）。この時間を守り切ればクリア
      level: 5,
      name: "ステージ6：町役場",
      place: "町役場",
      intro: "町役場に町長を名乗る電話が届いた。相手が本物か、別の方法で確かめよう。",
      unlock: [],
      ults: ["deepfake"],
      briefing: "依頼を受けたら電話のカードに答えよう。",
      nodes: [
        {id: "mail", name: "メール", kind: "entrance", x: 10, y: 20},
        {id: "web", name: "町のサイト", kind: "entrance", x: 10, y: 50},
        {id: "phone", name: "動画通話", kind: "entrance", x: 10, y: 80},
        {id: "desk", name: "職員のPC", kind: "desk", x: 38, y: 50},
        {id: "shared", name: "会議資料", kind: "shared", x: 63, y: 35},
        {id: "vault", name: "住民情報", kind: "vault", x: 90, y: 50}
      ],
      path: ["desk", "shared", "vault"],
      town: {safe: "職員は全員、町長の声に惑わされず住民情報を守った。", small: "町役場は誤送信に気づき、確認手順を見直した。", big: "なりすましによる被害が広がり、町役場に問い合わせが相次いだ。"},
      goal: "偽の依頼を見破ろう",
      cap: 4,
      warn: 6,
      waves: [
        ["turibari", "kaginusumi"],
        ["uchigawa"],
        ["narisuma"],
        ["kaginusumi", "narisuma"],
        ["turibari", "kaginusumi", "uchigawa"]
      ]
    },
    {
      id: "finale",
      time: 120, // 制限時間（秒）。この時間を守り切ればクリア
      level: 5,
      name: "ステージ7：最終決戦・町役場",
      place: "最終決戦・町役場",
      boss: "mirage",
      intro: "町民全員の情報を持つ町役場。2026年型の敵、ミラージュが現れた。",
      unlock: ["airule"],
      ults: [],
      briefing: "第1形態は過去の敵、第2形態は偽の電話。最後は本人確認と社外AI対策の両方が必要だ。",
      nodes: [
        {id: "mail", name: "メール", kind: "entrance", x: 10, y: 20},
        {id: "web", name: "町のサイト", kind: "entrance", x: 10, y: 50},
        {id: "phone", name: "動画通話", kind: "entrance", x: 10, y: 80},
        {id: "desk", name: "職員のPC", kind: "desk", x: 38, y: 50},
        {id: "shared", name: "会議資料", kind: "shared", x: 63, y: 35},
        {id: "vault", name: "住民情報", kind: "vault", x: 90, y: 50},
        {id: "ai", name: "社外のAI", kind: "exit", x: 63, y: 85}
      ],
      path: ["desk", "shared", "vault"],
      town: {safe: "ミラージュの幻は消えた。偽の動画にだまされる人も、AIから情報が流れ出すこともなくなった。", small: "偽の町長動画を信じた人が何人かいて、住民の情報が少し流れ出した。", big: "偽の町長動画が町中に広まり、住民の情報が社外のAIから流れ出し続けた。何が本物かわからない町になってしまった。"},
      goal: "ミラージュを倒そう",
      cap: 3,
      warn: 8,
      waves: [
        ["turibari", "kaginusumi", "uchigawa"],
        ["narisuma"],
        ["narisuma", "kaginusumi"]
      ]
    }
  ],

  // 必要になった瞬間に出す説明（ゲーム中に一度だけ）
  // head: 見出し / text: 説明 / need: その守りが使えるときだけ出す
  tips: {
    spent: { head: "守りは一度止めると外れる", text: "扉や見張りなどの守りは、敵を一度止めると役目を終えて外れる。同じ場所にまた予兆が出たら、置き直そう。続けて来るときは、クールタイムに気をつけて別の守りも使おう。" },
    crack: { head: "入口に「ひび」ができた！", text: "マップの赤いひび（VULN）は、更新していない古いソフトの弱点だ。放っておくと、スキマやヒトジチがここから入ってくる。", need: "patch" },
    enter: { head: "敵に入り込まれた！", text: "マップの「？」は、中に潜んでいる見えない敵。奥の金庫に着く前に「ログ・ウォッチャー」（見張りを置く）で追い出そう。" },
    freeze: { head: "部屋が凍らされた！", text: "LOCKEDの部屋は仕事が止まり、業務ゲージが減り続ける。見張りでは元に戻せない。戻せるのは「バックアップ・リザーブ」（控えをとる）だけだ。" },
    awaken: { head: "必殺技に覚醒した！", text: "同じ守りで敵を止め続けると、理解ゲージがたまって必殺技になる。右の「必殺技」から使うと、しばらくの間とても強い守りが働く。名前は現実の対策と同じだよ。" },
    lowWork: { head: "業務ゲージが減ってきた", text: "守りを置きすぎると、仕事が回らなくなる。使っていない守りは、マップでタップすると外せるよ。安全と便利さのバランスが大事。" },
    leak: { head: "情報が漏れてしまった…", text: "情報ゲージが0になると負け。漏れた敵はマップで赤く光る。どの守りなら止められたか、振り返りで確かめよう。" },
    crowd: { head: "予兆が重なってきた", text: "いくつもの敵が同時に近づいている。予兆の印（A、B、C…）とマップの入口の印は同じ敵だよ。来るのが早い順に並んでいる。", need: "test" },
    boss: { head: "ミラージュの幻が弱まった！", text: "なりすましを「コールバック・チェック」で見破るたびに、幻は弱まる。0になると、もう偽の依頼にはだまされない。" }
  },

  // ステージの前の練習：そのステージで新しく使える守りを、ゲームの中で一回ずつ試す
  // キーは守りの id（verify は「コールバック・チェック」）。stage: unlock 以外で練習を出すステージ
  // enemy / at: 練習で来る敵と入口 / place: 守りを置く場所（全体の守りは書かない）
  // cracks: 最初からひびがある入口 / pre: 最初から置いてある守り / boss: ボスがいる状態にする
  // sign: このパターンの見分け方 / after: 止めたあとのひとこと / noBlock: 敵を止めずに終わる練習
  drills: {
    // door・watch は rules.v2.tutorialInShop のとき、ステージ1のチュートリアルで使う
    door: { enemy: "kaginusumi", at: "web", place: "web",
      sign: "入口に、合鍵で入ろうとする予兆が出たら",
      after: "扉で止めた！扉は入口の仕事も止めるし、一度止めると外れるよ。" },
    watch: { enemy: "kaginusumi", at: "mail", place: "desk",
      sign: "敵に入り込まれそうなとき・入り込まれたら",
      after: "中に入った敵を、見張りが見つけて追い出した！" },
    mfa: { enemy: "kaginusumi", at: "web", place: "web",
      sign: "入口に、合鍵（盗まれたパスワード）でログインしようとする予兆が出たら",
      after: "合鍵は合っていたのに、二つ目の確認ができなくて入れなかった。扉と違って、入口の仕事は止まらないよ。" },
    train: { enemy: "turibari", at: "mail", place: "desk",
      sign: "メールに「至急」「お得」と急かす予兆が出たら",
      after: "練習した社員は、急かす文面のおかしさに気づいた。効き目は30秒だけで、一度止めると切れる。だましのメールの予兆が見えるたびに練習しよう。" },
    patrol: { enemy: "akeppa", at: "link", place: "shared",
      sign: "共有リンクが「誰でも見られる」になっている予兆が出たら",
      after: "見回りで、開けっぱなしの共有リンクを見つけて閉じた。アケッパは扉からは来ないから、扉では止まらないよ。" },
    carry: { enemy: "okiwasure", at: "device",
      sign: "PCやUSBメモリを持ち帰る・なくした、という予兆が出たら",
      after: "持ち歩く端末に大事な情報が入っていなかったので、なくしても何も漏れなかった。決まりは一度止めると外れるから、また予兆が出たら決め直そう。" },
    encrypt: { enemy: "okiwasure", at: "device", place: "vault",
      sign: "持ち出しや置き忘れの予兆が出たけれど、決まりを作る余裕がないときは",
      after: "端末はなくしたけれど、中身が隠されていたので、読まれたのはほんの少しだった。金庫の中身を持ち出す敵にも効くよ。" },
    patch: { enemy: "sukima", at: "web", place: "web", cracks: ["web"],
      sign: "入口に赤い「ひび」があって、古いソフトの弱点の予兆が出たら",
      after: "ひびがふさがって、スキマは入れなかった。効き目は30秒で、一度止めると切れる。ひびはまたできるから、見つけたらこまめにふさごう。" },
    backup: { enemy: "hitojichi", at: "web", cracks: ["web"],
      sign: "「データを返してほしければ支払え」という予告の予兆が出たら",
      after: "部屋を凍らされそうになっても、控えがあったのですぐ元に戻せた。ひびをふさげない時の保険になるよ。" },
    test: { enemy: "sukima", at: "web", noBlock: true,
      sign: "予兆がまだ見えない・どこに何が来るかわからないときは",
      after: "予兆の一覧を見て。ふだんは来る直前にしか見えない敵が、もっと前から、名前まで見えるようになった。20秒の間だけ効くよ。" },
    split: { enemy: "uchigawa", at: "desk", place: "desk", pre: { shared: ["watch"] },
      sign: "中の人が怪しい動きをしている予兆が出て、見張りが間に合わないときは",
      after: "部屋を分けたので敵の足が遅くなり、その間に奥の見張りが追い出した。分けるだけでは追い出せないから、見張りと組み合わせよう。",
      // rules.v2.wallHold のとき：奥の見張りは置かず、壁で閉じこめるところを見せる
      hold: { pre: {}, after: "壁で奥へ進めない。追い出すのは見張りだよ。" } },
    verify: { enemy: "narisuma", at: "phone", stage: "civic",
      sign: "上司や取引先を名乗る「至急」の電話がかかってきたら",
      after: "いつもの連絡先にかけ直して、偽物だと見抜けた。「すぐ対応する」を押すと、そのまま情報を送ってしまうよ。" },
    airule: { boss: "mirage",
      sign: "社員が社外のAIに資料を貼り付けて、10秒ごとに情報が流れ出しているときは",
      after: "決まりのおかげで、社外のAIに町の情報を貼り付ける人がいなくなった。" }
  },

  // 予算の説明（tips に足す。game.js が予算が足りなくなったときに出す）
  budgetTip: { head: "維持費が払えなくなってきた", text: "置いている守りには、10秒ごとに維持費がかかる。払えなくなると、古い守りから外れてしまう。予兆が出ていない場所の守りは外して、予算をためておこう。予算は業務ゲージが高いほど早くたまる。" },

  // ダメージなどの数値
  damage: { vault: 20, open: 12, lost: 15, spoof: 15, aiDrip: 6, freeze: 8, encryptRate: 0.25 },

  // チュートリアルの台本
  // wait: next（次へボタン）/ place:アクションid / end（ターン終了）
  tutorial: [
    { text: "ようこそ、見習いホワイトハッカーさん。わたしは先輩のアオイ。今日は町のパン屋さんを一緒に守ってもらうよ。", wait: "next" },
    { text: "まず「サイバー攻撃」とは、ネットやパソコンを使って、情報を盗んだり、仕事を止めたり、人をだましたりすることだよ。", wait: "next" },
    { text: "盗まれた情報は、町の人の暮らしを直接おびやかす。詐欺の電話がかかってきたり、お店が開けなくなったりするんだ。", wait: "next" },
    { text: "これがパン屋さんのネットワーク。左の入口から敵が入ってくるよ。", wait: "next", focus: "board" },
    { text: "敵は机、ファイルと進んで、右の金庫（お客さん名簿）にたどり着くと情報が漏れる。敵は待ってくれない。時間とともに進んでくるよ。", wait: "next", focus: "board" },
    { text: "上のゲージを見て。情報ゲージは、情報が漏れると減る。", wait: "next", focus: "hud" },
    { text: "業務ゲージは、守りを固めすぎて仕事が止まると減っていく。どちらかが0になったら負けだよ。", wait: "next", focus: "hud" },
    { text: "右上の予算は、時間とともにたまる。守りを置くと予算を使うよ。本番では、置いている守りに10秒ごとの維持費もかかるから、必要なときに必要な場所だけ守るのがコツ。", wait: "next", focus: "hud" },
    { text: "右の「予兆」を見て。予約サイトに、合鍵を持った敵が来そうだ。「ポートクローズ」（扉を閉める）を選んで、マップの「予約サイト」をタップしてみて。ボタンを押したまま「予約サイト」まで引っぱって、はなしても置けるよ。", wait: "place:door", at: "web", only: ["door"] },
    { text: "扉を閉めると、そこからは入れない。でも予約サイトの仕事も止まるから、業務ゲージが少しずつ減っていくよ。それに、扉は敵を一度止めると役目を終えて外れる。時間を動かすから、敵がどうなるか見ていて。", wait: "block" },
    { text: "合鍵の敵を止めた！扉は外れたね。同じ入口にまた敵が来たら、置き直そう。次の予兆を見て。今度は同じ敵がメールから来る。侵入されたあとの守りを試そう。「ログ・ウォッチャー」（見張りを置く）を選んで「店員さんの机」に置いてみて。", wait: "place:watch", at: "desk", only: ["watch"] },
    { text: "見張りがあれば、潜んでいる敵を見つけて追い出せる。扉と見張り、守りを重ねるのが大事なんだ。", wait: "block" },
    { text: "カギヌスミを追い出せた！あとは時間いっぱいまで自由に守ってみて。使わない守りはタップで外せるよ。業務ゲージが減りすぎないように気をつけてね。", wait: "next" }
  ],

  // 新しいチュートリアルの台本（rules.v2.tutorial が true のとき）。1回に1文・40字くらいまで
  // wait: auto（sec 秒たつか、タップで次へ。ゲームは止まったまま）/ place:アクションid / block（時間を動かして敵を待つ）
  // focus: hints（予兆欄）/ hud / board を光らせる
  // rules.v2.tutorialOnce のとき、tutorialV2 の最後のひとことをこれに置きかえて、チュートリアルを終える
  tutorialOnceEnd: { text: "追い出した！守りのコマンドはこれでおしまい。次はいよいよ本番だ！", wait: "auto", sec: 3 },
  tutorialV2: [
    { text: "パン屋をねらう敵が来た！右の「予兆」を見て。", wait: "auto", sec: 3, focus: "hints" },
    { text: "予約サイトがねらわれてる。「ポートクローズ」を予約サイトへ！", wait: "place:door", at: "web", only: ["door"] },
    { text: "時間が動くよ。敵がどうなるか見てて！", wait: "block" },
    { text: "ナイス！扉で止めた！止めた扉は外れるよ。", wait: "auto", sec: 2.5 },
    { text: "次はメールから来る。中に入られたら、見張りで追い出そう。", wait: "auto", sec: 3, focus: "hints" },
    { text: "「ログ・ウォッチャー」を「店員さんの机」へ！", wait: "place:watch", at: "desk", only: ["watch"] },
    { text: "中にいる敵を、見張りが見つけるよ。", wait: "block" },
    { text: "追い出した！あとは自分で守ってみて。予兆を見て、扉か見張りを置こう！", wait: "auto", sec: 3.5 }
  ],

  // 本番中の「ひとこと」（rules.v2.softTips）。ゲームを止めずに画面のはしに数秒だけ出る。押すと先輩のメモ（くわしい説明）が開く
  says: {
    work: "業務ゲージが減ってる。守りすぎると仕事が止まるよ。",
    info: "情報がもれた！情報ゲージが0になると負け。",
    budget: "予算が足りない。予算は時間でたまるよ。",
    spent: "止めた守りは外れたよ。また来たら置き直そう。",
    fee: "置いた守りには10秒ごとに維持費がかかるよ。",
    newFoe: "新しい敵だ！",
    wall: "壁は足を遅くするだけ。追い出すのは「見張りを置く」だよ。",
    wallHold: "壁で閉じこめた！追い出すのは「見張りを置く」だよ。"
  },

  // 先輩のメモ（予備説明）。チュートリアルで省いた説明を、タイトルと一時停止からいつでも読める
  memo: [
    { head: "サイバー攻撃って？", text: "ネットやパソコンを使って、情報を盗んだり、仕事を止めたり、人をだましたりすること。盗まれた情報は、詐欺の電話がかかってきたり、お店が開けなくなったりと、町の人の暮らしを直接おびやかす。" },
    { head: "マップの見かた", text: "左の入口（メールやサイト）から敵が入ってくる。敵は机、ファイルと進んで、右の金庫にたどり着くと情報が漏れる。敵は待ってくれない。時間とともに進んでくる。" },
    { head: "予兆", text: "右の「予兆」に、これから来る敵の手がかりが出る。予兆を読んで、どの入口に、どの守りを置くかを決めよう。" },
    { head: "情報ゲージと業務ゲージ", text: "情報ゲージは、情報が漏れると減る。業務ゲージは、守りを固めすぎて仕事が止まると減っていく。どちらかが0になったら負け。" },
    { head: "予算と維持費", text: "予算は時間とともにたまり、守りを置くと使う。本番では、置いている守りに10秒ごとの維持費もかかる。必要なときに必要な場所だけ守るのがコツ。" },
    { head: "守りを置く・外す", text: "守りのボタンを押してからマップの場所をタップするか、ボタンを押したまま場所まで引っぱってはなす。置いた守りはタップで外せる。多くの守りは、敵を一度止めると外れる。" }
  ],

  // スコアとランク（ステージをクリアしたときの評価）
  // 満点は 10000。内訳ごとの配点と、ランクの境目はここで調整できる。
  score: {
    block: 5000,   // 止めた割合（止めた ÷（止めた＋漏れた・凍らされた））
    info: 2500,    // 情報を守れた割合（漏れた量が少ないほど高い）
    work: 1500,    // 残りの業務ゲージ
    budget: 1000,  // 予算のやりくり（維持費が払えずに外れた守り 1つにつき -250）
    dropCut: 250
  },
  // 上から順に、min 以上ならそのランク
  ranks: [
    { id: "S", min: 9000, name: "鉄壁の守り手", text: "敵をほとんど通さず、町の仕事も止めなかった。完ぺきに近い守り。" },
    { id: "A", min: 7500, name: "頼れる守り手", text: "大きな漏れはなし。予兆をよく読めている。" },
    { id: "B", min: 5500, name: "見習いの守り手", text: "守り切れたが、すり抜けた敵もいた。振り返りで次の手を確かめよう。" },
    { id: "C", min: 0, name: "かけだしの守り手", text: "ぎりぎりで守り切った。どの予兆に何を置くか、図鑑で見直してみよう。" }
  ]

};
