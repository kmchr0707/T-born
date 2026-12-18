# 学習した部分（LoRA）が本当にモデルに入ったかを確かめ、入っていなければ名前を合わせて入れ直す
import glob, json, re, torch
from safetensors.torch import load_file
cfg = json.load(open(glob.glob("ckpt/**/adapter_config.json", recursive=True)[0]))
print("学習の土台:", cfg.get("base_model_name_or_path"), "/ r =", cfg.get("r"), "/ 対象:", cfg.get("target_modules"))
sd = {}
for fn in glob.glob("ckpt/**/adapter_model*.safetensors", recursive=True): sd.update(load_file(fn))
if not sd:
    for fn in glob.glob("ckpt/**/adapter_model*.bin", recursive=True): sd.update(torch.load(fn, map_location="cpu"))
print("チェックポイントの重み:", len(sd), "個  例:", list(sd)[:2])

params = dict(model.named_parameters())
lora_B = [p for n, p in params.items() if "lora_B" in n]
nonzero = sum(int(p.detach().abs().sum().item() > 0) for p in lora_B)
print("モデルの中の lora_B:", len(lora_B), "個 / 値が入っているもの:", nonzero)

if lora_B and nonzero == 0:
    # 名前が合わずに読み込まれていない → 「layers.N.…lora_A/B」の部分で突き合わせて、直接コピーする
    def tail(name):
        m = re.search(r"layers\.\d+\..*?lora_[AB]", name)
        return m.group(0) if m else None
    by_tail = {}
    for n in params:
        t = tail(n)
        if t: by_tail[t] = n
    copied = 0
    with torch.no_grad():
        for k, v in sd.items():
            t = tail(k)
            if t in by_tail and params[by_tail[t]].shape == v.shape:
                params[by_tail[t]].copy_(v.to(params[by_tail[t]].dtype)); copied += 1
    print("名前を合わせて入れ直した重み:", copied, "/", len(sd))
    nonzero = sum(int(p.detach().abs().sum().item() > 0) for p in lora_B)
    print("入れ直した後、値が入っている lora_B:", nonzero, "/", len(lora_B))

# 最後に、学習前と学習後で答えが変わるか、1問だけ試す（同じ乱数で比べる）
P0 = json.load(open("colab_prompts.json"))[0]["prompt"]
def once(use):
    torch.manual_seed(0)
    msgs = [{"role": "user", "content": P0}]
    enc = tok.apply_chat_template(msgs, add_generation_prompt=True, return_tensors="pt", return_dict=True, enable_thinking=False).to(model.device)
    ctx = model.disable_adapter() if not use else torch.no_grad()
    with ctx, torch.no_grad():
        out = model.generate(**enc, max_new_tokens=80, do_sample=False, pad_token_id=tok.eos_token_id)
    return tok.decode(out[0][enc["input_ids"].shape[1]:], skip_special_tokens=True).strip()
a, b = once(True), once(False)
print("学習後:", a[:120]); print("学習前:", b[:120])
print("→ 違いがある" if a != b else "→ まったく同じ（学習した部分が効いていない）")
