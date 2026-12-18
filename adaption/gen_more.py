"""LEAK/LOCK 学習データの追加分：
 1) 予兆の文（同じ敵でも毎回ちがう言い回し）
 3) ゲームオーバー時のアオイ先輩のアドバイス（場面に合わせて）
gen_recap.py の振り返りと合わせて1つのデータにする（combine.py）。
"""
import json, random, sys
random.seed(2027)
D = json.load(open(sys.argv[1] if len(sys.argv) > 1 else "data.json"))
E, A, U = D["enemies"], {a["id"]: a for a in D["actions"]}, D["ultimates"]
ST = D["stages"]
SINGLE = set(D["rules"]["singleUse"])
def skn(k):
    if k in A: return f"「{A[k]['skill']}」（{A[k]['name']}）"
    if k == "verify": return "「コールバック・チェック」（別の方法で確かめる）"
    return f"必殺技「{U[k]['skill']}」"
def node(st, kind=None, nid=None):
    for n in st["nodes"]:
        if (nid and n["id"] == nid) or (kind and n["kind"] == kind): return n
def vault(st): return node(st, "vault")["name"]

# ---------- 1) 予兆の文 ----------
# 段階：かすか（まだはっきりしない）／はっきり（もうすぐ来る）
SOFT = ["らしい", "かもしれない", "という話がある", "ような気配がある"]
H = {
 "turibari": lambda st, p: random.choice([
   f"「{random.choice(['至急','重要','最終通知','【要対応】'])}：{random.choice(['アカウントが停止されます','パスワードの有効期限が切れます','未払いの請求があります','荷物を受け取れませんでした','当選のお知らせ'])}」という見慣れないメールが{random.choice(['届き始めた','何通も届いている','{p}に紛れ込んでいる'])}。",
   f"{random.choice(['取引先','銀行','宅配業者','教育委員会','役所','保険会社','いつもの仕入れ先'])}を名乗るメールに、{random.choice(['ログイン画面へのリンク','見慣れないファイル','短縮されたURL','「こちらから確認」というボタン'])}が付いている。",
   f"{random.choice(['知らない送信元','一文字だけちがうアドレス','海外のアドレス'])}から、「{random.choice(['請求書を確認してください','今すぐ確認を','本人確認をお願いします','明日までに手続きを'])}」というメールが届いた。",
   f"{p}に、{random.choice(['急かす言葉ばかりのメール','ロゴが少しだけ違うメール','日本語が少しおかしいメール'])}が増えている。"]).replace("{p}", p),
 "kaginusumi": lambda st, p: random.choice([
   f"{p}で、{random.choice(['深夜に','朝方に','休みの日に'])}何{random.choice(['百','千'])}回もログイン失敗が続いている。",
   f"{random.choice(['他のサービス','有名なゲームサイト','通販サイト'])}から流出したパスワード一覧が出回っているらしい。",
   f"{p}に、{random.choice(['普段使われない国','見たことのない場所','同じ時間に遠く離れた二か所'])}からのログインが記録された。",
   f"{p}に、{random.choice(['同じパスワードでいろいろな名前を試す','使い回されたパスワードで次々と入ろうとする'])}動きがある。"]),
 "akeppa": lambda st, p: random.choice([
   f"{random.choice(['写真フォルダ','資料のフォルダ','名簿のファイル','予定表'])}の{p}が、{random.choice(['関係のない人にも開かれている','「リンクを知っている全員」に公開されている','検索サイトに出てしまっている'])}。",
   f"検索サイトで、{st['place']}の{random.choice(['資料','ファイル','写真'])}が見つかったと連絡があった。",
   f"使い終わったはずの{p}が、{random.choice(['まだ開ける状態のまま','期限なしで公開されたまま'])}になっている。"]),
 "okiwasure": lambda st, p: random.choice([
   f"{random.choice(['先生','職員','店員さん','担当の人'])}が、{vault(st)}を入れた{random.choice(['PC','USBメモリ','タブレット'])}を{random.choice(['家に持ち帰ろうとしている','電車に持ち込もうとしている','カフェで広げている'])}。",
   f"{vault(st)}を入れた{random.choice(['USBメモリ','ノートPC','スマホ'])}が一つ見当たらない。",
   f"{p}に、{random.choice(['ロックのかかっていない','暗号化されていない'])}データが入ったままになっている。"]),
 "sukima": lambda st, p: random.choice([
   f"{p}に{random.choice(['重大な弱点','まだ直っていないひび','攻撃に使われている弱点'])}が見つかったというニュースが流れた。",
   f"{p}に、{random.choice(['おかしな文字列','意味のない長いデータ','普通は送られない命令'])}が何度も送られている。",
   f"{random.choice(['更新されていないソフト','古いままのシステム','お知らせを無視していた更新'])}が、{p}にまだ残っているらしい。"]),
 "hitojichi": lambda st, p: random.choice([
   f"「{random.choice(['データを返してほしければ支払え','ファイルはすべて預かった','三日以内に連絡しろ'])}」という予告文が届いた。",
   f"{random.choice(['社内','院内','校内','庁内'])}のファイル名が、見慣れない名前に変わり始めた。",
   f"{p}の近くで、ファイルが{random.choice(['次々と開けなくなっている','勝手に書きかえられている'])}。"]),
 "uchigawa": lambda st, p: random.choice([
   f"{random.choice(['退職予定の','閉店後も残っている','夜勤明けの','担当が変わったばかりの'])}{random.choice(['職員','店員さん','スタッフ'])}が、{random.choice(['担当外の','普段は見ない'])}{vault(st)}を何度も開いている。",
   f"{random.choice(['深夜に','休日に','業務時間外に'])}一人の{random.choice(['職員','スタッフ'])}が、{random.choice(['大量のファイル','たくさんの記録'])}をダウンロードしている。",
   f"{p}から、{vault(st)}を{random.choice(['個人のメール','私物のUSB','外部のサービス'])}に送ろうとする動きがある。"]),
 "narisuma": lambda st, p: random.choice([
   f"{random.choice(['院長','校長','社長','上司','町長','取引先の部長'])}を名乗る人から、{random.choice(['急ぎの電話','至急の連絡','折り返しを求める電話'])}がかかってきそうだ。",
   f"{random.choice(['取引先','警察','役所','銀行'])}を名乗る人が、{vault(st)}を{random.choice(['送ってほしい','今すぐ見せてほしい','確認したい'])}と言っている。",
   f"「{random.choice(['今すぐ頼む','誰にも言わずに','時間がない'])}」と急かす電話が、{p}にかかってきそうだ。"]),
 "mirage": lambda st, p: random.choice([
   f"{random.choice(['町長','院長','校長'])}そっくりの{random.choice(['顔と声で','映像で'])}、{p}がかかってきそうだ。",
   f"{random.choice(['町長','上司'])}から「{random.choice(['至急、住民リストを送って','会議の資料をそのまま送って'])}」と動画通話が来そうだ。",
   f"{random.choice(['職員','誰か'])}が、{vault(st)}を{random.choice(['社外のAI','翻訳サイト','まとめサービス'])}に貼り付けようとしている。"]),
}
def soft(t):
    t = t.rstrip("。")
    for end in ["ている", "た", "だ", "ある", "いる"]:
        if t.endswith(end): break
    return t + random.choice(SOFT) + "。"
