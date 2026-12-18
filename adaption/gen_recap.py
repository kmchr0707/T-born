"""LEAK/LOCK 振り返りAI の学習データを、ゲームの data.js から作る。
入力: ステージの結果（ゲームが実際に持っている情報だけ）
出力: 【振り返り】【その後の町】【現実でできること】
v4（2026-12-17）: 7ステージ・WAVE制（stage.waves / mid / boss）と星3つの評価に対応
v3（2026-12-16）: 守りと必殺技の技名（skill）に対応
v2（2026-12-16）: 予算・維持費、一度止めると外れる守り、ステージごとの必殺技、スコアとランクに対応
"""
import json, csv, random, sys

random.seed(2026)
D = json.load(open(sys.argv[1] if len(sys.argv) > 1 else "data.json"))
E, A, U = D["enemies"], {a["id"]: a for a in D["actions"]}, D["ultimates"]
STAGES = [s for s in D["stages"]]

SYSTEM = ("あなたは情報漏洩対策ゲーム「LEAK/LOCK」の先輩ホワイトハッカー、アオイです。"
          "ステージの結果を受け取り、初心者にもわかるやさしい日本語で、"
          "【振り返り】【その後の町】【現実でできること】の3つを短く書いてください。"
          "専門用語は【現実でできること】で1つだけ紹介し、それ以外は日常の言葉で説明します。")

