# Importar series desde plantillas HTML

El panel tiene una pestaña nueva: **Importar**. Sirve para cargar una serie
completa con todos sus capítulos de una sola vez, pegando el HTML de la entrada.

Probado con tu plantilla de **Jujutsu Kaisen** (59 capítulos): detecta todo
correctamente en menos de un segundo.

---

## Cómo se usa

1. Abrí `admin.html` → pestaña **Importar**
2. Pegá el HTML completo de la entrada en el cuadro grande
   (desde `[stt/Serie]` hasta el último `</ul>`)
3. Pulsá **🔍 Analizar**
4. Revisá lo que detectó
5. Pulsá **⬇ Crear serie con N capítulos**

---

## Qué detecta automáticamente

| Dato | De dónde lo saca |
|---|---|
| **Título** | `.bs-title`, o `TITULO DE LA ENTRADA:` |
| **Año** | `.Eti li` (el número de 4 dígitos), o el título |
| **Tipo** | `[stt/Serie]` → Serie · `[stt/Película]` → Película |
| **Sinopsis** | `.sinopsis` |
| **Portada** | `.poster img` |
| **Imagen de fondo** | `IMAGEN DE FONDO:` o `.player-bg` |
| **Trailer** | primer enlace de YouTube |
| **Puntaje** | `[sc/8.6]` o `.porcentajes` (94.3% → 9.4) |
| **Géneros** | `.genero`, o `ETIQUETAS DE LA ENTRADA` |
| **Temporadas** | `ul#season-N` |
| **Capítulos** | `a.episode` — número, título y duración |
| **Duración** | `.episode__info__duration` → «24m» = 1440 s |
| **Servidores** | `option-1-url`, `option-2-url`, etc. |

### Ejemplo real detectado

```
✓ Detectado correctamente

Jujutsu Kaisen · 2020
Tipo: Series · Puntaje TMDB: 9.4
Temporadas: 1 · Capítulos: 59 · Con video: 0
Géneros: Animación · Sci-Fi & Fantasy · Action & Adventure

La vida de Itadori cambia para siempre cuando, para salvar a
un compañero de clase, se come el dedo de Ryomen Sukuna…

[⬇ Crear serie con 59 capítulos]
```

---

## El mapa de videos

Las plantillas vienen con `option-1-url=""` **vacío** (requieren un plugin de
reproductor que no vas a usar). Para no tener que cargar las URLs una por una,
usá el **mapa de videos**: pegás una lista y las asigna solas.

### Formato

```
1 | https://github.com/tu-user/tu-repo/releases/download/videos/jjk-01.mp4
2 | https://github.com/tu-user/tu-repo/releases/download/videos/jjk-02.mp4
3 | https://www.youtube.com/watch?v=xxxxx
```

También acepta el formato con temporada:

```
1x5 | https://…/cap-1x05.mp4
2x1 | https://…/cap-2x01.mp4
```

### Probado

Con este mapa:

```
1  | https://github.com/.../jjk-01.mp4
2  | https://github.com/.../jjk-02.mp4
19 | https://www.youtube.com/watch?v=Mj4_xG5NXeo
59 | https://archive.org/download/jjk/jjk-59.mp4
```

Resultado: los 4 capítulos quedaron con su video y los 55 restantes sin video,
para completarlos después. **No importa el orden ni que estén todos.**

---

## Qué pasa con los capítulos sin video

Se crean igual, con su número, título y duración. En la página pública aparecen
en la lista marcados como «sin video», y no se pueden reproducir hasta que les
pongas uno.

Podés completarlos después en **Capítulos → Editar**.

---

## Avisos que muestra el panel

**Si el contenido ya existe:**
> ⚠ Ya existe un contenido llamado "Jujutsu Kaisen". Si continuás se va a crear otro
> con el mismo nombre y va a fallar.

**Si faltan videos:**
> 59 capítulo(s) vienen sin URL de video (los option-1-url están vacíos en el HTML).
> Se van a crear igual, pero no se van a poder reproducir hasta que les pongas un video.

**Si el título no se detecta:**
> No encontré el título (.bs-title). ¿Pegaste el HTML completo?

---

## Plantillas compatibles

Funciona con el formato **«TMDB Movies» / plantillasplus.com** para Blogspot,
y con cualquier HTML que tenga:

- `.bs-title` (título)
- `.poster img` (portada)
- `.sinopsis` (descripción)
- `ul#season-N` o `ul.caps-grid` (temporadas)
- `a.episode` con `.episode__info__title` y `.episode__info__duration`

Si tu plantilla usa otras clases, avisame y agrego el mapeo.

---

## Lo que NO hace

- **No descarga** los videos ni las imágenes: solo guarda las URLs.
- **No reproduce** los enlaces del campo `option-1-url` de tu plantilla, porque
  están vacíos (eran para un plugin de Blogspot que no tenés).
- No crea el contenido si el título ya existe (para evitar duplicados).

---

## Flujo completo recomendado

1. **Subí los videos** a GitHub Releases (ver `SUBIR_VIDEOS_GRATIS.md`)
2. **Copiá las URLs** de cada archivo
3. **Pegá el HTML** de la plantilla en la pestaña Importar
4. **Pegá el mapa de videos** con las URLs
5. **Analizar → Crear**
6. Andá a la página principal y refrescá con `Ctrl+F5`

En 2 minutos tenés una serie de 59 capítulos cargada.
