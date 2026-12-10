"""Bina bank soalan: seimbangkan kedudukan jawapan, kemudian suntik ke index.html (tanpa jawapan) dan Code.gs (kunci jawapan).
Jalankan: python3 tools/build_bank.py (dari akar repo)."""
import json, re
FIX = {"A1", "B1", "C1", "C2", "D1", "D3"}  # pilihan bernombor/berurutan dikekalkan
bank = json.load(open("tools/bank.json"))
tgt = 0
out = []
for q in bank:
    o, c = q["o"][:], q["c"]
    if q["id"] not in FIX:
        want = [0, 2, 3, 1][tgt % 4]; tgt += 1
        ans = o.pop(c)
        o.insert(want, ans)
        c = want
    out.append(dict(id=q["id"], t=q["t"], q=q["q"], o=o, c=c))
pub = [{k: v for k, v in q.items() if k != "c"} for q in out]
key = {q["id"]: q["c"] for q in out}
h = open("index.html").read()
h = re.sub(r"const BANK=.*?;\n", lambda m: "const BANK=" + json.dumps(pub, ensure_ascii=False) + ";\n", h, count=1, flags=re.S)
open("index.html", "w").write(h)
g = open("Code.gs").read()
g = re.sub(r"var ANSWER_KEY = [^\n]*\n", lambda m: "var ANSWER_KEY = " + json.dumps(key) + "; // dijana oleh tools/build_bank.py\n", g, count=1)
open("Code.gs", "w").write(g)
print("answers:", [q["c"] for q in out])