# 敵ごとの「なぜ起きたか」「ゲームでの止め方」「現実のヒント」
WHY = {
 "turibari": ["急かす文面にあわてた社員が、偽の画面にパスワードを入れてしまったのが原因", "人がだまされると、扉を閉めていても内側から開けられてしまう"],
 "kaginusumi": ["よそで漏れたパスワードが使い回されていたのが原因", "正しい合鍵を持って正面から来るので、鍵が一つだけだと本人と見分けられない"],
 "akeppa": ["共有リンクが「誰でも見られる」設定のままだったのが原因", "攻撃されたのではなく、扉が最初から開いていた"],
 "sukima": ["更新を後回しにしたソフトのひびが原因", "ひびは放っておくほど増えていく"],
 "hitojichi": ["ひびから入った敵に部屋を凍らされたのが原因", "控えがないと、元に戻すまで仕事が止まり続ける"],
 "uchigawa": ["正しいIDを持つ内側の人の持ち出しが原因", "外の扉では止まらない、見えない敵だった"],
 "narisuma": ["上司を名乗る急ぎの依頼を、そのまま信じてしまったのが原因", "信頼につけ込む手口は、技術だけでは止まらない"],
 "okiwasure": ["大事な情報を入れた端末を持ち歩き、なくしてしまったのが原因", "漏洩は攻撃だけでなく、うっかりでも起きる"],
 "mirage": ["本物そっくりの偽動画と、許可のないAIへの貼り付けが原因", "見た目や声だけでは、もう本物かどうか判断できない"],
}
# (使えるようになっている必要がある守り・必殺技, 文)。そのステージで使えないものは選ばない
FIX = {
 "turibari": [("train", "予兆が出たら机に「練習する」を置いておけば、だまされにくくなる"), ("firewall", "必殺技のファイアウォールを使えば、怪しいリンク先への通信ごと止められる")],
 "kaginusumi": [("mfa", "予兆が出た入口に「鍵を二重にする」を置けば、合鍵だけでは入れなくなる"), ("door", "予兆が出た入口に「扉を閉める」を置けば止められる")],
 "akeppa": [("patrol", "予兆が出たら共有の場所に「見回る」を置けば、開けっぱなしのリンクを閉じられる")],
 "sukima": [("patch", "予兆が出たら入口で「隙間をふさぐ」を使えば、ひびから入れなくなる"), ("door", "ひびのある入口に「扉を閉める」を置いておけば、一度は止められる")],
 "hitojichi": [("patch", "「隙間をふさぐ」で入口のひびを消しておけば入られない"), ("backup", "「控えをとる」を置いておけば、凍らされてもすぐ元に戻せる")],
 "uchigawa": [("watch", "机や金庫に「見張りを置く」と、潜んでいる敵を見つけて追い出せる")],
 "narisuma": [("verify", "依頼が来たら「別の方法で確かめる」を選べば、偽物だと見抜ける")],
 "okiwasure": [("carry", "「持ち出しを決める」を置けば、そもそも端末に大事な情報が入らない"), ("encrypt", "金庫に「中身を隠す」を置けば、拾われても読めない")],
 "mirage": [("verify", "依頼には「別の方法で確かめる」で答え、「AIの使い方を決める」も置いておくと防げる")],
}
SINGLE = set(D["rules"]["singleUse"])
SC, RANKS = D["score"], D["ranks"]
TIP = {
 "turibari": [("フィッシング", "急かす文面のメールほど、送信元とリンク先を落ち着いて確かめよう。"),
              ("フィッシング", "メールのリンクからではなく、いつも使っている公式アプリやブックマークからログインしよう。")],
 "kaginusumi": [("多要素認証", "サービスごとに別のパスワードを使い、スマホでの確認（多要素認証）をオンにしておこう。"),
                ("パスワードリスト攻撃", "同じパスワードの使い回しをやめるだけで、合鍵の被害はぐっと減らせる。")],
 "akeppa": [("クラウドの設定ミス", "共有リンクを作ったら、公開範囲が「特定の人だけ」になっているか必ず確かめよう。"),
            ("設定の見直し", "使い終わった共有リンクは、こまめに止めておこう。")],
 "sukima": [("脆弱性", "スマホやパソコンの更新のお知らせは後回しにせず、早めに入れよう。"),
            ("ソフトの更新（パッチ）", "更新は弱点をふさぐ作業。自動更新をオンにしておくと安心だ。")],
 "hitojichi": [("ランサムウェア", "大事なデータは、普段使う場所とは別の場所に控え（バックアップ）を取っておこう。"),
               ("バックアップ", "控えがあれば、身代金を払わずに元に戻せる。外付けの保存先やクラウドに定期的に取っておこう。")],
 "uchigawa": [("内部不正", "見られる人を必要な人だけに絞り、誰が何を開いたか記録を残しておこう。"),
              ("ログ監視", "いつもと違う時間や量で情報を開く動きに気づける仕組みを作っておこう。")],
 "narisuma": [("ソーシャルエンジニアリング", "急ぎの依頼ほど、いつもの連絡先にかけ直して本人か確かめよう。"),
              ("なりすまし", "お金や個人情報を求められたら、一度電話を切って別の方法で確認しよう。")],
 "okiwasure": [("紛失・置き忘れ", "持ち歩く端末にはロックをかけ、必要のない情報は入れないようにしよう。"),
               ("暗号化", "スマホやパソコンの暗号化と画面ロックをオンにしておけば、なくしても読まれにくい。")],
 "mirage": [("ディープフェイク", "顔や声が本物そっくりでも、お金や情報の依頼は別の方法で確かめよう。"),
            ("シャドーAI", "会社や学校の情報は、許可されていないAIに貼り付けないようにしよう。")],
}
# 町の人（その後の町に出す登場人物）
PEOPLE = {
 "tutorial": ["予約していた常連のおばあさん", "パン屋の店主のタケダさん", "毎朝パンを買いに来る会社員"],
 "shop": ["特産品を注文した町の主婦", "ショップを営むミナミさん", "初めてネットで買い物をした高校生"],
 "school": ["3年生の子をもつ保護者", "担任のヤマダ先生", "運動会を楽しみにしていた子どもたち"],
 "delivery": ["荷物を待つ町の八百屋さん", "配達員のサトウさん", "薬を待つ一人暮らしのおじいさん"],
 "hospital": ["通院中の患者さん", "受付のイトウさん", "夜勤明けの看護師さん"],
 "townhall": ["町長", "窓口の職員さん", "町に住む家族"],
 "hostage": ["荷物を待つ町の八百屋さん", "配達員のサトウさん", "薬を待つ一人暮らしのおじいさん"],
 "civic": ["窓口の職員さん", "引っ越してきたばかりの家族", "町長"],
 "finale": ["町長", "町に住む家族", "窓口の職員さん"],
}
# 漏れたときに起きること（敵ごと。{vault} は金庫の名前、{who} は町の人）
HARM = {
 "turibari": ["{who}のもとに、本物そっくりの偽メールが届くようになった", "盗まれたパスワードで、{who}のアカウントが勝手に使われた"],
 "kaginusumi": ["{who}のアカウントに知らない誰かがログインし、勝手に買い物をされた", "使い回していたパスワードのせいで、{who}は別のサービスまで乗っ取られた"],
 "akeppa": ["{vault}のファイルが検索サイトに出てしまい、{who}は不安な日々を過ごしている", "誰でも見られたリンクから、{vault}が知らない人の手に渡った"],
 "sukima": ["ひびから入られたせいで{vault}が持ち出され、{who}にも連絡が届いた", "古いソフトのひびから入られ、{who}の情報まで外に出てしまった"],
 "hitojichi": ["部屋が凍らされて仕事が止まり、{who}は何時間も待たされた", "ファイルが開けなくなり、{who}への対応がすべて止まった"],
 "uchigawa": ["内側から持ち出された{vault}が売られ、{who}に知らない業者から電話がかかってきた", "信じていた仲間が{vault}を持ち出し、{who}はショックを受けている"],
 "narisuma": ["偽の依頼に送ってしまった情報が悪用され、{who}が詐欺の標的になった", "なりすましにだまされて送った{vault}が、詐欺グループの手に渡った"],
 "okiwasure": ["なくした端末から{vault}が読まれ、{who}に謝りの連絡をすることになった", "置き忘れた端末の中身が見られ、{who}の情報が外に出た"],
 "mirage": ["偽の町長動画が広まり、{who}は何を信じればいいかわからなくなった", "社外のAIに貼り付けられた情報が流れ出し、{who}の暮らしが少しずつおびやかされている"],
}
SAFE_LINES = ["{who}は、何も起きなかったことすら知らずに、いつもどおりの一日を過ごした。", "守りがうまく働いたおかげで、{who}の毎日は変わらない。", "{who}は今日も安心して{place}を使っている。"]