def where(st, ek):
    at = (D.get("attacks", {}).get(ek) or {}).get("at")
    if at and node(st, nid=at): return node(st, nid=at)
    sp = [s for s in st.get("spawns", []) if s["enemy"] == ek]
    if sp: return node(st, nid=sp[0]["at"])
    if ek in ("narisuma", "mirage") and node(st, nid="phone"): return node(st, nid="phone")
    k = {"akeppa": "exit", "okiwasure": "exit", "uchigawa": "desk"}.get(ek, "entrance")
    return node(st, k) or node(st, "entrance")
def hint_rows(n):
    out, seen = [], set()
    def ens(st): return sorted({e for w in st.get("waves", []) for e in w} | {s["enemy"] for s in st.get("spawns", [])} | {st[k] for k in ("boss", "mid") if st.get(k)})
    pairs = [(st, ek) for st in ST for ek in ens(st)]
    tries = 0
    while len(out) < n and tries < n * 30:
        tries += 1
        st, ek = random.choice(pairs)
        nd = where(st, ek); lv = random.choice(["かすか", "はっきり"])
        t = H[ek](st, nd["name"])
        if lv == "かすか": t = soft(t)
        p = (f"予兆の文を1つ書いて。敵の名前は出さず、町の人が気づける出来事として書く。\n"
             f"ステージ：{st['name']}（{st['place']}）\n敵：{E[ek]['name']}（{E[ek]['method']}）\n狙う場所：{nd['name']}\n守るもの：{vault(st)}\n段階：{lv}")
        if (p, t) in seen: continue
        seen.add((p, t)); out.append((p, t))
    return out

# ---------- 3) ゲームオーバー時のアドバイス ----------
WHY = {k: v for k, v in {
 "turibari": "急かす文面にあわてて、偽の画面にパスワードを入れてしまった",
 "kaginusumi": "よそで漏れたパスワードの使い回しで、正面から入られた",
 "akeppa": "共有リンクが誰でも見られる設定のままだった",
 "sukima": "更新していないソフトのひびから入られた",
 "hitojichi": "ひびから入られて、部屋を凍らされた",
 "uchigawa": "内側の人の持ち出しに気づけなかった",
 "narisuma": "なりすましの急ぎの依頼を、そのまま信じてしまった",
 "okiwasure": "大事な情報を入れた端末をなくしてしまった",
 "mirage": "本物そっくりの偽動画と、社外のAIへの貼り付けを見逃した"}.items()}
