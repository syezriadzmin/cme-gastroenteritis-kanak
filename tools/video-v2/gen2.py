import json,re,sys,os,shutil,html
K=sys.argv[1];OUT=os.path.expanduser(f"~/v2/topik{K}")
import subprocess
exec(open(os.path.expanduser("~/v2/slides.py")).read())
IT={i["id"]:i for i in json.load(open(os.path.expanduser("~/v2/items.json")))}
OLD=json.load(open(os.path.expanduser("~/vidwork/data.json")))
STEPSVG=[x for t in OLD["topics"] for x in t["s"] if x["a"]=="steps"][0]["svg"]
TT={"A":"Amalan membasuh tangan","B":"Susu ibu dan susu ibu perahan","C":"Susu formula yang selamat","D":"Makanan bayi yang selamat","E":"Gastroenteritis akut dan disenteri"}
IDS={"A":["P1","P2"]+[f"A{i}" for i in range(1,7)],"B":[f"B{i}" for i in range(1,8)],"C":[f"C{i}" for i in range(1,9)],"D":[f"D{i}" for i in range(1,8)],"E":[f"E{i}" for i in range(1,10)]+["T"]}[K]
AUD={};
for i in IDS:AUD[i]=float(subprocess.check_output(["ffprobe","-v","error","-show_entries","format=duration","-of","csv=p=0",os.path.expanduser(f"~/v2/audio/{i}.mp3")]))
def chunk(t):
    if len(t)<=170:return [t]
    ps=re.split(r"(?<=,)\s+",t);out=[];c=""
    for p in ps:
        if c and len(c+" "+p)>150:out.append(c);c=p
        else:c=(c+" "+p) if c else p
    if c:out.append(c)
    return out
