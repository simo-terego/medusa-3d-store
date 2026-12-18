import json,re,urllib.request
path="/home/hatch/workspace/medusa-3d-store/stockdyali-products.json"
d=json.load(open(path))
def files(fid):
    html=urllib.request.urlopen(urllib.request.Request(f"https://drive.google.com/embeddedfolderview?id={fid}#grid",headers={"User-Agent":"Mozilla/5.0"}),timeout=30).read().decode("utf-8","ignore")
    out=[]
    for b in html.split('class="flip-entry"')[1:]:
        i=re.search(r'id="entry-([A-Za-z0-9_-]+)"',b); t=re.search(r'type/([^"]+)"',b); n=re.search(r'flip-entry-title">([^<]+)<',b)
        if i and t and n: out.append((i.group(1),t.group(1),n.group(1)))
    return out
for p in d["products"][:8]:
    fs=files(p["drive_folder_id"])
    imgs=[f for f in fs if f[1].startswith("image/")]
    # prefer jpg/png over heic for same base
    imgs.sort(key=lambda f: 1 if f[2].lower().endswith(".heic") else 0)
    seen=set(); photos=[]
    for fid,typ,title in imgs:
        base=re.sub(r'(\.(heic|jpg|jpeg|png))+$','',title,flags=re.I).lower()
        if base in seen: continue
        seen.add(base); photos.append(f"https://drive.google.com/thumbnail?id={fid}&sz=w1000")
    # validate first 10, keep 200s
    keep=[]
    for u in photos[:12]:
        try:
            r=urllib.request.urlopen(urllib.request.Request(u,headers={"User-Agent":"Mozilla/5.0"}),timeout=20)
            if r.status==200: keep.append(u)
        except Exception as e: print(p["sku"],"drop",str(e)[:40])
        if len(keep)>=8: break
    p["photos"]=keep
    vids=[f for f in fs if f[1].startswith("video/")]
    print(p["sku"],p["name_ar"],"photos",len(keep),"video_match",any(v[0]==p["drive_video_id"] for v in vids))
json.dump(d,open(path,"w"),ensure_ascii=False,indent=2)
ts="// Stock Dyali catalogue (2026-12-18). 8/31 real data collected; seed publishes only >=3 real photos.\nexport const STOCKDYALI_PRODUCTS = "+json.dumps(d["products"],ensure_ascii=False,indent=2)+"\n"
open("/home/hatch/workspace/medusa-3d-store/apps/backend/src/scripts/stockdyali-data.ts","w").write(ts)
