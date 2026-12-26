"""Ghép các lớp ảnh do dung.js xuất ra thành mỗi câu một tệp webp, kèm tranh.js ghi vị trí từng lớp.
   python3 ghep.py <thư mục tạm> [phần] [tổng]   ghép tranh     |     python3 ghep.py <thư mục tạm> js   viết tranh.js"""
import glob, json, os, re, sys, unicodedata
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, "..", "tranh"); os.makedirs(OUT, exist_ok=True)
tmp, args = sys.argv[1], sys.argv[2:]
slug = lambda s: re.sub(r"[\u0300-\u036f]", "", unicodedata.normalize("NFD", s)).replace("Đ", "D").lower().replace(" ", "-")
EDGE, Z, GAP = 30, 2, 4                      # lề, tỉ lệ ảnh, khe giữa các lớp

def pivot(cls, x, y, w, h):                  # tâm chuyển động, theo toạ độ khung 400 × 250
    cx = x + w / 2
    if cls == "lever": return 232, 178
    if cls in ("hop", "flame"): return cx, y + h
    if cls in ("sway", "shake"): return cx, y + h if y + h > 205 else y if y < 8 else y + h / 2
    return cx, y + h / 2

if args == ["js"]:
    data = {}
    for f in glob.glob(f"{tmp}/vi-tri-*.json"): data.update(json.load(open(f)))
    with open(os.path.join(HERE, "..", "tranh.js"), "w", encoding="utf-8") as o:
        o.write('"use strict";\n/* Tệp này do ve/ghep.py viết ra. Mỗi câu: [rộng, cao của ảnh, các lớp [x, y, rộng, cao, vị trí trong ảnh, kiểu động, trễ, tâm]] */\nconst TRANH = {\n')
        o.writelines(f' {json.dumps(k)}: {json.dumps(data[k], separators=(",", ":"))},\n' for k in sorted(data)); o.write("};\n")
    print(len(data), "câu"); sys.exit()

part, total = (int(args[0]), int(args[1])) if len(args) == 2 else (0, 1)
places = {}
for n, key, layers in json.load(open(f"{tmp}/lop-{part}.json")):
    cut = []
    for j, (cls, delay) in enumerate(layers):
        im = Image.open(f"{tmp}/{n}-{j}.png").convert("RGBA")
        box = im.getchannel("A").point(lambda a: 255 if a > 6 else 0).getbbox()
        if not cls and box:                  # lớp tĩnh: phần ngoài khung không bao giờ thấy
            e = EDGE * Z; box = (max(box[0], e), max(box[1], e), min(box[2], e + 400 * Z), min(box[3], e + 250 * Z))
        if not box or box[0] >= box[2] or box[1] >= box[3]: continue
        box = (box[0] // 2 * 2, box[1] // 2 * 2, -(-box[2] // 2) * 2, -(-box[3] // 2) * 2)
        cut.append((im.crop(box), box, cls, delay))
    W, pos, x, y, row = 920, {}, 0, 0, 0     # xếp kệ: lớp cao trước
    for i in sorted(range(len(cut)), key=lambda i: -cut[i][0].height):
        w, h = cut[i][0].size
        if x + w > W: x, y, row = 0, y + row + GAP, 0
        pos[i] = (x, y); x += w + GAP; row = max(row, h)
    W, H = max(pos[i][0] + c[0].width for i, c in enumerate(cut)), y + row
    sheet, out = Image.new("RGBA", (W, H)), []
    for i, (im, b, cls, delay) in enumerate(cut):
        sheet.paste(im, pos[i])
        x, y, w, h = b[0] / Z - EDGE, b[1] / Z - EDGE, im.width / Z, im.height / Z
        px, py = pivot(cls, x, y, w, h)
        out.append([round(v) for v in (x, y, w, h)] + list(pos[i]) + ([cls, round(delay, 1), round(px), round(py)] if cls else []))
    sheet.save(f"{OUT}/{slug(key)}.webp", quality=76, method=5, alpha_quality=80)
    places[slug(key)] = [W, H, out]
json.dump(places, open(f"{tmp}/vi-tri-{part}.json", "w"))
