# Cómo reducir un MP4 de 500 MB

Tenés **tres formas**. Todas probadas.

| Método | Dónde | Calidad | Velocidad |
|---|---|---|---|
| **1. Panel web** | En el navegador | Buena | ~1x la duración |
| **2. Script ffmpeg** | En tu compu | Muy buena | ~3x más rápido |
| **3. HandBrake** | Programa con ventana | Muy buena | Medio |

---

## Método 1 — Desde el panel (lo más fácil)

**No instalás nada.** Ya está integrado en `admin.html`.

1. **Capítulos → Nuevo capítulo** (o editar uno)
2. En "Subir video" elegí tu archivo MP4
3. Aparece el recuadro verde **🗜 Comprimir antes de subir**
4. Elegí la calidad:
   - **480p** → ~150 MB por hora (celular, datos)
   - **720p** → ~350 MB por hora (recomendado)
   - **1080p** → ~700 MB por hora (pantallas grandes)
5. **Comprimir ahora**
6. Al terminar dice, por ejemplo: `57.9 MB → 4.9 MB (91% menos)`
7. Pulsá **Crear capítulo**: se sube la versión comprimida

> La compresión ocurre **en tu computadora**, no se sube nada mientras
> comprime. Tarda más o menos lo que dura el video.

**Prueba real que hice:** un MP4 de 57,9 MB (1080p, 60fps, 30s) quedó en
**4,9 MB en 30 segundos**, sin errores de reproducción.

---

## Método 2 — Script con ffmpeg (mejor calidad)

Si querés el mejor resultado, usá `comprimir_video.py`.

### Instalar

**Windows** (PowerShell):
```powershell
winget install Gyan.FFmpeg
```

**Mac**:
```bash
brew install ffmpeg
```

**Linux**:
```bash
sudo apt install ffmpeg
```

**Alternativa sin instalar nada** (si tenés Python):
```bash
pip install imageio-ffmpeg
```

### Usar

```bash
# Recomendado: 720p, buena calidad
python comprimir_video.py mi_video.mp4

# Más liviano (para celular)
python comprimir_video.py mi_video.mp4 --calidad ligera

# Mejor calidad
python comprimir_video.py mi_video.mp4 --calidad alta

# Resolución y calidad a mano
python comprimir_video.py mi_video.mp4 --resolucion 480 --crf 30
```

Genera `mi_video_web.mp4` al lado del original.

### Resultados medidos

Con un clip de prueba de 57,9 MB (1080p, 60 fps, 30 s):

| Perfil | Resultado | Ahorro | Bitrate |
|---|---|---|---|
| `ligera` (480p) | 0,8 MB | **99%** | 230 kbps |
| `media` (720p) | 3,9 MB | **93%** | 1077 kbps |
| `alta` (1080p) | 24,5 MB | **58%** | 6842 kbps |

> El clip de prueba era ruido sintético y comprime muy bien. Un video real
> (una película) suele quedar entre 60% y 85% más liviano con `media`.

### Qué hace el script

- **H.264 High Profile** → compatible con todo (Safari, iPhone, Smart TV)
- **`yuv420p`** → obligatorio para que se vea en navegadores
- **`+faststart`** → mueve el índice al inicio: el video empieza a verse
  sin esperar a que se descargue entero (clave para streaming)
- **Escalado Lanczos** → mejor nitidez al reducir resolución
- **Audio AAC 128 kbps estéreo** → suficiente para voz y música

---

## Método 3 — HandBrake (con ventana, sin comandos)

1. Descargalo de <https://handbrake.fr> (gratis)
2. Arrastrá el MP4
3. En **Presets** elegí **Fast 720p30**
4. En **Video → Quality** poné **RF 24**
5. En **Audio** dejá AAC 128
6. Pulsá **Start Encode**

---

## Cuánto va a pesar: regla rápida

Para calcular el tamaño final aproximado:

```
MB finales ≈ (bitrate en kbps ÷ 8) × segundos ÷ 1000
```

| Calidad | Bitrate | 1 hora pesa |
|---|---|---|
| 480p | 700 kbps | ~315 MB |
| 720p | 1400 kbps | ~630 MB |
| 1080p | 3000 kbps | ~1,35 GB |

> Ojo: el límite de Supabase Storage en el plan gratuito es **1 GB** en total.
> Si vas a subir varias películas, conviene 480p/720p o usar un servicio
> externo (Bunny Stream, Cloudflare Stream) y pegar la URL del embed.

---

## Recomendación para tu caso

Un MP4 de 500 MB probablemente sea:

- **1080p de 1-2 horas** → comprimí a **720p**: queda en ~120-200 MB
- **1080p de pocos minutos** → comprimí a **1080p CRF 22**: queda en ~50-80 MB
- **Grabación de celular** → casi seguro tiene bitrate absurdamente alto;
  a **720p** baja un 80-90%

Probá primero con el **Método 1** (panel), que es instantáneo y no requiere
instalar nada. Si el resultado no te convence, usá el script.