GOOD_OPEN = ["よく守り切ったね！", "おつかれさま！", "いい守りだったよ。", "時間いっぱい耐え切った！"]
MID_OPEN = ["守り切ったけど、少し漏れてしまったね。", "クリアはできた。でも、いくつか取りこぼしがあったよ。", "なんとか耐え切ったね。"]
BAD_OPEN = ["時間は守り切ったけど、たくさん漏れてしまった。", "クリアはしたけど、町への被害は大きかったよ。"]
OVER_OPEN = ["ここで力つきてしまったね。", "残念、ゲームオーバーだ。"]

def act_name(k):
    if k in A: return f"{A[k]['skill']}（{A[k]['name']}）" if A[k].get("skill") else A[k]["name"]
    if k in U: return f"{U[k].get('skill', U[k]['name'])}（必殺技・{U[k]['name']}）"
    if k == "verify": return "コールバック・チェック（別の方法で確かめる）"
    return k

# 文の中の「扉を閉める」などを「ポートクローズ（扉を閉める）」に直す
PLAIN = {a["name"]: f"{a['skill']}（{a['name']}）" for a in D["actions"] if a.get("skill")}
PLAIN["別の方法で確かめる"] = "コールバック・チェック（別の方法で確かめる）"
def with_skill(t):
    for k, v in PLAIN.items(): t = t.replace(f"「{k}」", f"「{v}」")
    return t

def unlocked(st):
    i = STAGES.index(st); acts = set()
    for x in STAGES[:i + 1]: acts |= set(x.get("unlock", [])) | set(x.get("ults", []))
    return acts | {"verify"}

def fix_text(ek, st):
    ok = unlocked(st)
    c = [t for need, t in FIX[ek] if need in ok] or [t for _, t in FIX[ek]]
    return with_skill(random.choice(c))

def score_of(c):
    nb = sum(c["blocks"].values()); bad = sum(c["leaks"].values()) + sum(c["enters"].values())
    parts = [round(SC["block"] * (nb / (nb + bad) if nb + bad else 1)), round(SC["info"] * max(0, 1 - c["leaked"] / 100)),
             round(SC["work"] * c["work"] / 100), max(0, SC["budget"] - SC["dropCut"] * c["dropped"])]
    total = sum(parts)
    return total, next(r for r in RANKS if total >= r["min"])

def block_options(ek, st):
    opts = [k for k in E[ek].get("block", {}).keys() if k in A or k in U or k == "verify"]
    if E[ek]["kind"] in ("insider",): opts = ["watch", "soc"]
    if E[ek]["kind"] in ("bait", "key", "crack", "ransom") and "firewall" not in opts: opts.append("firewall")
    ok = unlocked(st)
    return [o for o in opts if o in ok] or opts

def stage_enemies(st):
    es = sorted({e for w in st.get("waves", []) for e in w} | {s["enemy"] for s in st.get("spawns", [])} | ({st["mid"]} if st.get("mid") else set()))
    if st.get("boss"): es.append(st["boss"])
    return es

def vault_name(st):
    return next(n["name"] for n in st["nodes"] if n["kind"] == "vault")

def dmg(ek):
    k = E[ek]["kind"]
    d = D["damage"]
    return {"open": d["open"], "lost": d["lost"], "spoof": d["spoof"], "boss": d["spoof"]}.get(k, d["vault"])

