#!/usr/bin/env python3
"""Exporta la composición de precios (datos concretos por producto) a Excel.

Fuentes: D1 (API de Cloudflare) con el token en %USERPROFILE%\\.cf\\api-token.txt.
Hojas: Por producto | Por categoria | Por proveedor | Consultar precio | Excluidos.
"""
import json
import os
import urllib.request
from openpyxl import Workbook
from openpyxl.styles import Font, Alignment
from openpyxl.utils import get_column_letter

TOKEN = open(os.path.expanduser(r"~\.cf\api-token.txt")).read().strip()
ACCOUNT = "793d012a405417ee4382f1ef1869753e"
DB = "c0a53831-2932-4dc5-94d9-b37be72e8219"
URL = f"https://api.cloudflare.com/client/v4/accounts/{ACCOUNT}/d1/database/{DB}/query"


def q(sql):
    body = json.dumps({"sql": sql}).encode()
    req = urllib.request.Request(URL, data=body, headers={
        "Authorization": f"Bearer {TOKEN}",
        "Content-Type": "application/json",
    })
    with urllib.request.urlopen(req, timeout=60) as r:
        data = json.loads(r.read())
    return data["result"][0]["results"]


rows = q(
    "SELECT id, slug, title, category_name, provider, provider_store, status, "
    "cost_price, dollar_rate, iva_pct, internal_tax_pct, markup_pct, price, "
    "available_qty, ml_item_id "
    "FROM products WHERE status <> 'archived' ORDER BY category_name, title"
)

VALID, EXCLUIDOS, CONSULTAR = [], [], []
for p in rows:
    price, cost, dr = p["price"], p["cost_price"], p["dollar_rate"]
    if not price or price <= 0 or (p["available_qty"] or 0) <= 0:
        CONSULTAR.append(p)
        continue
    if not cost or cost <= 0 or not dr or dr <= 0:
        EXCLUIDOS.append((p, "sin costo o dollar"))
        continue
    if cost * dr >= price * 3:
        EXCLUIDOS.append((p, "costo x dollar >= 3x precio (dato roto)"))
        continue
    i, t, m = p["iva_pct"] or 0, p["internal_tax_pct"] or 0, p["markup_pct"] or 0
    c_ars = cost * dr
    iva_ars = c_ars * i / 100
    int_ars = c_ars * (1 + i / 100) * t / 100
    mkr_ars = c_ars * (1 + i / 100) * (1 + t / 100) * m / 100
    margen = (price - c_ars - iva_ars - int_ars) / price * 100
    VALID.append({
        **p, "c_ars": c_ars, "iva_ars": iva_ars, "int_ars": int_ars,
        "mkr_ars": mkr_ars, "margen": margen,
    })

wb = Workbook()
bold = Font(bold=True)

def sheet(ws, headers, widths):
    for c, h in enumerate(headers, 1):
        cell = ws.cell(row=1, column=c, value=h)
        cell.font = bold
        cell.alignment = Alignment(horizontal="center")
        ws.column_dimensions[get_column_letter(c)].width = widths[c - 1]
    ws.freeze_panes = "A2"

# ── Hoja 1: por producto ──
ws = wb.active
ws.title = "Por producto"
H = ["id", "slug", "titulo", "categoria", "proveedor", "store", "estado",
     "costo_usd", "dollar", "iva_%", "int_%", "markup_%", "precio_final",
     "costo_ars", "iva_ars", "int_ars", "markup_ars", "margen_%", "ml_item_id"]
W = [22, 40, 50, 20, 12, 10, 10, 10, 8, 7, 6, 8, 12, 12, 10, 8, 10, 9, 16]
sheet(ws, H, W)
for r, p in enumerate(VALID, 2):
    ws.cell(row=r, column=1, value=p["id"])
    ws.cell(row=r, column=2, value=p["slug"])
    ws.cell(row=r, column=3, value=p["title"])
    ws.cell(row=r, column=4, value=p["category_name"])
    ws.cell(row=r, column=5, value=p["provider"])
    ws.cell(row=r, column=6, value=p["provider_store"])
    ws.cell(row=r, column=7, value=p["status"])
    ws.cell(row=r, column=8, value=round(p["cost_price"], 2))
    ws.cell(row=r, column=9, value=p["dollar_rate"])
    ws.cell(row=r, column=10, value=p["iva_pct"])
    ws.cell(row=r, column=11, value=p["internal_tax_pct"])
    ws.cell(row=r, column=12, value=p["markup_pct"])
    ws.cell(row=r, column=13, value=round(p["price"], 0))
    ws.cell(row=r, column=14, value=round(p["c_ars"], 0))
    ws.cell(row=r, column=15, value=round(p["iva_ars"], 0))
    ws.cell(row=r, column=16, value=round(p["int_ars"], 0))
    ws.cell(row=r, column=17, value=round(p["mkr_ars"], 0))
    ws.cell(row=r, column=18, value=round(p["margen"], 1))
    ws.cell(row=r, column=19, value=p["ml_item_id"] or "")

