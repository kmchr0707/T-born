// このファイルは tools/build_ai_text.py が作る。手で書き換えない。
// Adaption（AutoScientist）で学習したモデルが書いた「予兆」と「ゲームオーバー時のアドバイス」。
window.LL_AI = {
 "source": {
  "tool": "Adaption AutoScientist",
  "run": "5ec7e683-8d43-4d76-87a1-e3b5f6ccd27a",
  "model": "Qwen/Qwen3.5-9B",
  "winRate": 0.4413,
  "note": "Adaption で学習したモデル（LoRA）が Colab で書いた文。学習済みモデルの出力だけを使用"
 },
 "hints": [
  {
   "enemy": "uchigawa",
   "stage": "hospital",
   "at": "desk",
   "places": [
    "hospital"
   ],
   "text": "朝の受付、PC の画面がふっと白く点滅した。「カルテのデータ、昨日の夜から消えちゃって」と、看護師が慌てて叫んだ。"
  },
  {
   "enemy": "narisuma",
   "stage": "civic",
   "at": "phone",
   "places": [
    "civic",
    "finale"
   ],
   "text": "庁舎の裏口で、本来なら予約もしていない住民の行列が突然形成される。"
  },
  {
   "enemy": "sukima",
   "stage": "delivery",
   "at": "web",
   "places": [
    "delivery",
    "hostage"
   ],
   "text": "朝の配送センター内、古びたサーバー室の換気扇が、いつもより少しだけ「きしむ」ような乾いた音を立てて止まりかけた。"
  },
  {
   "enemy": "kaginusumi",
   "stage": "finale",
   "at": "web",
   "places": [
    "civic",
    "finale"
   ],
   "text": "深夜の町役場前、普段なら人通りが絶えない広場の巨大な電子掲示板に、誰の心にも響かない「カ」の文字が、静かに、しかし確実に消え始めました。"
  },
  {
   "enemy": "turibari",
   "stage": "civic",
   "at": "mail",
   "places": [
    "civic",
    "finale"
   ],
   "text": "突然、町役場の窓口で住民票の発行を求めた際に、係員が「ご本人確認のため、メールで送付された写真のコピーを預かる」と言い出した。"
  },
  {
   "enemy": "narisuma",
   "stage": "finale",
   "at": "phone",
   "places": [
    "civic",
    "finale"
   ],
   "text": "町役場の巨大なモニターで、住民向けの防災動画通話が行われていた。"
  },
  {
   "enemy": "kaginusumi",
   "stage": "civic",
   "at": "web",
   "places": [
    "civic",
    "finale"
   ],
   "text": "深夜の静寂が、役場のサーバー室の換気扇の音だけを残す中、住民の誰かが「町公式の健康診断結果」をブラウザで開こうとした瞬間だ。"
  },
  {
   "enemy": "turibari",
   "stage": "hospital",
   "at": "mail",
   "places": [
    "hospital"
   ],
   "text": "朝の診察室。医師がカルテを開く手元を、患者が「待ってて」と慌てて叫んだ。"
  },
  {
   "enemy": "turibari",
   "stage": "hospital",
   "at": "mail",
   "places": [
    "hospital"
   ],
   "text": "「先生、昨日のカルテの用紙が、いつの間にか真っ黒な文字で埋め尽くされ、ページをめくれなくなっています」。"
  },
  {
   "enemy": "kaginusumi",
   "stage": "delivery",
   "at": "web",
   "places": [
    "delivery",
    "hostage"
   ],
   "text": "朝の配送センターで、いつもと少し違う「静けさ」が漂う。荷物を積むトラックのエンジン音が、慣例よりも数秒遅れて始まった。"
  },
  {
   "enemy": "akeppa",
   "stage": "school",
   "at": "link",
   "places": [
    "school"
   ],
   "text": "放課後の静まり返った校庭で、児童名簿を預かっていた担任の先生が、ページをめくる手を止めた。"
  },
  {
   "enemy": "kaginusumi",
   "stage": "shop",
   "at": "web",
   "places": [
    "shop"
   ],
   "text": "朝の通勤ラッシュ中、スマホでいつものネットショップにアクセスした瞬間、画面が数秒間だけ凍りつき、ローディングのアニメーションが一向に動き出さない。"
  },
  {
   "enemy": "kaginusumi",
   "stage": "finale",
   "at": "web",
   "places": [
    "civic",
    "finale"
   ],
   "text": "夕刻、町役場の入口で、いつもなら大勢で行列を作る住民たちが、なぜか一斉に立ち止まっている。誰も窓口へは進まない。"
  },
  {
   "enemy": "turibari",
   "stage": "delivery",
   "at": "mail",
   "places": [
    "delivery",
    "hostage"
   ],
   "text": "「お客様へ」の件名は、いつもの配送業者のロゴが貼ってある。"
  },
  {
   "enemy": "turibari",
   "stage": "shop",
   "at": "mail",
   "places": [
    "shop"
   ],
   "text": "町内ネットショップの会員ページにログインしようとしたら、突然「ポイント更新のお知らせ」が届いたが、送信元が公式アドレスではなく、微妙に似せた変なドメインだった。"
  },
  {
   "enemy": "turibari",
   "stage": "delivery",
   "at": "mail",
   "places": [
    "delivery",
    "hostage"
   ],
   "text": "朝の配送センターで、普段なら「早朝の配送業者が到着する時間」に、倉庫入口がなぜか誰もいないままだった。その隙間から、誰かが静かに差し出した封筒。"
  },
  {
   "enemy": "turibari",
   "stage": "hostage",
   "at": "mail",
   "places": [],
   "text": "あ、今日のメールボックスがいつもより少し重たいような気がする。"
  },
  {
   "enemy": "turibari",
   "stage": "shop",
   "at": "mail",
   "places": [
    "civic",
    "finale",
    "shop"
   ],
   "text": "みんな、この『町のお知らせ』のメールは怪しいよ。差出人は『町役場』じゃなくて、町ネットショップ管理事務局ってなってる。"
  },
  {
   "enemy": "kaginusumi",
   "stage": "delivery",
   "at": "web",
   "places": [
    "delivery",
    "hostage"
   ],
   "text": "朝の配送準備中、通常なら昨日のデータが更新されるはずの「お届け先リスト」の画面が、一瞬だけ画面を白く瞬かせて消えた。"
  },
  {
   "enemy": "kaginusumi",
   "stage": null,
   "at": null,
   "places": [
    "tutorial"
   ],
   "text": "朝、パン屋の予約サイトを開いた瞬間、昨日まで「今日」の予約が何件か入っていたはずの番号が、突然「先週」の番号に書き換わっていることに気づく。"
  },
  {
   "enemy": "narisuma",
   "stage": "civic",
   "at": "phone",
   "places": [
    "civic",
    "finale"
   ],
   "text": "動画通話の画面で、住民が「新しい公共事業の進捗状況」を報告しているはずの部屋に、カメラアングルを微妙にずらして撮影された映像が映し出されている。"
  },
  {
   "enemy": "turibari",
   "stage": "hospital",
   "at": "mail",
   "places": [
    "hospital"
   ],
   "text": "突然、待合室のモニターから「当院の予約完了通知」として、患者のカルテデータが漏洩したとのメールが届いた。"
  },
  {
   "enemy": "turibari",
   "stage": "civic",
   "at": "mail",
   "places": [
    "civic",
    "finale"
   ],
   "text": "お住まいの地域で、先日の豪雨災害に伴う緊急の住民名簿修正手続きが行われるとのメールが届きました。"
  },
  {
   "enemy": "turibari",
   "stage": "shop",
   "at": "mail",
   "places": [
    "shop"
   ],
   "text": "朝、いつものように町のネットショップのページを開くと、画面の隅にご登録ありがとうございます。本日限定でポイント 500 円を贈呈します。"
  },
  {
   "enemy": "kaginusumi",
   "stage": "finale",
   "at": "web",
   "places": [
    "civic",
    "finale"
   ],
   "text": "朝、町役場の窓口で住民情報が漏れるという噂が囁かれ、人々は不安を隠せず、各自のマイカーのロックをかけたまま、家から出ることを躊躇している。"
  },
  {
   "enemy": "turibari",
   "stage": "shop",
   "at": "mail",
   "places": [
    "delivery",
    "hostage"
   ],
   "text": "お世話になっております。先ほど、当店の会員特典として『限定版の季節の果物セット』が、ご登録の会員情報に基づき、自動的にあなたの住所へ配送されました。"
  },
  {
   "enemy": "uchigawa",
   "stage": "hospital",
   "at": "desk",
   "places": [
    "hospital"
   ],
   "text": "朝の診察時間、受付の PC が突然画面を真っ暗に落として動けなくなった。"
  },
  {
   "enemy": "turibari",
   "stage": "school",
   "at": "mail",
   "places": [
    "school"
   ],
   "text": "朝の放課後、ミナトハラ小学校の保健室で担任の先生が、児童名簿を慎重に机の引き出しの奥へとしまい込んだ。その時、廊下を歩く保護者向け連絡の「緊急メール」が届いた。"
  },
  {
   "enemy": "kaginusumi",
   "stage": "hospital",
   "at": "web",
   "places": [],
   "text": "朝、予約サイトの入力画面を開いた瞬間、昨日入力した「パスワード」の欄だけが、いつの間にか別人のメールアドレスに書き換わっていた。"
  },
  {
   "enemy": "turibari",
   "stage": "finale",
   "at": "mail",
   "places": [
    "civic",
    "finale"
   ],
   "text": "町の大通り、夕刻の静寂が訪れると、突然、複数の住民のスマートフォンが同時に「町役場の緊急通知」のように振動し始めた。"
  },
  {
   "enemy": "sukima",
   "stage": "hostage",
   "at": "web",
   "places": [
    "delivery",
    "hostage"
   ],
   "text": "深夜 2 時、配送センターのサーバー室で、通常より 3 秒遅れた「朝の配車表」が自動更新された。"
  },
  {
   "enemy": "narisuma",
   "stage": "civic",
   "at": "phone",
   "places": [
    "civic",
    "finale"
   ],
   "text": "町役場の職員室で、住民情報データベースにアクセスする画面が開く。"
  },
  {
   "enemy": "uchigawa",
   "stage": "finale",
   "at": "desk",
   "places": [
    "civic",
    "finale"
   ],
   "text": "町役場の深夜、大勢の職員が退散した後の静寂。突然、地下資料室のドアが、誰にも気づかれずにわずかに開け放たれたまま。"
  },
  {
   "enemy": "uchigawa",
   "stage": "hospital",
   "at": "desk",
   "places": [
    "hospital"
   ],
   "text": "朝一番の診察開始前に、受付の PC が突然、普段とは異なる「静電気のにおい」を放ち、キーボードのゴムパッドが微かに温かくなっている。"
  },
  {
   "enemy": "okiwasure",
   "stage": "hospital",
   "at": "device",
   "places": [
    "hospital"
   ],
   "text": "今日も、カルテを閉じた瞬間、机の角から『ピコン』と小さな音がした。"
  },
  {
   "enemy": "hitojichi",
   "stage": "hospital",
   "at": "web",
   "places": [
    "hospital"
   ],
   "text": "朝の病院、静かな廊下を歩いていると、病室のモニタリング画面だけが、まるで呼吸をするかのように、規則正しいリズムで点滅し続けていた。"
  },
  {
   "enemy": "narisuma",
   "stage": "finale",
   "at": "phone",
   "places": [],
   "text": "会議室の巨大な画面で、いつもの町役長が笑って挨拶をしようとしたその瞬間、彼の口元は自然な笑みではなく、ぎこちなく、わずかに歪んで動き出している。"
  },
  {
   "enemy": "kaginusumi",
   "stage": "civic",
   "at": "web",
   "places": [
    "civic",
    "finale"
   ],
   "text": "町役場の窓口で、住民の健康保険証と年金受給額を両方とも必要だと言われたら、それはシステムが「パスワードの使い回し」を許容する危険な状態の予兆です。"
  },
  {
   "enemy": "hitojichi",
   "stage": "hospital",
   "at": "web",
   "places": [
    "hospital"
   ],
   "text": "朝、病院内の予約システムにアクセスした瞬間、画面のロードが通常より 3 秒ほど遅延し、マウスのカーソルが微妙に左右に揺れるような挙動を見せた。"
  },
  {
   "enemy": "uchigawa",
   "stage": "finale",
   "at": "desk",
   "places": [
    "civic",
    "finale"
   ],
   "text": "正門をくぐり、住民サービス課の静かな室内へと入ると、一見何事もないかのように見えた。"
  },
  {
   "enemy": "narisuma",
   "stage": "finale",
   "at": "phone",
   "places": [
    "civic",
    "finale"
   ],
   "text": "町役場の緊急動画通話画面に、本来の役所長とは別人の顔が映っている。"
  },
  {
   "enemy": "okiwasure",
   "stage": "hospital",
   "at": "device",
   "places": [
    "hospital"
   ],
   "text": "医務室のドアを開けた瞬間、机の上のカルテがふと『ズラッ』と一列崩れ、横に置かれた電源ケーブルだけが静かに、しかし確実な勢いで床へ転がっていることに気づいた。"
  }
 ],
 "advice": [
  {
   "enemy": "kaginusumi",
   "stage": "delivery",
   "reason": "info",
   "places": [
    "delivery",
    "hostage"
   ],
   "text": "あえ、カギヌスミにパスワードを盗まれている間に、守りの「ダブルロック」も外れてしまっているのね。せめて情報を少し増やしておけば、こんなに簡単に負けることがなかったのに……配送センターは大事だから、次はもう一度ゆっくり、本当に安全なパスワードだけを選んでね。"
  },
  {
   "enemy": "sukima",
   "stage": "delivery",
   "reason": "info",
   "places": [
    "delivery",
    "hostage"
   ],
   "text": "あら、お疲れ様だったね。でも、情報ゲージが空になってしまい、今回は残念だった。「スキマ」という古い弱点を、配送システムで 2 回も見逃してしまっているのだから、もっと注意が必要だった。「ログ・ウォッチャー」で守りを作っていたのはよくやったけど、敵はそれ以上に情報が必要だったんだ。"
  },
  {
   "enemy": "kaginusumi",
   "stage": "shop",
   "reason": "info",
   "places": [],
   "text": "「カギヌスミ」のパスワードを漏らしたのが原因で、ログ・ウォッチャーも間に合わず、情報ゲージが尽きてしまいました。これからはパスワード管理に気をつけ、見張りを入れる前にまず情報漏洩を防ぐよう注意してください。次はもっと慎重に動き、同じ失敗は繰り返さないでくださいね。"
  },
  {
   "enemy": "kaginusumi",
   "stage": "civic",
   "reason": "info",
   "places": [
    "civic",
    "finale"
   ],
   "text": "あら、カギヌスミのパスワードを漏らしてしまい、予算も尽きてしまったのね。おかげで、業務が進めば進むほど情報ゲージが減ってしまい、役場は閉鎖されることになった。でも大丈夫、次はしっかり準備して、失敗しないように気をつけてね。"
  },
  {
   "enemy": "hitojichi",
   "stage": "hostage",
   "reason": "info",
   "places": [],
   "text": "あら、ごめんね、ヒトジチにデータを取られてしまって、情報が足りなくなってしまったんだ。次は「守り」をちゃんと置いてから進もうね。ゆっくり頑張れば、必ずクリアできるから信じて！"
  },
  {
   "enemy": "akeppa",
   "stage": "school",
   "reason": "info",
   "places": [],
   "text": "あえ、情報ゲージが 0 になってしまったね。アケッパの公開設定ミスが 5 回も重なったから、コンフィグ・パトロールも効きませんでした。でも、次はもっと慎重に共有リンクを確認してね。"
  },
  {
   "enemy": "kaginusumi",
   "stage": "delivery",
   "reason": "work",
   "places": [],
   "text": "うーん、今回は守りすぎたみたい。カギヌスミを逃がして、業務ゲージが 0 になったんだ。「ポートクローズ」で扉を閉めたら、中から漏れてしまったパスワードを使われるのよ。次はもっと見守りつつ、必要なだけ守りを置いて、パスワードを守ってあげなさいね。"
  },
  {
   "enemy": "akeppa",
   "stage": "school",
   "reason": "info",
   "places": [
    "school"
   ],
   "text": "ねえ、アケッパの共有リンクを見過ぎて、重要な情報を抜かしてしまったのね。「ポートクローズ」で扉を閉めても、情報の窓は開いていなかったんだ。業務は頑張ったのに情報ゲージが 0 になっちゃったから、ちょっと泣きたくなるね。でも、次はミナトハラ小学校の裏の窓から、ゆっくり情報を集めてみせるから大丈夫。"
  },
  {
   "enemy": "turibari",
   "stage": "school",
   "reason": "info",
   "places": [],
   "text": "あえ、ツリバリというだましのメールを止めることができず、情報ゲージが 0 になってしまったのね……ごめんね。「ポートクローズ」で扉を閉めていたのに、メールの罠を完全に防げなかったのは残念だわ。次はもっと気をつけて、メールの送信元を慎重に確認しながら進もうね。"
  },
  {
   "enemy": "hitojichi",
   "stage": "hostage",
   "reason": "info",
   "places": [],
   "text": "ごめんね、ヒトジチにデータを人質に取られてしまったから、情報ゲージがゼロになって負けてしまったの。次は守りを用意して、ヒトジチを無視しないように注意しながら、ゆっくり準備をしながら進めてね。"
  },
  {
   "enemy": "turibari",
   "stage": "shop",
   "reason": "work",
   "places": [],
   "text": "「ツリバリ」のだましメールに気を取られすぎて、重要な業務に注ぐ時間が足りなくなりましたね。守りばかりを置いて設備を分けるだけで、侵入した犯人を特定することもできませんでした。落ち着いてメールを見直してみましょうか、一緒に復旧の道を探しますか。"
  },
  {
   "enemy": "narisuma",
   "stage": "finale",
   "reason": "info",
   "places": [],
   "text": "情報ゲージが 0 になってしまい、残念ながらゲームオーバーになりましたね。ごめんね、悲しいね。ナリスマさんの動画通話に気を取ってしまい、重要な情報を入手するのを忘れてしまったのだった。大丈夫、次はもっと注意して、守りも用意して挑んでね。"
  },
  {
   "enemy": "narisuma",
   "stage": "civic",
   "reason": "info",
   "places": [],
   "text": "さあ、情報ゲージが尽きてしまったね。ナリスマの依頼を動画通話で受け取ってしまい、大切な予算が底をついたのよ。あわてて守りを置こうとしても、もう間に合わないんだもの。次はもっと慎重に動いて、早めに情報を集めるようにしてね。"
  },
  {
   "enemy": "uchigawa",
   "stage": "hospital",
   "reason": "info",
   "places": [],
   "text": "うわー、情報ゲージが 0 になってしまい、今回は残念でした……。ウチガワという内部の人が、受付の PC から 5 回も情報を漏らしてしまいましたね。でも心配ないから、次はもっとポートクローズを厳密に守って頑張ろうね！"
  },
  {
   "enemy": "sukima",
   "stage": "hostage",
   "reason": "work",
   "places": [],
   "text": "ねえ、大丈夫よ。業務ゲージがゼロになったのは、守りをやりすぎたからだったんだ。「ダブルロック」や「セグメント・ウォール」で固めた結果、スキマが隙間から入ってくるんだ。もう、少しだけ守りを減らして、動きを柔軟にしようね。"
  },
  {
   "enemy": "kaginusumi",
   "stage": "school",
   "reason": "info",
   "places": [
    "school"
   ],
   "text": "情報ゲージが尽きてしまったのね……ミナトハラ小学校での任務は残念ながら終わってしまいました。カギヌスミを 3 回も漏らしてしまったのは痛し痒しで、パスワードの使い回しはもっと慎重に扱わなければいけないわ。"
  }
 ]
};
