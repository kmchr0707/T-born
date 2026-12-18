"""予兆・怪しい電話の文面を増やすための種データ（data.js の予兆から作る）"""
import json, csv, sys
D = json.load(open(sys.argv[1] if len(sys.argv) > 1 else "data.json"))
E = D["enemies"]
CALL = {
 "hospital": ["院長だ。今すぐ患者リストを送ってくれ。会議で使う。", "薬局の者です。至急、今日の患者さんのリストをメールでいただけますか。"],
 "townhall": ["町長だ。至急、住民リストを送ってほしい。理由はあとで話す。", "町長です。動画で失礼。今日中に住民情報をまとめて送って。"],
}
rows = []
for st in D["stages"]:
    nodes = {n["id"]: n["name"] for n in st["nodes"]}
    for i, sp in enumerate(st["spawns"]):
        e = E[sp["enemy"]]
        prompt = f"場所：{st['place']}\n入口：{nodes[sp['at']]}\n敵：{e['name']}（{e['method']}）"
        out = f"予兆：{sp['hint']}"
        if e["kind"] == "spoof":
            c = CALL.get(st["id"], ["至急、情報を送ってほしい。今すぐ頼む。"])
            out += f"\n電話のセリフ：{c[i % len(c)]}"
        rows.append((prompt, out))
with open("leaklock_hints_seed.csv", "w", newline="") as f:
    w = csv.writer(f); w.writerow(["prompt", "completion"]); w.writerows(rows)
print(len(rows))