def mk(i):
    t,p,img=S[i];v=IT[i]["text"];c=[y for x in re.split(r"(?<=[.;?])\s+",v) for y in chunk(x)];L=len(v);a=0;cw=[]
    for y in c:a+=len(y)+1;cw.append(a/L)
    return {"id":i,"t":t,"p":p,"w":i in("E3","E4","E5"),"d":int(-(-(AUD[i]+1.5)//1)),"c":c,"cw":cw,"a":"steps" if i=="A5" else "x","svg":STEPSVG if i=="A5" else "","img":img}
T={"k":K,"t":TT[K],"s":[mk(i) for i in IDS]}
TN="ABCDE".index(K)+1
os.makedirs(f"{OUT}/compositions",exist_ok=True);os.makedirs(f"{OUT}/assets",exist_ok=True)
for f in os.listdir(f"{OUT}/compositions"):os.remove(f"{OUT}/compositions/{f}")
esc=html.escape
LEAD=0.35
hosts=[];auds=[];t0=0.0
for i,x in enumerate(T["s"]):
    sid=x["id"].lower();d=x["d"];a=float(AUD[x["id"]])
    shutil.copy(os.path.expanduser(f"~/v2/audio/{x['id']}.mp3"),f"{OUT}/assets/{x['id']}.mp3")
    shutil.copy(os.path.expanduser(f"~/vidwork/ill/{x['img']}.jpg"),f"{OUT}/assets/{x['img']}.jpg")
    steps=x["a"]=="steps"
    svg=x["svg"]
    svg=re.sub(r'style="animation-delay:([\d.]+)s"',r'data-dl="\1"',svg)
    n=len(x["p"]);tc=sum(len(q) for q in x["p"]);fs=36 if tc<150 else 32 if tc<210 else 29;gap=20 if tc<150 else 14
    lis="".join(f'<li id="{sid}-p{j}" class="{"warn" if x["w"] else ""}" data-at="{0.9+j*(d-4)/max(1,n):.2f}">{esc(p)}</li>' for j,p in enumerate(x["p"]))
    caps=[];prev=0
    for j,(c,w) in enumerate(zip(x["c"],x["cw"])):
        s=LEAD+a*prev+(0.1 if j==0 else 0);e=(LEAD+a*w) if j<len(x["c"])-1 else d-0.25
        caps.append(f'<div id="{sid}-c{j}" class="cap clip" data-start="{s:.2f}" data-duration="{e-s:.2f}" data-track-index="3"><span>{esc(c)}</span></div>');prev=w
    scene=f'''<template>
<style>
#root{{position:absolute;inset:0;overflow:hidden;font-family:Nunito,sans-serif;color:#fff;background:radial-gradient(120% 120% at 80% 30%,#14908c 0%,#0b5d5e 55%,#073f40 100%)}}
#root .glow{{position:absolute;border-radius:50%;background:rgba(255,255,255,.05)}}
#root .top{{position:absolute;left:140px;right:140px;top:64px;display:flex;justify-content:space-between;font-size:28px;font-weight:700;color:rgba(255,255,255,.85)}}
#root .top b{{color:#fff;font-weight:900}}#root .top span:last-child{{background:rgba(5,42,42,.6);padding:4px 14px;border-radius:99px}}
#root .txt{{position:absolute;left:140px;top:190px;width:820px;text-shadow:0 2px 10px rgba(0,0,0,.35)}}
#root .kick{{font-size:30px;font-weight:800;color:#ffc93c;letter-spacing:.02em}}
#root h1{{font-size:66px;line-height:1.05;font-weight:900;margin:14px 0 34px;text-wrap:balance}}
#root ul{{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:{gap}px}}
#root li{{font-size:{fs}px;line-height:1.3;font-weight:600;padding-left:46px;position:relative}}
#root li::before{{content:"";position:absolute;left:4px;top:.42em;width:20px;height:20px;border-radius:50%;background:#ffc93c}}
#root li.warn::before{{background:#e8553f}}
#root .bg{{position:absolute;inset:0;overflow:hidden}}#root .bg img{{position:absolute;left:0;top:0;width:1920px;height:1080px;object-fit:cover}}
#root .shade{{position:absolute;inset:0;background:linear-gradient(90deg,rgba(5,42,42,.9) 0%,rgba(5,42,42,.78) 34%,rgba(5,42,42,.25) 52%,rgba(5,42,42,0) 62%),linear-gradient(180deg,rgba(5,42,42,.55) 0%,rgba(5,42,42,0) 14%,rgba(5,42,42,0) 78%,rgba(5,42,42,.45) 100%)}}
#root .art{{position:absolute;left:120px;top:420px;width:760px;height:570px}}
#root .art svg{{width:100%;height:100%;overflow:visible}}
#root .tile rect{{transition:none}}
#root .cap{{position:absolute;left:0;right:0;bottom:96px;text-align:center;padding:0 200px}}
#root .cap span{{display:inline-block;background:rgba(0,30,30,.55);padding:14px 28px;border-radius:16px;font-size:38px;line-height:1.35;font-weight:700}}
</style>
<div id="root" data-composition-id="{sid}" data-width="1920" data-height="1080">
<div class="bg" id="{sid}-bg" data-layout-ignore><img id="{sid}-img" src="assets/{x["img"]}.jpg" alt="{esc(x["t"])}"/></div><div class="shade" data-layout-ignore></div>
<div class="top" id="{sid}-top"><span>CME · Gastroenteritis Akut Kanak-Kanak</span><span><b>{x["id"] if x["id"]!="T" else "Penutup"}</b> · {i+1}/{len(T["s"])}</span></div>
<div class="txt" id="{sid}-txt"><div class="kick" id="{sid}-kick">{("Pengenalan" if x["id"][0]=="P" else "Penutup" if x["id"]=="T" else "Topik "+K+" · "+esc(T["t"]))}</div><h1 id="{sid}-h">{esc(x["t"])}</h1><ul>{lis}</ul></div>
{f'<div class="art" id="{sid}-art" data-layout-allow-overflow><svg viewBox="0 0 400 300" role="img" aria-label="{esc(x["t"])}">{svg}</svg></div>' if steps else ""}
{"".join(caps)}
</div>
<script>
(function(){{
const R=document.querySelector('[data-composition-id="{sid}"]'),D={d},q=s=>Array.from(R.querySelectorAll(s));
const tl=gsap.timeline({{paused:true}});
tl.fromTo(R.querySelector("#{sid}-kick"),{{opacity:0,y:20}},{{opacity:1,y:0,duration:.5,ease:"power2.out"}},.15);
tl.fromTo(R.querySelector("#{sid}-h"),{{opacity:0,y:30}},{{opacity:1,y:0,duration:.6,ease:"power3.out"}},.25);
const A=R.querySelector("#{sid}-art");if(A)tl.fromTo(A,{{opacity:0,scale:.92}},{{opacity:1,scale:1,duration:.8,ease:"power2.out"}},.3);
tl.fromTo(R.querySelector("#{sid}-bg"),{{opacity:0}},{{opacity:1,duration:.6,ease:"power1.out"}},0);
tl.fromTo(R.querySelector("#{sid}-img"),{{scale:1.03,xPercent:0,yPercent:0}},{{scale:1.13,xPercent:{-2 if i%2 else 2},yPercent:{-1 if i%3 else 1},duration:D,ease:"none",transformOrigin:"{["62% 45%","55% 55%","65% 60%","58% 40%"][i%4]}"}},0);
q("li[data-at]").forEach(el=>tl.fromTo(el,{{opacity:0,y:14}},{{opacity:1,y:0,duration:.5,ease:"power2.out"}},+el.dataset.at));
const tiles=q(".tile");tiles.forEach((el,j)=>{{const at=0.6+j*(D-2)/tiles.length;tl.fromTo(el,{{opacity:.25}},{{opacity:1,duration:.35}},at);const r=el.querySelector("rect"),t=el.querySelector("text");if(r)tl.to(r,{{fill:"#ffc93c",duration:.35}},at);if(t)tl.to(t,{{fill:"#3a2a00",duration:.35}},at)}});
q("svg [data-at]").forEach(el=>{{if(!el.classList.contains("tile"))tl.fromTo(el,{{opacity:0}},{{opacity:1,duration:.4}},+el.dataset.at)}});
const rep=(p)=>Math.max(1,Math.ceil(D/p));
q(".b").forEach(el=>{{const dl=+(el.dataset.dl||0);tl.set(el,{{opacity:0,y:0}},0);tl.fromTo(el,{{opacity:0,y:0}},{{keyframes:[{{opacity:.9,y:-18,duration:.48,ease:"none"}},{{opacity:0,y:-120,duration:2.72,ease:"none"}}],repeat:rep(3.2)}},dl)}});
q(".bob").forEach(el=>tl.fromTo(el,{{y:0}},{{y:-8,duration:1.5,ease:"sine.inOut",yoyo:true,repeat:rep(1.5)}},0));
q(".jig").forEach(el=>{{const dl=+(el.dataset.dl||0);tl.fromTo(el,{{x:0,y:0}},{{keyframes:[{{x:4,y:-3,duration:.35}},{{x:0,y:0,duration:.35}},{{x:-4,y:3,duration:.35}},{{x:0,y:0,duration:.35}}],ease:"sine.inOut",repeat:rep(1.4)}},dl)}});
q(".hand").forEach(el=>tl.fromTo(el,{{rotation:0}},{{rotation:360,svgOrigin:"200 150",duration:6,ease:"none",repeat:rep(6)}},0));
q(".pulse").forEach(el=>tl.fromTo(el,{{scale:1}},{{scale:1.08,transformOrigin:"50% 50%",duration:.8,ease:"sine.inOut",yoyo:true,repeat:rep(.8)}},0));
q(".cap").forEach(el=>{{const s=+el.dataset.start,e=s+ +el.dataset.duration,sp=el.querySelector("span");tl.fromTo(sp,{{opacity:0,y:8}},{{opacity:1,y:0,duration:.2}},s);tl.to(sp,{{opacity:0,duration:.12}},e-.12)}});
tl.fromTo(R.querySelector("#{sid}-txt"),{{opacity:1}},{{opacity:0,duration:.3}},D-.3);
if(A)tl.fromTo(A,{{x:0}},{{x:0,opacity:0,duration:.3}},D-.3);
window.__timelines["{sid}"]=tl;
}})();
</script>
</template>'''
    open(f"{OUT}/compositions/{sid}.html","w").write(scene)
    hosts.append(f'<div id="{sid}" data-composition-id="{sid}" data-composition-src="compositions/{sid}.html" data-start="{t0:.2f}" data-duration="{d}" data-track-index="0" data-track-kind="graphics" data-width="1920" data-height="1080"></div>')
    auds.append(f'<audio id="v-{sid}" class="clip" src="assets/{x["id"]}.mp3" data-start="{t0+LEAD:.2f}" data-duration="{a:.2f}" data-track-index="1" data-volume="1"></audio>')
    t0+=d
idx=f'''<!doctype html>
<html lang="ms">
<head><meta charset="UTF-8"/><meta name="viewport" content="width=1920, height=1080"/>
<script src="https://cdn.jsdelivr.net/npm/gsap@3.15.0/dist/gsap.min.js"></script>
<style>*{{margin:0;padding:0;box-sizing:border-box}}html,body{{width:1920px;height:1080px;overflow:hidden;background:#0b5d5e}}#root{{width:100%;height:100%;position:relative}}</style>
</head><body>
<div id="root" data-composition-id="main" data-start="0" data-duration="{t0:.2f}" data-width="1920" data-height="1080">
{chr(10).join(hosts)}
{chr(10).join(auds)}
</div>
<script>const tl=gsap.timeline({{paused:true}});window.__timelines["main"]=tl;</script>
</body></html>'''
open(f"{OUT}/index.html","w").write(idx)
print(K,round(t0,2),"s",len(hosts),"scenes")
