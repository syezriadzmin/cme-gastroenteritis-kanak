import subprocess,time,json
from playwright.sync_api import sync_playwright
srv=subprocess.Popen(["python3","-m","http.server","8772","-d","/tmp/cmex"],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"])
    pg=b.new_page();pg.on("pageerror",lambda e:print("ERR",e));pg.goto("http://127.0.0.1:8772/index.html");time.sleep(2)
    data=pg.evaluate("""()=>({aud:__X.AUD,topics:__X.TOPICS.map(T=>({k:T.k,t:T.t,s:T.s.map((x,i)=>({id:T.k+(i+1),t:x.t,p:x.p,w:!!x.w,d:x.d,c:x.c,cw:x.cw,v:x.v,a:x.a,svg:__X.ART[x.a]()}))}))})""")
    b.close()
srv.kill()
json.dump(data,open("/root/vidwork/data.json","w"),ensure_ascii=False)
print(bool(data["aud"]),[ (T["k"],len(T["s"]),sum(x["d"] for x in T["s"])) for T in data["topics"]])
