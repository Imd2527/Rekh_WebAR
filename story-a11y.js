/* =====================================================
   REKH STORY ACCESSIBILITY: AUDIO AND CAPTIONS

   Audio (settings.js "audio")
   - Off: the narration is paused at once, cannot be
     started, and the player says so.
   - On: the player works normally.

   Captions (settings.js "captions")
   - On: the captions box splits the story text into
     sentences and highlights the sentence being narrated,
     following the audio's current time.
   - Off: the same story text stays visible as plain text
     ("Story text"), without following the narration.

   Timing: each story may define captions as
     captions: [{ start: 0, text: "…" }, { start: 4, text: "…" }]
   in stories.js. Otherwise the description's sentences
   are spread over the narration in proportion to their
   length.
===================================================== */

const RekhStoryA11y = (() => {

  let cues = [];
  let currentIndex = -1;
  let storyId = null;

  const audio = () => document.getElementById("storyAudio");
  const box = () => document.querySelector("#hotspotInfo .captions-box");
  const textEl = () => document.getElementById("hotspotDescription");

  function captionsOn() {
    return !window.RekhSettings || RekhSettings.get("captions");
  }

  function audioOn() {
    return !window.RekhSettings || RekhSettings.get("audio");
  }


  /* ---------- Captions ---------- */

  function splitSentences(text) {
    return (String(text || "").match(/[^.!?]+[.!?]+["')\]]*\s*|[^.!?]+$/g) || [])
      .map(s => s.trim())
      .filter(Boolean);
  }

  function setStory(id, data) {

    storyId = id;
    currentIndex = -1;

    const list = Array.isArray(data.captions) && data.captions.length
      ? data.captions.map(c => ({ start: +c.start || 0, text: c.text, explicit: true }))
      : splitSentences(data.description).map(text => ({ text, start: null }));

    cues = list;

    const el = textEl();
    if (!el) return;

    el.textContent = "";

    cues.forEach((cue, i) => {
      const span = document.createElement("span");
      span.className = "caption-line";
      span.dataset.index = String(i);
      span.textContent = cue.text + (i < cues.length - 1 ? " " : "");
      el.appendChild(span);
      cue.el = span;
    });

    timeCues();
    applyCaptionsState();
  }

  /* Proportional timing for cues without explicit starts */
  function timeCues() {

    const a = audio();
    if (!cues.length || cues.every(c => c.start !== null && c.explicit)) return;

    const duration = a && isFinite(a.duration) && a.duration > 0 ? a.duration : null;
    if (!duration) return;

    const total = cues.reduce((n, c) => n + c.text.length, 0) || 1;
    let t = 0;
    cues.forEach(c => {
      c.start = t;
      t += duration * (c.text.length / total);
    });
  }

  function update() {

    const a = audio();
    if (!a || !cues.length) return;

    if (cues.some(c => c.start === null)) timeCues();

    let index = -1;

    if (captionsOn() && (a.currentTime > 0 || !a.paused) && !a.ended) {
      for (let i = 0; i < cues.length; i++) {
        if (cues[i].start !== null && a.currentTime >= cues[i].start) index = i;
      }
    }

    if (index === currentIndex) return;
    currentIndex = index;

    const el = textEl();
    if (el) el.classList.toggle("is-following", index >= 0);

    cues.forEach((c, i) => {
      if (!c.el) return;
      c.el.classList.toggle("current", i === index);
    });

    const live = document.getElementById("captionLive");
    if (live) live.textContent = index >= 0 ? cues[index].text : "";
  }

  function applyCaptionsState() {

    const b = box();
    if (b) {
      b.classList.toggle("captions-disabled", !captionsOn());
      const heading = b.querySelector(".captions-heading span");
      if (heading) heading.textContent = captionsOn() ? "CAPTIONS" : "STORY TEXT";
    }

    currentIndex = -2;
    update();
  }


  /* ---------- Audio ---------- */

  function showAudioOffNotice() {
    const note = document.getElementById("audioOffNotice");
    if (note) {
      note.hidden = false;
      note.classList.remove("pulse");
      void note.offsetWidth;
      note.classList.add("pulse");
    }
  }

  function applyAudioState() {

    const a = audio();
    const on = audioOn();

    if (a && !on && !a.paused) a.pause();

    const play = document.getElementById("playPauseButton");
    if (play) {
      play.setAttribute("aria-disabled", on ? "false" : "true");
      play.setAttribute("aria-label", on ? "Play or pause story" : "Audio is off in Accessibility settings");
    }

    const note = document.getElementById("audioOffNotice");
    if (note) note.hidden = on;
  }


  function init() {

    const a = audio();

    if (a) {
      a.addEventListener("timeupdate", update);
      a.addEventListener("seeked", update);
      a.addEventListener("ended", update);
      a.addEventListener("pause", update);
      a.addEventListener("loadedmetadata", () => { timeCues(); update(); });

      /* Safety net: whatever starts playback, audio that is
         switched off never plays */
      a.addEventListener("play", () => {
        if (!audioOn()) a.pause();
      });
    }

    document.addEventListener("rekh:settings", e => {
      const name = e.detail && e.detail.name;
      if (name === "captions") applyCaptionsState();
      if (name === "audio") applyAudioState();
    });

    applyAudioState();
    applyCaptionsState();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }

  return { setStory, showAudioOffNotice, update, cues: () => cues.map(c => ({ start: c.start, text: c.text })), currentIndex: () => currentIndex, storyId: () => storyId };

})();

window.RekhStoryA11y = RekhStoryA11y;
