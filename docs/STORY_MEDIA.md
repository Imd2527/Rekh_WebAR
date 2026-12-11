# Rekh — Story media guide

This guide covers the media for the three story layers of **Shri Vishnu** (Raja Dinkar Kelkar Museum).
All story text and media paths live in `stories.js`. To replace a file, put the new file in the folder shown below and update its path in `stories.js`. No layout or code change is needed.

| Hotspot | Title | Audio | Visual |
|---|---|---|---|
| 1 | The Crown & Face | `assets/images/Audio1.mp3` (existing, 20 s) | `assets/images/Artifact_GIF.gif` (existing) |
| 2 | The Hand & Its Symbolism | `assets/audio/Audio2_Hand.mp3` (12.8 s) | `assets/videos/Story2_Hand.mp4` + `Story2_Hand_poster.jpg` |
| 3 | The Ornamental Arch | `assets/audio/Audio3_Arch.mp3` (12.5 s) | `assets/videos/Story3_Arch.mp4` + `Story3_Arch_poster.jpg` |

## Current videos are interim

`Story2_Hand.mp4` and `Story3_Arch.mp4` are slow pan-and-zoom passes over the actual artifact photograph (`assets/images/Vishnu_Artifact.png`). They use a warm, muted grade, a vignette, film grain and fades. No new imagery was generated, and nothing was added to the sculpture.

The source photo is only 584 × 743 px, so the close-ups are soft. Final videos made from higher-resolution photographs or footage of the real artifact will look much better.

## Technical spec for final videos

- Format: MP4, H.264 (Main profile), `yuv420p`, `+faststart`. **No audio track.** The narration plays from the separate audio file.
- Size: 16:9. 480 × 270 is enough; use 720 × 405 at most. The story card shows the video at about 340 × 180 px and crops it to cover the frame.
- Length: 6–10 s. The video loops silently, so fade in and out from dark for a seamless loop.
- File size: under 1 MB each.
- Poster: a JPG of a representative frame at the same size. It shows if the phone blocks autoplay, for example in low-power mode.

To make this format from a source file:

```bash
ffmpeg -i source.mov -vf "scale=480:-2,fps=24" -c:v libx264 -profile:v main -crf 27 -pix_fmt yuv420p -movflags +faststart -an Story2_Hand.mp4
```

## Shared visual language (from Artifact_GIF.gif)

- Warm, earthy browns and muted stone greys. No saturated or artificial colours.
- Close, slow camera on the real carved surface. Gentle push-ins and lateral drifts only.
- Slight grain, soft vignette and low-key museum lighting.
- Optional: a thin warm-gold line tracing an edge, as in the Crown & Face GIF. Trace only features that are really carved there.
- A museum-documentation feel. No glossy 3D, no particles, no added deities, symbols or objects.

## Storyboard — 2. The Hand & Its Symbolism (about 8 s)

| Time | Shot | Notes |
|---|---|---|
| 0.0–1.5 s | Fade up on the upper body, framed from the shoulders to the waist. | Establish both raised rear hands. |
| 1.5–3.5 s | Slow push-in to the raised hand on the viewer's left (the deity's right). | Hold on the stone texture of the fingers and the held attribute. |
| 3.5–5.5 s | Slow lateral drift across the chest to the raised hand on the viewer's right (the deity's left). | Keep the motion steady and unhurried. |
| 5.5–7.0 s | Gentle drift down that arm to the lower hand. | |
| 7.0–8.0 s | Fade to dark for the loop. | |

Optional overlay: a thin gold outline that fades in around each held attribute, **only where the carving really shows it**. The attributes on this sculpture are eroded, so do not draw a clean conch or discus that is not visible in the stone.

**Generation prompt** (for an image-to-video tool, using the real photograph as the input frame):

> Slow documentary camera move over this exact stone sculpture photograph. Start on the upper body, push in gently to the raised hand on the left, then drift across to the raised hand on the right and down to the lower hand. Preserve the sculpture exactly as photographed: same carving, same erosion, same proportions. Do not add or change any object, face or symbol. Warm earthy brown grade, muted stone tones, soft vignette, subtle film grain, low museum lighting, no lens flares. 8 seconds, 16:9, smooth and slow.

## Storyboard — 3. The Ornamental Arch (about 8 s)

| Time | Shot | Notes |
|---|---|---|
| 0.0–1.5 s | Fade up on the top of the arch, framed wide. | Show the scrolling wave carvings above the deity. |
| 1.5–3.5 s | Slow push-in on the central motif at the apex. | Let the grain and relief depth read clearly. |
| 3.5–5.5 s | Drift along the curve of the arch towards the viewer's left. | Follow the layered bands. |
| 5.5–7.0 s | Continue down the left pillar to the stacked horizontal mouldings. | |
| 7.0–8.0 s | Fade to dark for the loop. | |

Optional overlay: a thin gold line tracing the curve of the arch, drawn on as the camera moves.

**Generation prompt:**

> Slow documentary camera move over this exact stone sculpture photograph. Start wide on the carved arch above the deity, push in on the scroll pattern at its apex, then follow the curve of the arch down the left pillar and its stacked mouldings. Preserve the carving exactly as photographed. Do not invent patterns or add objects. Warm earthy brown grade, muted stone tones, raking soft light to show relief depth, subtle film grain, vignette. 8 seconds, 16:9, smooth and slow.

## Audio

- MP3, mono, 64–128 kbps, normalised to about −16 LUFS.
- To replace a narration, overwrite the file at the same path, or change `audio` in `stories.js`.
- The captions box shows the `description` text from `stories.js`. Keep it in step with the narration script.
