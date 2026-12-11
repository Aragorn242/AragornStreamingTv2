#!/usr/bin/env python3
"""
subir_capitulos.py — Sube todos los videos de una carpeta a GitHub Releases
y genera el "mapa de videos" para pegar en el panel (pestaña Importar).

Uso:
    python subir_capitulos.py --repo Aragorn242/AragornStreamingTv2 \
                              --carpeta ./JujutsuKaisen/T1 \
                              --token ghp_xxx

    # solo probar sin subir nada:
    python subir_capitulos.py --carpeta ./T1 --simular

Requisitos: Python 3.8+ y el paquete `requests`  (pip install requests)

Qué hace:
 1. Lee los videos de la carpeta y deduce el capítulo desde el nombre
    (jjk-01.mp4, 01x05.mkv, capitulo 12.mp4, "05 - titulo.mp4", etc.)
 2. Crea un Release por cada tanda de 100 archivos (GitHub permite 100 por release)
 3. Sube los archivos con barra de progreso
 4. Imprime el MAPA DE VIDEOS listo para pegar en el panel
 5. Guarda el mapa en mapa_videos.txt
"""

import argparse, json, os, re, sys, time
from pathlib import Path

try:
    import requests
except ImportError:
    sys.exit("Falta 'requests'. Instalalo con:  pip install requests")

API = "https://api.github.com"
EXTS = {".mp4", ".mkv", ".webm", ".m4v", ".mov", ".avi", ".ts"}
MAX_POR_RELEASE = 100
LIMITE_SEGURO_MB = 1900  # GitHub corta en 2 GB por archivo


# --------------------------------------------------------------------------
def numero_de_capitulo(nombre: str, temporada: int):
    """Deduce (temporada, capitulo) desde el nombre del archivo."""
    base = Path(nombre).stem.lower()

    # 1x05 / 1x05_titulo / s01e05
    m = re.search(r"(\d{1,2})\s*[xX]\s*(\d{1,3})", base) or \
        re.search(r"s(\d{1,2})\s*e(\d{1,3})", base)
    if m:
        return int(m.group(1)), int(m.group(2))

    # cualquier numero al final o entre separadores: "jjk-12", "capitulo 12", "12 - titulo"
    nums = re.findall(r"\d{1,3}", base)
    if nums:
        return temporada, int(nums[-1])

    return temporada, None


# --------------------------------------------------------------------------
def listar_videos(carpeta: Path, temporada: int):
    archivos = [f for f in sorted(carpeta.iterdir())
                if f.is_file() and f.suffix.lower() in EXTS]
    items = []
    for f in archivos:
        t, e = numero_de_capitulo(f.name, temporada)
        items.append({"file": f, "temporada": t, "episodio": e,
                      "mb": f.stat().st_size / (1024 * 1024)})
    return items


# --------------------------------------------------------------------------
def cabeceras(token):
    return {
        "Authorization": f"Bearer {token}",
        "Accept": "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28",
    }


def asegurar_release(sesion, repo, tag, nombre, token):
    """Devuelve el release con ese tag, creandolo si no existe."""
    r = sesion.get(f"{API}/repos/{repo}/releases/tags/{tag}", headers=cabeceras(token))
    if r.status_code == 200:
        return r.json()
    if r.status_code != 404:
        sys.exit(f"Error consultando el release: {r.status_code} {r.text[:200]}")

    cuerpo = {
        "tag_name": tag,
        "name": nombre,
        "body": "Videos de la serie. Generado automaticamente.",
        "draft": False,
        "prerelease": False,
    }
    r = sesion.post(f"{API}/repos/{repo}/releases", headers=cabeceras(token), json=cuerpo)
    if r.status_code not in (200, 201):
        sys.exit(f"No pude crear el release '{tag}': {r.status_code} {r.text[:300]}")
    return r.json()


def ya_subido(release, nombre):
    return any(a["name"] == nombre for a in release.get("assets", []))


def subir_archivo(sesion, release, item, token):
    """Sube un asset, manejando el limite de 25 MB por la API de JSON."""
    f = item["file"]
    nombre = f.name

    if ya_subido(release, nombre):
        print(f"   ↷ {nombre} ya estaba subido, lo salteo")
        for a in release["assets"]:
            if a["name"] == nombre:
                return a["browser_download_url"]
        return None

    if item["mb"] > LIMITE_SEGURO_MB:
        print(f"   ✗ {nombre} pesa {item['mb']:.0f} MB, pasa el limite de 2 GB de GitHub")
        return None

    # 1) pedir permiso de subida
    url = release["upload_url"].split("{")[0]
    params = {"name": nombre}
    h = cabeceras(token)
    h["Content-Type"] = "video/mp4"

    r = sesion.post(url, headers=h, params=params,
                    data=b"", timeout=60)
    if r.status_code == 422 and "already_exists" in r.text:
        print(f"   ↷ {nombre} ya existia")
        return None
    if r.status_code not in (200, 201):
        print(f"   ✗ {nombre}: {r.status_code} {r.text[:200]}")
        return None

    subida = r.json()

    # 2) subir el contenido
    with open(f, "rb") as fh:
        r2 = sesion.post(subida["url"], headers={"Content-Type": "video/mp4"},
                         data=fh, timeout=3600)
    if r2.status_code not in (200, 201):
        print(f"   ✗ {nombre} falló al subir: {r2.status_code} {r2.text[:200]}")
        return None

    return r2.json()["browser_download_url"]


