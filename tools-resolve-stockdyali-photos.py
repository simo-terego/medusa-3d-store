import json,re,urllib.request
path="/home/hatch/workspace/medusa-3d-store/stockdyali-products.json"
d=json.load(open(path))
def files(fid):
    html=urllib.request.urlopen(urllib.request.Request(f"https://drive.google.com/embeddedfolderview?id={fid}#grid",headers={"User-Agent":"Mozilla/5.0"}),timeout=30).read().decode("utf-8","ignore")
    out=[]
    for b in html.split('class="flip-entry"')[1:]:
        i=re.search(r'id="entry-([A-Za-z0-9_-]+)"',b); t=re.search(r'type/([^"]+)"',b); n=re.search(r'flip-entry-title">([^<]+)<',b)
        if i and n: out.append((i.group(1),t.group(1) if t else "folder",n.group(1)))
    # recurse one level into subfolders (e.g. Crea 1/2/3)
    for fid2,typ,title in list(out):
        if typ=="folder":
            try: out.extend(files(fid2))
            except Exception as e: print("subfolder",title,"failed",str(e)[:40])
    return out
for p in d["products"]:
    if not p.get("drive_folder_id"):
        print(p["sku"],p["name_ar"],"no Drive folder -> draft"); continue
    if len(p.get("photos",[]))>=3:
        print(p["sku"],p["name_ar"],"already",len(p["photos"]),"photos, skip"); continue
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
    for u in photos[:14]:
        try:
            r=urllib.request.urlopen(urllib.request.Request(u,headers={"User-Agent":"Mozilla/5.0"}),timeout=20)
            body=r.read(2048)
            if r.status==200 and "image" in r.headers.get_content_type() and len(body)>500: keep.append(u)
            else: print(p["sku"],"drop non-image",r.status,r.headers.get_content_type())
        except Exception as e: print(p["sku"],"drop",str(e)[:40])
        if len(keep)>=8: break
    p["photos"]=keep
    vids=[f for f in fs if f[1].startswith("video/")]
    if not p.get("drive_video_id") and vids:
        p["drive_video_id"]=vids[0][0]; p["video_public"]=True
    print(p["sku"],p["name_ar"],"folder files",len(fs),"photos verified",len(keep),"videos",len(vids),"video_id",p.get("drive_video_id"))
json.dump(d,open(path,"w"),ensure_ascii=False,indent=2)
ts="// Stock Dyali catalogue (2026-12-19). 31/31 collected; delivery included in price, commission pure; seed publishes only >=3 verified real photos.\nexport const STOCKDYALI_PRODUCTS = "+json.dumps(d["products"],ensure_ascii=False,indent=2)+"\n"
open("/home/hatch/workspace/medusa-3d-store/apps/backend/src/scripts/stockdyali-data.ts","w").write(ts)
pub=sum(1 for p in d["products"] if len(p.get("photos",[]))>=3)
print(f"TOTAL publishable {pub}/{len(d['products'])}")