def make_case(st, outcome):
    es = stage_enemies(st)
    n_enc = random.randint(2, 7 if not st.get("tutorial") else 3)
    enc = [random.choice(es) for _ in range(n_enc)]
    if st.get("boss") and st["boss"] not in enc: enc.append(st["boss"])
    blocks, leaks, enters = {}, {}, {}
    p_leak = {"safe": 0.0, "small": 0.25, "big": 0.6, "over": 0.75}[outcome]
    for ek in enc:
        r = random.random()
        if E[ek]["kind"] == "ransom" and r < p_leak:
            enters[ek] = enters.get(ek, 0) + 1; continue
        if r < p_leak: leaks[ek] = leaks.get(ek, 0) + 1
        elif r < p_leak + 0.12 and E[ek]["kind"] in ("bait", "key", "crack", "ransom"): enters[ek] = enters.get(ek, 0) + 1
        else:
            how = random.choice(block_options(ek, st))
            blocks[(ek, how)] = blocks.get((ek, how), 0) + 1
    leaked = sum(dmg(k) * n for k, n in leaks.items())
    if outcome == "safe": leaked = 0; leaks = {}
    if outcome == "small" and not leaks:
        ek = random.choice(es); leaks[ek] = 1; leaked = dmg(ek)
    if outcome == "small": leaked = min(leaked, 25)
    if outcome == "big" and leaked <= 25:
        ek = random.choice(es); leaks[ek] = leaks.get(ek, 0) + 2; leaked = max(leaked + 2 * dmg(ek), 30)
    if outcome == "over": leaked = max(leaked, 40)
    work = random.randint(5, 95)
    if outcome == "over":
        if random.random() < 0.4: work = 0; leaked = min(leaked, random.choice([40, 52, 60, 75, 88]))
        else: leaked = 100
    leaked = min(leaked, 100)
    ults = sorted({h for (_, h) in blocks if h in U})
    # 予算：維持費に使った量と、払えずに外れた守りの数
    fee = random.randint(0, 6 if st.get("tutorial") else 16)
    dropped = 0 if outcome == "safe" and random.random() < 0.8 else random.choice([0, 0, 0, 1, 1, 2, 3])
    # 一度で外れる守りを置き直さず、同じ敵に2回目を通されたか
    again = sorted(e for e, n in leaks.items() if n >= 2 and any(need in SINGLE for need, _ in FIX[e]))
    return dict(enc=enc, blocks=blocks, leaks=leaks, enters=enters, leaked=leaked, work=work, ults=ults, fee=fee, dropped=dropped, again=again)

def prompt_text(st, outcome, c):
    lines = [f"ステージ：{st['name']}（{st['place']}・守るもの：{vault_name(st)}）"]
    if outcome == "over":
        why = "情報ゲージが0" if c["work"] > 0 else "業務ゲージが0"
        lines.append(f"結果：ゲームオーバー（{why}）")
    else:
        lines.append(f"結果：{st['time']}秒守り切った")  # v5: 本番も制限時間を守り切ればクリア
    lines.append(f"漏れた情報：{c['leaked']}　残りの業務：{c['work']}")
    if outcome != "over":
        total, rank = score_of(c)
        lines.append(f"スコア：{total}／10000　ランク：{rank['id']}（{rank['name']}）")
        if not st.get("tutorial"):
            star = 1 + (100 - c["leaked"] >= 70) + (c["leaked"] == 0)
            lines.append(f"星：{'★' * star}{'☆' * (3 - star)}（クリア・情報70以上・流出ゼロ）")
    lines.append(f"維持費に使った予算：{c['fee']}　払えずに外れた守り：{c['dropped']}")
    b = [f"{E[e]['name']}（{act_name(h)}）" + (f"×{n}" if n > 1 else "") for (e, h), n in c["blocks"].items()]
    lines.append("止めた：" + ("、".join(b) if b else "なし"))
    l = [f"{E[e]['name']}" + (f"×{n}" if n > 1 else "") for e, n in c["leaks"].items()]
    lines.append("漏れた：" + ("、".join(l) if l else "なし"))
    if c["enters"]:
        lines.append("入り込まれた：" + "、".join(E[e]["name"] for e in c["enters"]))
    if c["again"]:
        lines.append("同じ敵に2回以上通された：" + "、".join(E[e]["name"] for e in c["again"]))
    if c["ults"]:
        lines.append("使った必殺技：" + "、".join(f"{U[u].get('skill', U[u]['name'])}（{U[u]['name']}）" for u in c["ults"]))
    # 敵と守りの説明もゲームから渡す（敵や守りが増えても、ここを読めば書けるようにする）
    seen = sorted(set(c["enc"]))
    lines.append("敵の手口：" + "／".join(f"{E[e]['name']}＝{E[e]['method']}（現実では{E[e]['term']}）" for e in seen))
    used = sorted({h for (_, h) in c["blocks"]} & set(A))
    if used:
        lines.append("使った守り：" + "／".join(f"{act_name(h)}＝{A[h]['desc']}" for h in used))
    return "\n".join(lines)