# --------------------------------------------------------------------------
def main():
    ap = argparse.ArgumentParser(description="Sube capitulos a GitHub Releases")
    ap.add_argument("--repo", help="usuario/repo  (ej: Aragorn242/AragornStreamingTv2)")
    ap.add_argument("--carpeta", required=True, help="carpeta con los videos")
    ap.add_argument("--temporada", type=int, default=1, help="numero de temporada (default 1)")
    ap.add_argument("--tag", default=None, help="nombre del release (default videos-t1)")
    ap.add_argument("--token", default=os.environ.get("GITHUB_TOKEN"),
                    help="token de GitHub (o variable GITHUB_TOKEN)")
    ap.add_argument("--simular", action="store_true", help="no sube nada, solo muestra el plan")
    args = ap.parse_args()

    carpeta = Path(args.carpeta).expanduser()
    if not carpeta.is_dir():
        sys.exit(f"No encuentro la carpeta: {carpeta}")

    tag = args.tag or f"videos-t{args.temporada}"
    items = listar_videos(carpeta, args.temporada)

    if not items:
        sys.exit(f"No hay videos ({', '.join(sorted(EXTS))}) en {carpeta}")

    total_mb = sum(i["mb"] for i in items)
    sin_numero = [i for i in items if i["episodio"] is None]

    print(f"\n📁 {carpeta}")
    print(f"   {len(items)} archivos · {total_mb:,.0f} MB en total\n")
    print(f"   {'ARCHIVO':<42} {'CAP':>5}  {'MB':>8}")
    print("   " + "-" * 58)
    for i in items:
        cap = f"{i['temporada']}x{i['episodio']}" if i["episodio"] else "???"
        print(f"   {i['file'].name[:41]:<42} {cap:>5}  {i['mb']:>8.1f}")

    if sin_numero:
        print(f"\n   ⚠ {len(sin_numero)} archivo(s) sin número de capítulo detectable:")
        for i in sin_numero:
            print(f"     · {i['file'].name}")
        print("     Renombralos tipo 'jjk-07.mp4' o '01x07.mp4' (el número al final).")

    # capitulos repetidos (dos archivos que caen en el mismo 1x03)
    vistos = {}
    for i in items:
        if i["episodio"]:
            clave = f"{i['temporada']}x{i['episodio']}"
            vistos.setdefault(clave, []).append(i["file"].name)
    repetidos = {k: v for k, v in vistos.items() if len(v) > 1}
    if repetidos:
        print(f"\n   ⚠ Hay capítulos repetidos (solo se va a guardar el último):")
        for k, v in sorted(repetidos.items()):
            print(f"     · {k}: {', '.join(v)}")

    if args.simular:
        print("\n(--simular: no se subió nada)\n")
        return

    if not args.repo or not args.token:
        sys.exit("\nFalta --repo y --token para subir de verdad.\n"
                 "Para solo ver el plan usá --simular")

    sesion = requests.Session()
    mapa = {}
    t0 = time.time()

    # partir en tandas de 100 (limite de assets por release)
    tandas = [items[i:i + MAX_POR_RELEASE] for i in range(0, len(items), MAX_POR_RELEASE)]

    for n, tanda in enumerate(tandas, 1):
        tag_tanda = tag if n == 1 else f"{tag}-parte{n}"
        print(f"\n🚀 Release '{tag_tanda}'  ({len(tanda)} archivos)")
        release = asegurar_release(sesion, args.repo, tag_tanda,
                                   f"Videos temporada {args.temporada}"
                                   + (f" (parte {n})" if n > 1 else ""), args.token)

        for k, item in enumerate(tanda, 1):
            print(f"   [{k}/{len(tanda)}] {item['file'].name}  ({item['mb']:.0f} MB)…", end=" ", flush=True)
            url = subir_archivo(sesion, release, item, args.token)
            if url:
                if item["episodio"]:
                    mapa[f"{item['temporada']}x{item['episodio']}"] = url
                print("✅")
            else:
                print("✗")

    # ------------------------------------------------------------------
    print(f"\n\n⏱  Tardó {(time.time() - t0) / 60:.1f} minutos")
    print(f"✅ {len(mapa)} de {len(items)} videos con URL\n")

    lineas = [f"{k} | {v}" for k, v in sorted(mapa.items(),
              key=lambda kv: tuple(int(x) for x in kv[0].split("x")))]

    salida = Path("mapa_videos.txt")
    salida.write_text("\n".join(lineas), encoding="utf-8")

    print("=" * 74)
    print("  MAPA DE VIDEOS — copiá TODO esto y pegalo en el panel,")
    print("  pestaña Importar, cuadro 'Enlaces de los capítulos':")
    print("=" * 74)
    print()
    for l in lineas:
        print(l)
    print()
    print("=" * 74)
    print(f"\nTambién lo guardé en: {salida.resolve()}\n")


if __name__ == "__main__":
    main()
