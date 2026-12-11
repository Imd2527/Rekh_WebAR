# Accessibility settings

The settings are stored and applied by `settings.js`, and kept in `localStorage` under `rekh:settings`. Narration and captions are handled by `story-a11y.js`. Every change applies immediately and is kept between visits. The panel's design and labels are unchanged.

| Setting | Effect |
|---|---|
| **Text size** (three A buttons) | Every font size in `style.css` is multiplied by `--text-scale`: 0.88 (small), 1 (default) or 1.2 (large). This covers onboarding, AR instructions, story cards, the library, the viewer, buttons and panels. Long words wrap rather than overflow. |
| **Audio** | When off, story narration pauses at once, play does nothing, and a note says "Audio is off. Turn it on in Accessibility…". Anything else that tries to start playback is stopped too. The story videos have no sound track. |
| **Captions** | When on, the captions box follows the narration. The sentence being spoken is highlighted and the others are dimmed. Screen readers announce it through a live region. When off, the same text stays visible as "Story text", without following the narration. |
| **High contrast** | Darker backgrounds and fully opaque text. Every control gets a white outline, and selected or active items a gold outline. Information points and story cards get stronger edges. AR hotspots and the Warli guide are unaffected and stay visible. |
| **Haptic feedback** | Short vibrations: tapping a hotspot (30 ms), opening a story (15 ms), finishing the exploration (30-60-30 ms), and a few control taps (20 ms). It works only where the browser offers `navigator.vibrate`. Elsewhere the toggle is disabled and reads "Not supported by this browser". iOS Safari has no vibration API. |
| **Language** | Opens a menu. English is the only language with content. Hindi and Marathi are listed as "Not yet translated" and cannot be chosen. |

## Caption timing

- **Story 2 (Hand):** cue times come from `captions` in `stories.js`, measured from the narration's pause at 3.9–4.3 s.
- **Stories 1 and 3:** the description's sentences are spread over the narration in proportion to their length.

The captions show the `description` text. It has **not** been checked word for word against the recorded narration, because no transcript was available. Story 1's audio (20 s, with four pauses) looks longer than its two-sentence description. Supply exact transcripts to make the captions verbatim, as `captions: [{ start, text }]` for each story.

## Translations needed

Supply the translated text for each story (title, subtitle, description) and the interface labels, plus narration audio if wanted. Then set `available: true` for that language in `settings.js`.
