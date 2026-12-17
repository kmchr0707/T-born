#!/usr/bin/env python3
"""Adaption で学習したモデルが Colab で書いた文（leaklock_generated.json）を、ゲーム用の js/ai_text.js に変換する。

使い方:
  python3 tools/build_ai_text.py <leaklock_generated.json> <run_id> <win_rate> [model]
例:
  python3 tools/build_ai_text.py leaklock_generated_run2.json 49a135d9-2d45-4142-a021-e746ca2ddd78 0.7753

- 学習済みモデルの文（"trained"）だけを使う。学習前の文（"base"）は比較用で、ゲームには入れない。
- 見出し・太字などの飾りを外し、ゲームの画面に収まる長さに切る。
- 今のルールと合わない文（WAVE の話、敵の名前が出る予兆、話し手の取り違えなど）は落とす。
"""
import json, re, sys, subprocess, os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
D = json.loads(subprocess.run(["node", "-e", 'global.window={};require(process.argv[1]);process.stdout.write(JSON.stringify(window.LL_DATA))',
                               os.path.join(ROOT, "js", "data.js")], capture_output=True, text=True, check=True).stdout)
ENEMY = {e["name"]: k for k, e in D["enemies"].items()}
NAMES = list(ENEMY)

def clean_lines(text):
    out = []
    for line in text.replace("\r", "").split("\n"):
        s = line.strip()
        if not s or s.startswith("#") or set(s) <= set("-—=*_ "):
            continue
        s = re.sub(r"\*\*|__|`", "", s)
        s = re.sub(r"^[-*・>]\s*", "", s)
        s = re.sub(r"^アオイ先輩[：:]\s*", "", s)
        # 「【予兆文】」「予兆：かすか」「ステージ 6：町役場」のような見出しだけの行は捨てる
        if re.fullmatch(r"[【\[]?[^。！？]{0,24}[】\]]?", s) and ("予兆" in s or "ステージ" in s or "【" in s):
            continue
        s = re.sub(r"^【[^】]{0,20}】\s*", "", s)
        out.append(s)
    return "".join(out)

def sentences(text):
    return [x for x in re.findall(r"[^。！？]*[。！？]", text) if x.strip()]

def clip(text, max_sent, max_len):
    out = ""
    for s in sentences(text)[:max_sent]:
        if len(out) + len(s) > max_len:
            break
        out += s
    out = out.strip(" 　")
    # 片方だけ残ったかぎかっこは外す
    for a, b in (("「", "」"), ("『", "』")):
        if out.count(a) != out.count(b):
            out = out.replace(a, "").replace(b, "")
    return out

# 文に出てくる場所の言葉 → そのステージ。ほかのステージの場所が出てくる文は、そのステージでしか使わない
PLACE = {"パン屋": ["tutorial"], "ネットショップ": ["shop"], "小学校": ["school"], "学校": ["school"], "児童": ["school"],
         "配送": ["delivery", "hostage"], "病院": ["hospital"], "カルテ": ["hospital"], "診察": ["hospital"], "役場": ["civic", "finale"], "住民": ["civic", "finale"]}
def places(text):
    return sorted({sid for w, ids in PLACE.items() if w in text for sid in ids})

BAD = ("WAVE", "ウェーブ", "ステージ", "アオイ", "#", "**", "？", "?")

def stage_of(prompt):
    m = re.search(r"ステージ：ステージ(\d+)", prompt)
    return D["stages"][int(m.group(1))]["id"] if m else None

def node_id(stage_id, name):
    st = next((s for s in D["stages"] if s["id"] == stage_id), None)
    if not st:
        return None
    return next((n["id"] for n in st["nodes"] if n["name"] == name), None)

def main():
    src, run, win = sys.argv[1], sys.argv[2], float(sys.argv[3])
    model = sys.argv[4] if len(sys.argv) > 4 else "Qwen/Qwen3.5-9B"
    P = json.load(open(src, encoding="utf-8"))
    hints, advice, dropped = [], [], {"hint": 0, "advice": 0}
    for p in P:
        pr, t = p["prompt"], clean_lines(p.get("trained") or "")
        if p["task"] == "hint":
            enemy = ENEMY.get(re.search(r"敵：(\S+?)（", pr).group(1))
            st = stage_of(pr)
            at = node_id(st, re.search(r"狙う場所：(.+)", pr).group(1).strip())
            text = clip(t, 2, 100)
            if not text or len(text) < 12 or any(b in text for b in BAD) or any(n in text for n in NAMES):
                dropped["hint"] += 1; continue
            hints.append({"enemy": enemy, "stage": st, "at": at, "places": places(text), "text": text})
        elif p["task"] == "advice":
            enemy = ENEMY.get((re.search(r"最後に漏らした敵：(\S+?)（", pr) or [None, ""])[1])
            reason = "work" if "業務ゲージが0" in pr else "info"
            text = clip(t, 4, 170)
            if not text or len(sentences(text)) < 2 or any(b in text for b in BAD):
                dropped["advice"] += 1; continue
            advice.append({"enemy": enemy, "stage": stage_of(pr), "reason": reason, "places": places(text), "text": text})
    out = {"source": {"tool": "Adaption AutoScientist", "run": run, "model": model, "winRate": win,
                      "note": "Adaption で学習したモデル（LoRA）が Colab で書いた文。学習済みモデルの出力だけを使用"},
           "hints": hints, "advice": advice}
    js = ("// このファイルは tools/build_ai_text.py が作る。手で書き換えない。\n"
          "// Adaption（AutoScientist）で学習したモデルが書いた「予兆」と「ゲームオーバー時のアドバイス」。\n"
          "window.LL_AI = " + json.dumps(out, ensure_ascii=False, indent=1) + ";\n")
    open(os.path.join(ROOT, "js", "ai_text.js"), "w", encoding="utf-8").write(js)
    print(f"hints {len(hints)} (dropped {dropped['hint']}), advice {len(advice)} (dropped {dropped['advice']})")

if __name__ == "__main__":
    main()
