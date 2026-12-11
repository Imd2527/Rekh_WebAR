/* =====================================================
   REKH ACCESSIBILITY SETTINGS

   One place that stores the visitor's accessibility
   choices, applies them to the page immediately and keeps
   them between visits (localStorage "rekh:settings").

   textSize      "small" | "default" | "large"
                 Scales every font size in style.css through
                 the --text-scale CSS variable.
   audio         true/false. Off: story narration is paused
                 and cannot be started.
   captions      true/false. On: the captions box follows
                 the narration sentence by sentence.
   highContrast  true/false. Adds the "high-contrast" class
                 to <html>.
   haptics       true/false. Vibration on key interactions,
                 only where the browser supports it.
   language      "en". Only English content exists; other
                 languages are listed as not yet available.

   Other scripts listen for the "rekh:settings" event.
===================================================== */

const RekhSettings = (() => {

  const KEY = "rekh:settings";

  const TEXT_SCALES = { small: 0.88, default: 1, large: 1.2 };

  const DEFAULTS = {
    textSize: "default",
    audio: true,
    captions: true,
    highContrast: false,
    haptics: true,
    language: "en"
  };

  /* Languages listed in the selector. Only those with
     available: true have content. */
  const LANGUAGES = [
    { code: "en", name: "English", available: true },
    { code: "hi", name: "हिन्दी (Hindi)", available: false },
    { code: "mr", name: "मराठी (Marathi)", available: false }
  ];

  const hapticsSupported =
    typeof navigator !== "undefined" &&
    typeof navigator.vibrate === "function";

  let state = load();


  function load() {
    try {
      const saved = JSON.parse(localStorage.getItem(KEY) || "{}");
      const merged = { ...DEFAULTS, ...saved };
      if (!TEXT_SCALES[merged.textSize]) merged.textSize = DEFAULTS.textSize;
      if (!LANGUAGES.some(l => l.code === merged.language && l.available)) {
        merged.language = DEFAULTS.language;
      }
      return merged;
    } catch (e) {
      return { ...DEFAULTS };
    }
  }

  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* private mode */ }
  }

  function get(name) {
    return name ? state[name] : { ...state };
  }

  function set(name, value) {
    if (!(name in DEFAULTS)) return;
    if (name === "textSize" && !TEXT_SCALES[value]) return;
    if (name === "language" && !LANGUAGES.some(l => l.code === value && l.available)) return;
    if (state[name] === value) return;
    state[name] = value;
    save();
    apply();
    document.dispatchEvent(new CustomEvent("rekh:settings", { detail: { name, value } }));
  }


  /* ---------- Apply to the page ---------- */

  function apply() {

    const root = document.documentElement;

    root.style.setProperty("--text-scale", String(TEXT_SCALES[state.textSize]));
    root.dataset.textSize = state.textSize;
    root.classList.toggle("high-contrast", !!state.highContrast);
    root.classList.toggle("captions-off", !state.captions);
    root.classList.toggle("audio-off", !state.audio);
    root.lang = state.language;

    syncPanel();
  }


  /* ---------- Haptics ---------- */

  /* pattern: a number (ms) or an array; kept short */
  function vibrate(pattern) {
    if (!state.haptics || !hapticsSupported) return false;
    try {
      return navigator.vibrate(pattern);
    } catch (e) {
      return false;
    }
  }


  /* ---------- Panel ---------- */

  function syncPanel() {

    document.querySelectorAll("[data-setting]").forEach(btn => {
      const name = btn.dataset.setting;
      const on = !!state[name];
      btn.classList.toggle("active", on);
      btn.setAttribute("aria-checked", on ? "true" : "false");
    });

    document.querySelectorAll(".text-size-selector [data-size]").forEach(btn => {
      const selected = btn.dataset.size === state.textSize;
      btn.classList.toggle("selected", selected);
      btn.setAttribute("aria-pressed", selected ? "true" : "false");
    });

    const lang = LANGUAGES.find(l => l.code === state.language);
    const label = document.getElementById("languageCurrent");
    if (label && lang) label.textContent = lang.name;

    document.querySelectorAll(".language-option").forEach(opt => {
      const selected = opt.dataset.lang === state.language;
      opt.classList.toggle("selected", selected);
      opt.setAttribute("aria-checked", selected ? "true" : "false");
    });

    const hapticNote = document.getElementById("hapticsNote");
    const hapticBtn = document.querySelector('[data-setting="haptics"]');
    if (!hapticsSupported) {
      if (hapticNote) hapticNote.textContent = "Not supported by this browser";
      if (hapticBtn) {
        hapticBtn.disabled = true;
        hapticBtn.classList.remove("active");
        hapticBtn.setAttribute("aria-checked", "false");
      }
    }
  }

  function setupPanel() {

    document.querySelectorAll("[data-setting]").forEach(btn => {
      btn.setAttribute("role", "switch");
      btn.addEventListener("click", () => {
        const name = btn.dataset.setting;
        set(name, !state[name]);
        if (name === "haptics" && state.haptics) vibrate(15);
      });
    });

    document.querySelectorAll(".text-size-selector [data-size]").forEach(btn => {
      btn.addEventListener("click", () => set("textSize", btn.dataset.size));
    });

    /* Language menu */
    const toggle = document.getElementById("languageToggle");
    const menu = document.getElementById("languageMenu");

    if (toggle && menu) {

      menu.textContent = "";

      LANGUAGES.forEach(lang => {
        const opt = document.createElement("button");
        opt.type = "button";
        opt.className = "language-option";
        opt.dataset.lang = lang.code;
        opt.setAttribute("role", "menuitemradio");
        opt.disabled = !lang.available;

        const name = document.createElement("span");
        name.textContent = lang.name;
        opt.appendChild(name);

        if (!lang.available) {
          const note = document.createElement("small");
          note.textContent = "Not yet translated";
          opt.appendChild(note);
        }

        opt.addEventListener("click", () => {
          set("language", lang.code);
          closeMenu();
        });

        menu.appendChild(opt);
      });

      const closeMenu = () => {
        menu.hidden = true;
        toggle.setAttribute("aria-expanded", "false");
      };

      toggle.addEventListener("click", e => {
        e.stopPropagation();
        menu.hidden = !menu.hidden;
        toggle.setAttribute("aria-expanded", menu.hidden ? "false" : "true");
      });

      document.addEventListener("click", e => {
        if (!menu.hidden && !menu.contains(e.target) && e.target !== toggle) closeMenu();
      });
    }

    syncPanel();
  }


  apply();

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", setupPanel);
  } else {
    setupPanel();
  }

  return {
    get,
    set,
    vibrate,
    hapticsSupported,
    languages: LANGUAGES.map(l => ({ ...l })),
    textScales: { ...TEXT_SCALES }
  };

})();

window.RekhSettings = RekhSettings;
