"""振り返り（gen_recap.py）・予兆（gen_more.py）・負けたときのアドバイス（gen_more.py）を1つの学習データにまとめる。
各行の prompt の1行目に「何をしてほしいか」を書く（system 列なしでも区別できるように）。"""
import json, csv, random
random.seed(7)
RECAP_HEAD = "ステージの結果から、アオイ先輩として【振り返り】【その後の町】【現実でできること】を書いて。\n"
def recap(name):
    return [("recap", RECAP_HEAD + r["messages"][1]["content"], r["messages"][2]["content"]) for r in map(json.loads, open(f"leaklock_recap_{name}.jsonl"))]
more = json.load(open("more_rows.json"))
def split(rows, task):
    rows = [(task, p, c) for p, c in rows]; cut = int(len(rows) * 0.9); return rows[:cut], rows[cut:]
ht, he = split(more["hints"], "hint"); at, ae = split(more["advice"], "advice")
train, ev = recap("train") + ht + at, recap("eval") + he + ae
for name, rows in [("train", train), ("eval", ev)]:
    random.shuffle(rows)
    with open(f"leaklock_all_{name}.csv", "w", newline="") as f:
        w = csv.writer(f); w.writerow(["task", "prompt", "completion"]); w.writerows(rows)
    print(name, len(rows), {t: sum(r[0] == t for r in rows) for t in ("recap", "hint", "advice")})
