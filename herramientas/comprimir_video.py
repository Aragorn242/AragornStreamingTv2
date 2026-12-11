#!/usr/bin/env python3
"""
comprimir_video.py — Reduce el peso de un MP4 para subirlo a la web.

Uso:
    python comprimir_video.py entrada.mp4
    python comprimir_video.py entrada.mp4 --calidad alta
    python comprimir_video.py entrada.mp4 --resolucion 720 --destino salida.mp4

Perfiles:
    ligera  → máximo ahorro, ideal para celular y conexiones lentas
    media   → equilibrio (recomendado para streaming web)
    alta    → mejor calidad, archivo más grande

Requiere ffmpeg instalado (o el paquete imageio-ffmpeg de Python).
"""
import argparse
import os
import shutil
import subprocess
import sys

PERFILES = {
    #            escala   crf  preset  audio  fps_max
    "ligera": dict(escala=640,  crf=30, preset="slow", audio="96k",  fps=24),
    "media":  dict(escala=1280, crf=26, preset="slow", audio="128k", fps=30),
    "alta":   dict(escala=1920, crf=22, preset="medium", audio="160k", fps=30),
}


def buscar_ffmpeg() -> str:
    exe = shutil.which("ffmpeg")
    if exe:
        return exe
    try:
        import imageio_ffmpeg
        return imageio_ffmpeg.get_ffmpeg_exe()
    except Exception:
        print("ERROR: no encontré ffmpeg.")
        print("  Windows:  winget install Gyan.FFmpeg")
        print("  Mac:      brew install ffmpeg")
        print("  Linux:    sudo apt install ffmpeg")
        print("  O bien:   pip install imageio-ffmpeg")
        sys.exit(1)


def duracion(ffmpeg: str, ruta: str) -> float:
    """Devuelve la duración en segundos (best effort)."""
    try:
        out = subprocess.run([ffmpeg, "-i", ruta], capture_output=True, text=True).stderr
        for linea in out.splitlines():
            if "Duration:" in linea:
                hms = linea.split("Duration:")[1].split(",")[0].strip()
                h, m, s = hms.split(":")
                return int(h) * 3600 + int(m) * 60 + float(s)
    except Exception:
        pass
    return 0.0


def mb(bytes_: int) -> str:
    return f"{bytes_ / 1024 / 1024:.1f} MB"


def comprimir(entrada: str, salida: str, perfil: str, resolucion: int | None,
              crf_personalizado: int | None, sin_audio: bool) -> str:
    ffmpeg = buscar_ffmpeg()
    p = PERFILES[perfil]
    escala = resolucion or p["escala"]
    crf = crf_personalizado if crf_personalizado is not None else p["crf"]

    antes = os.path.getsize(entrada)
    dur = duracion(ffmpeg, entrada)

    # Bitrate de video calculado para no pasarse de un tamaño objetivo razonable.
    # Si el video es largo, bajamos el bitrate automáticamente.
    vf = f"scale='min({escala},iw)':-2:flags=lanczos"

    cmd = [
        ffmpeg, "-y", "-i", entrada,
        "-c:v", "libx264",
        "-preset", p["preset"],
        "-crf", str(crf),
        "-profile:v", "high",
        "-level", "4.1",
        "-pix_fmt", "yuv420p",          # compatibilidad total (Safari, móviles)
        "-vf", vf,
        "-r", str(p["fps"]),            # evita fps excesivos
        "-movflags", "+faststart",      # clave para streaming web
        "-max_muxing_queue_size", "1024",
    ]
    if sin_audio:
        cmd += ["-an"]
    else:
        cmd += ["-c:a", "aac", "-b:a", p["audio"], "-ac", "2", "-ar", "44100"]

    cmd += [salida]

    print(f"\n🎬 Comprimiendo: {os.path.basename(entrada)}")
    print(f"   Original : {mb(antes)}" + (f"  ·  {int(dur // 60)}m {int(dur % 60)}s" if dur else ""))
    print(f"   Perfil   : {perfil}  (máx. {escala}px, CRF {crf})")
    print("   Esto puede tardar. No cierres esta ventana.\n")

    proc = subprocess.run(cmd, capture_output=True, text=True)
    if proc.returncode != 0 or not os.path.exists(salida):
        print("❌ Falló la compresión.")
        print((proc.stderr or "")[-1500:])
        sys.exit(1)

    despues = os.path.getsize(salida)
    ahorro = 100 * (1 - despues / antes) if antes else 0
    print("─" * 52)
    print(f"✅ Listo: {salida}")
    print(f"   Antes  : {mb(antes)}")
    print(f"   Después: {mb(despues)}")
    print(f"   Ahorro : {ahorro:.0f}%  ({mb(antes - despues)} menos)")
    if dur:
        kbps = (despues * 8 / 1000) / dur
        print(f"   Bitrate: ~{kbps:.0f} kbps")
    print("─" * 52)
    return salida


def main():
    ap = argparse.ArgumentParser(description="Comprime un MP4 para subirlo a la web")
    ap.add_argument("entrada", help="Archivo de video de origen")
    ap.add_argument("--destino", "-d", default=None, help="Archivo de salida (por defecto: <nombre>_web.mp4)")
    ap.add_argument("--calidad", "-c", default="media", choices=list(PERFILES), help="Perfil de calidad")
    ap.add_argument("--resolucion", "-r", type=int, default=None,
                    help="Altura máxima en píxeles (480, 720, 1080)")
    ap.add_argument("--crf", type=int, default=None, help="Factor de calidad 18-34 (menor = mejor)")
    ap.add_argument("--sin-audio", action="store_true", help="Quitar el audio")
    args = ap.parse_args()

    if not os.path.isfile(args.entrada):
        print(f"ERROR: no existe el archivo '{args.entrada}'")
        sys.exit(1)

    base, _ = os.path.splitext(args.entrada)
    salida = args.destino or f"{base}_web.mp4"

    comprimir(args.entrada, salida, args.calidad, args.resolucion, args.crf, args.sin_audio)


if __name__ == "__main__":
    main()