BEST = {"turibari": "train", "kaginusumi": "mfa", "akeppa": "patrol", "sukima": "patch", "hitojichi": "backup", "uchigawa": "watch", "narisuma": "verify", "okiwasure": "carry", "mirage": "verify"}
WRONG = {"turibari": "door", "kaginusumi": "watch", "akeppa": "door", "sukima": "watch", "hitojichi": "watch", "uchigawa": "door", "okiwasure": "watch"}
OPEN = ["くやしいね。でも、ここからが練習だよ。", "おつかれさま。何が起きたか、いっしょに見てみよう。", "負けたときこそ、いちばん学べるんだ。", "大丈夫、次はきっと守れる。", "あと少しだったね。", "うーん、今回は相手が一枚上手だったか。", "", ""]
CLOSE = ["次は予兆の文をよく読んで、先回りしよう。", "もう一回やってみよう！", "落ち着いて、一つずつ守ればいい。", "君ならできるよ。", "次のプレイで試してみて。", "", ""]
CAUSE = ["{e}に漏らされたのは、{w}からだよ。", "今回の決め手は{e}。{w}んだ。", "{e}の手口は、{w}というものだったね。"]
def advice_rows(n):
    out, seen = [], set()
    while len(out) < n:
        st = random.choice(ST[1:])
        es = sorted({e for w in st.get("waves", []) for e in w} | {s["enemy"] for s in st.get("spawns", [])} | {st[k] for k in ("boss", "mid") if st.get(k)})
        ek = random.choice(es); best = BEST[ek]
        case = random.choice(["missed", "wrong", "spent", "broke", "work"] if best in SINGLE else ["missed", "wrong", "broke", "work"])
        if case == "wrong" and ek not in WRONG: case = "missed"
        nd = where(st, ek)
        info = random.choice([0, 0, 0, 8, 15]) if case != "work" else random.randint(20, 70)
        work = 0 if case == "work" else random.randint(10, 80)
        budget = 0 if case == "broke" else random.randint(0, 6)
        placed = []
        if case == "wrong": placed = [WRONG[ek]]
        if case == "work": placed = random.sample([a for a in ["door", "mfa", "watch", "split", "encrypt", "patrol", "carry"] if a in A], 4)
        leakn = random.randint(2, 5)
        lines = [f"ゲームオーバーの場面にアドバイスして。アオイ先輩として、やさしい日本語で2〜4文。",
                 f"ステージ：{st['name']}（{st['place']}）",
                 f"負けた理由：{'業務ゲージが0（守りの置きすぎ）' if case == 'work' else '情報ゲージが0'}",
                 f"情報：{info}　業務：{work}　予算：{budget}",
                 f"最後に漏らした敵：{E[ek]['name']}（{E[ek]['method']}）×{leakn}・場所：{nd['name']}",
                 "そのとき置いていた守り：" + ("、".join(skn(a) for a in placed) if placed else "なし")]
        if case == "spent": lines.append(f"{skn(best)}は一度{E[ek]['name']}を止めて外れたまま、置き直していなかった")
        if case == "broke": lines.append("予算が足りず、予兆が出ても守りを置けなかった")
        p = "\n".join(lines)
        s = [random.choice(OPEN)]
        if case == "work":
            s.append(f"守りを{len(placed)}つも同時に置いていたから、維持費と仕事の止まりで業務ゲージが尽きてしまったんだ。")
            s.append(random.choice([f"{E[ek]['name']}の予兆が出たときだけ{skn(best)}を置いて、ほかは外しておこう。", f"守りは多いほどいいわけじゃない。予兆を見てから{skn(best)}のように必要なものだけ置こう。"]))
        else:
            s.append(random.choice(CAUSE).format(e=E[ek]["name"], w=WHY[ek]))
            if case == "missed" and best == "verify": s.append(random.choice([f"{nd['name']}で急ぎの依頼が来たら、{skn(best)}を選ぼう。", f"どんなに本物らしくても、依頼には{skn(best)}で答えよう。"]))
            elif case == "missed": s.append(random.choice([f"{nd['name']}に予兆が出たら、{skn(best)}を先に置いておこう。", f"予兆が{nd['name']}を指していたら、それが合図。{skn(best)}で先回りしよう。", f"次は{nd['name']}に{skn(best)}を置いて待ちかまえよう。"]))
            if case == "wrong": s.append(f"{skn(WRONG[ek])}は{E[ek]['name']}には効かないんだ。{nd['name']}には{skn(best)}を選ぼう。")
            if case == "spent": s.append(f"{skn(best)}は一度止めると外れるから、同じ予兆がまた出たら置き直そう。")
            if case == "broke": s.append(f"予兆が出ていない場所の守りは外して、予算をためておこう。そうすれば{skn(best)}をすぐ置ける。")
        s.append(random.choice(CLOSE))
        t = "".join(s)
        if p in seen: continue
        seen.add(p); out.append((p, t))
    return out

if __name__ == "__main__":
    h, a = hint_rows(int(sys.argv[2]) if len(sys.argv) > 2 else 1500), advice_rows(int(sys.argv[3]) if len(sys.argv) > 3 else 1500)
    json.dump({"hints": h, "advice": a}, open("more_rows.json", "w"), ensure_ascii=False)
    print(len(h), len(a))
