#!/usr/bin/env python3
"""Asset generator for the Viruette site. Written fresh for this project.

  python3 tools/pixellab.py art/manifests/<file>.json [--only=id,id] [--force] [--workers=4]

A manifest is {"assets": [ {id, endpoint?, prompt, w, h, seed?, palette?, no_background?,
style?, refs?, extra?} ]}. Output lands in art/raw/<id>.png (+ .N.png for extra images) with
a sidecar art/raw/<id>.json holding the exact request, so every picture can be regenerated.

The token is read from PIXELLAB_API_TOKEN when set. Nothing here is used by the public site.
"""
import base64, json, os, sys, time, urllib.request, urllib.error
import concurrent.futures as cf

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
API = "https://api.pixellab.ai/v2"
TOKEN = os.environ.get("PIXELLAB_API_TOKEN", "")


def call(method, path, body=None, timeout=240):
    data = json.dumps(body).encode() if body is not None else None
    for attempt in range(6):
        req = urllib.request.Request(API + path, data=data, method=method)
        req.add_header("Content-Type", "application/json")
        if TOKEN:
            req.add_header("Authorization", "Bearer " + TOKEN)
        try:
            with urllib.request.urlopen(req, timeout=timeout) as r:
                return json.loads(r.read())
        except urllib.error.HTTPError as e:
            msg = e.read().decode(errors="replace")[:800]
            if e.code in (429, 500, 502, 503, 504, 529) and attempt < 5:
                time.sleep(6 * (attempt + 1)); continue
            raise RuntimeError(f"{method} {path} -> {e.code}: {msg}")
        except (urllib.error.URLError, TimeoutError, ConnectionError):
            if attempt < 5:
                time.sleep(5 * (attempt + 1)); continue
            raise


def b64(path):
    with open(path, "rb") as f:
        return base64.b64encode(f.read()).decode()


def png_size(path):
    with open(path, "rb") as f:
        h = f.read(24)
    return int.from_bytes(h[16:20], "big"), int.from_bytes(h[20:24], "big")


def palette_colors(name="master"):
    with open(os.path.join(ROOT, "art", "palette.json")) as f:
        p = json.load(f)
    return [c for ramp in p["ramps"].values() for c in ramp], p["name"]


def images_in(obj, out):
    if isinstance(obj, dict):
        if isinstance(obj.get("base64"), str) and len(obj["base64"]) > 100:
            out.append(obj["base64"]); return
        for v in obj.values(): images_in(v, out)
    elif isinstance(obj, list):
        for v in obj: images_in(v, out)


def img(path):
    w, h = png_size(path)
    return {"image": {"type": "base64", "base64": b64(path), "format": "png"}, "size": {"width": w, "height": h}}


def build(e):
    ep = e.get("endpoint", "generate-image-v2")
    body = dict(e.get("extra", {}))
    if "prompt" in e:
        body["action" if ep.startswith("animate-with-text") else "description"] = e["prompt"]
    if "w" in e and ep in ("generate-image-v2", "edit-images-v2", "generate-ui-v2"):
        body["image_size"] = {"width": e["w"], "height": e["h"]}
    for k in ("seed", "no_background"):
        if k in e: body[k] = e[k]
    if e.get("palette"):
        if isinstance(e["palette"], str):  # a world's own palette, art/worlds/palettes.json
            with open(os.path.join(ROOT, "art", "worlds", "palettes.json")) as f: cols = json.load(f)[e["palette"]]
            body["target_palette"] = {"colors": cols, "name": e["palette"]}
            body.setdefault("style_options", {"color_palette": False, "outline": False, "detail": True, "shading": True})
        else:
            cols, name = palette_colors()
            body["target_palette"] = {"colors": cols, "name": name}
    if e.get("style"):
        body["style_image"] = img(os.path.join(ROOT, e["style"]))
        body.setdefault("style_options", {"color_palette": not e.get("palette"), "outline": True, "detail": True, "shading": True})
    if e.get("refs"):
        body["reference_images"] = []
        for r in e["refs"]:
            d = img(os.path.join(ROOT, r["path"])); d["usage_description"] = r.get("use")
            body["reference_images"].append(d)
    if e.get("first_frame"):
        body["first_frame"] = {"type": "base64", "base64": b64(os.path.join(ROOT, e["first_frame"])), "format": "png"}
    if e.get("inpaint"):
        body["inpainting_image"] = img(os.path.join(ROOT, e["inpaint"]["image"]))
        body["mask_image"] = img(os.path.join(ROOT, e["inpaint"]["mask"]))
    if e.get("edit"):
        body["edit_images"] = [{"image": img(os.path.join(ROOT, p))["image"], "width": png_size(os.path.join(ROOT, p))[0], "height": png_size(os.path.join(ROOT, p))[1]} for p in e["edit"]]
    return ep, body


def run(e, force=False):
    out = os.path.join(ROOT, "art", "raw", e["id"] + ".png")
    if os.path.exists(out) and not force:
        return e["id"], "exists"
    os.makedirs(os.path.dirname(out), exist_ok=True)
    ep, body = build(e)
    t0 = time.time()
    res = call("POST", "/" + ep, body)
    job = res.get("background_job_id")
    if job:
        while True:
            time.sleep(6)
            st = call("GET", f"/background-jobs/{job}")
            if st.get("status") == "completed":
                res = st.get("last_response") or {}; break
            if st.get("status") == "failed":
                raise RuntimeError(f"failed: {json.dumps(st.get('last_response'))[:600]}")
            if time.time() - t0 > 1500:
                raise RuntimeError("timed out")
    imgs = []; images_in(res, imgs)
    if not imgs:
        raise RuntimeError(f"no images in response: {json.dumps(res)[:600]}")
    for i, b in enumerate(imgs):
        if b.startswith("data:"): b = b.split(",", 1)[1]
        with open(out if i == 0 else out[:-4] + f".{i}.png", "wb") as f:
            f.write(base64.b64decode(b))
    if isinstance(res, dict) and res.get("ttf_base64"):
        with open(out[:-4] + ".ttf", "wb") as f:
            f.write(base64.b64decode(res["ttf_base64"]))
    meta = dict(e); meta["endpoint"] = ep; meta["images"] = len(imgs); meta["seconds"] = round(time.time() - t0)
    with open(out[:-4] + ".json", "w") as f:
        json.dump(meta, f, indent=1)
    return e["id"], f"ok ({len(imgs)} img, {meta['seconds']}s)"


def main():
    files = [a for a in sys.argv[1:] if not a.startswith("--")]
    opt = lambda k, d=None: next((a.split("=", 1)[1] for a in sys.argv if a.startswith(f"--{k}=")), d)
    only = opt("only"); only = only.split(",") if only else None
    entries = []
    for m in files:
        with open(m) as f: entries += json.load(f)["assets"]
    if only:
        entries = [e for e in entries if any(e["id"] == o or e["id"].startswith(o) for o in only)]
    with cf.ThreadPoolExecutor(int(opt("workers", 4))) as ex:
        futs = {ex.submit(run, e, "--force" in sys.argv): e for e in entries}
        for fu in cf.as_completed(futs):
            try: print(*fu.result(), flush=True)
            except Exception as err: print(futs[fu]["id"], "ERROR", str(err)[:700], flush=True)


if __name__ == "__main__":
    main()