# ── Hoja 2: por categoría ──
ws2 = wb.create_sheet("Por categoria")
cats = {}
for p in VALID:
    cats.setdefault(p["category_name"] or "sin categoria", []).append(p)
H2 = ["categoria", "productos", "precio_prom", "costo_ars_prom", "iva_ars_prom",
      "int_ars_prom", "markup_ars_prom", "margen_prom_%", "dollar", "iva_%", "markup_cfg_%"]
sheet(ws2, H2, [24, 10, 13, 15, 12, 12, 14, 14, 8, 7, 12])
for r, (cat, ps) in enumerate(sorted(cats.items(), key=lambda kv: -len(kv[1])), 2):
    n = len(ps)
    avg = lambda k: sum(x[k] for x in ps) / n
    ws2.cell(row=r, column=1, value=cat)
    ws2.cell(row=r, column=2, value=n)
    ws2.cell(row=r, column=3, value=round(avg("price"), 0))
    ws2.cell(row=r, column=4, value=round(avg("c_ars"), 0))
    ws2.cell(row=r, column=5, value=round(avg("iva_ars"), 0))
    ws2.cell(row=r, column=6, value=round(avg("int_ars"), 0))
    ws2.cell(row=r, column=7, value=round(avg("mkr_ars"), 0))
    ws2.cell(row=r, column=8, value=round(avg("margen"), 1))
    ws2.cell(row=r, column=9, value=round(avg("dollar_rate"), 0))
    ws2.cell(row=r, column=10, value=round(avg("iva_pct"), 1))
    ws2.cell(row=r, column=11, value=round(avg("markup_pct"), 1))

# ── Hoja 3: por proveedor ──
ws3 = wb.create_sheet("Por proveedor")
provs = {}
for p in VALID:
    provs.setdefault((p["provider"], p["provider_store"]), []).append(p)
H3 = ["proveedor", "store", "productos", "margen_prom_%", "markup_cfg_prom_%"]
sheet(ws3, H3, [16, 12, 10, 15, 17])
for r, ((prov, store), ps) in enumerate(sorted(provs.items(), key=lambda kv: -len(kv[1])), 2):
    n = len(ps)
    ws3.cell(row=r, column=1, value=prov)
    ws3.cell(row=r, column=2, value=store)
    ws3.cell(row=r, column=3, value=n)
    ws3.cell(row=r, column=4, value=round(sum(x["margen"] for x in ps) / n, 1))
    ws3.cell(row=r, column=5, value=round(sum(x["markup_pct"] or 0 for x in ps) / n, 1))

# ── Hoja 4: consultar precio ──
ws4 = wb.create_sheet("Consultar precio")
H4 = ["id", "titulo", "categoria", "estado", "available_qty", "motivo"]
sheet(ws4, H4, [22, 55, 20, 10, 12, 26])
for r, p in enumerate(CONSULTAR, 2):
    motivo = "sin precio" if not p["price"] or p["price"] <= 0 else "sin stock"
    ws4.cell(row=r, column=1, value=p["id"])
    ws4.cell(row=r, column=2, value=p["title"])
    ws4.cell(row=r, column=3, value=p["category_name"])
    ws4.cell(row=r, column=4, value=p["status"])
    ws4.cell(row=r, column=5, value=p["available_qty"])
    ws4.cell(row=r, column=6, value=motivo)

# ── Hoja 5: excluidos ──
ws5 = wb.create_sheet("Excluidos")
H5 = ["id", "titulo", "categoria", "precio", "costo_usd", "motivo"]
sheet(ws5, H5, [22, 55, 20, 12, 12, 36])
for r, (p, motivo) in enumerate(EXCLUIDOS, 2):
    ws5.cell(row=r, column=1, value=p["id"])
    ws5.cell(row=r, column=2, value=p["title"])
    ws5.cell(row=r, column=3, value=p["category_name"])
    ws5.cell(row=r, column=4, value=p["price"])
    ws5.cell(row=r, column=5, value=p["cost_price"])
    ws5.cell(row=r, column=6, value=motivo)

out = os.path.join(os.path.dirname(os.path.abspath(__file__)), "Compuestos_Precio_Lanus_Computacion.xlsx")
wb.save(out)
print(f"OK {out}")
print(f"validos={len(VALID)} consultar={len(CONSULTAR)} excluidos={len(EXCLUIDOS)} categorias={len(cats)}")