def completion_text(st, outcome, c):
    who = random.choice(PEOPLE[st["id"]])
    vault = vault_name(st)
    top_leak = max(c["leaks"], key=lambda k: (c["leaks"][k], dmg(k))) if c["leaks"] else None
    top_block = max(c["blocks"], key=lambda k: c["blocks"][k]) if c["blocks"] else None
    # 振り返り
    s = []
    s.append(random.choice({"safe": GOOD_OPEN, "small": MID_OPEN, "big": BAD_OPEN, "over": OVER_OPEN}[outcome]))
    if outcome != "over":
        total, rank = score_of(c)
        s.append(random.choice([f"ランク{rank['id']}、{rank['name']}だ。", f"スコアは{total}点、ランク{rank['id']}。"]))
    if top_block:
        e, h = top_block
        s.append(f"{E[e]['name']}を「{act_name(h)}」で止められたのは大きかった。" if h not in U
                 else f"必殺技の{U[h].get('skill', U[h]['name'])}で{E[e]['name']}を止めたのが決め手だったね。")
    if top_leak:
        w = WHY[top_leak]
        s.append(f"{E[top_leak]['name']}に漏らされたのは、{w[0]}。{w[1]}。")
        s.append(f"次は、{fix_text(top_leak, st)}よ。")
        if top_leak in c["again"]:
            s.append("扉や鍵のような守りは一度止めると外れるから、同じ予兆がまた出たら置き直そう。")
    elif c["enters"]:
        e = next(iter(c["enters"]))
        s.append(f"{E[e]['name']}には一度入り込まれたけど、奥に進まれる前に追い出せた。次は、{fix_text(e, st)}よ。")
    else:
        s.append("予兆を見て先回りできていたのが勝因だよ。")
    if outcome != "over" and c["work"] < 25:
        s.append("ただ業務ゲージがかなり減っていた。守りを置きすぎると仕事が回らなくなるから、使わない守りは外していこう。")
    if c["dropped"]:
        s.append(f"維持費が払えずに守りが{c['dropped']}つ外れていた。予兆が出ていない場所の守りは外して、予算をためておこう。")
    if outcome == "over" and c["work"] == 0:
        s.append("今回は守りを固めすぎて仕事が止まってしまった。安全と便利さのバランスも大事なんだ。")
    recap = "".join(s)
    # その後の町
    if outcome == "safe":
        town = st["town"]["safe"] + random.choice(SAFE_LINES).format(who=who, place=st["place"])
    else:
        e = top_leak or random.choice(stage_enemies(st))
        harm = random.choice(HARM[e]).format(who=who, vault=vault)
        base = st["town"]["small"] if outcome == "small" else st["town"]["big"]
        town = f"{harm}。{base}" if random.random() < 0.5 else f"{base}{harm}。"
    # 現実でできること
    focus = top_leak or (top_block[0] if top_block else random.choice(stage_enemies(st)))
    term, tip = random.choice(TIP[focus])
    real = f"{tip}現実では「{term}」と呼ばれているよ。" if random.random() < 0.5 else f"現実の名前は「{term}」。{tip}"
    return f"【振り返り】{recap}\n【その後の町】{town}\n【現実でできること】{real}"

def build(n_per, seed_offset=0):
    rows = []
    for st in STAGES:
        for outcome in ["safe", "small", "big", "over"]:
            for _ in range(n_per):
                c = make_case(st, outcome)
                rows.append((prompt_text(st, outcome, c), completion_text(st, outcome, c)))
    # 重複を消す
    seen, out = set(), []
    for p, a in rows:
        if p in seen: continue
        seen.add(p); out.append((p, a))
    random.shuffle(out)
    return out

rows = build(int(sys.argv[2]) if len(sys.argv) > 2 else 26)
cut = int(len(rows) * 0.9)
train, test = rows[:cut], rows[cut:]
for name, rs in [("train", train), ("eval", test)]:
    with open(f"leaklock_recap_{name}.jsonl", "w") as f:
        for p, a in rs:
            f.write(json.dumps({"messages": [{"role": "system", "content": SYSTEM}, {"role": "user", "content": p}, {"role": "assistant", "content": a}]}, ensure_ascii=False) + "\n")
    with open(f"leaklock_recap_{name}.csv", "w", newline="") as f:
        w = csv.writer(f); w.writerow(["system", "prompt", "completion"])
        for p, a in rs: w.writerow([SYSTEM, p, a])
print(len(train), len(test))
