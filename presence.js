/* =====================================================
   PRESENCE — the visitor's Warli guide colour

   The guide illustration itself is never redrawn or
   refilled. The chosen colour is applied as a glow
   around its outline, as in the UI design.

   The choice is kept in sessionStorage: it survives a
   refresh during the current visit, and a new visit
   (new tab or browser session) starts fresh.
===================================================== */

const RekhPresence = (() => {

  const STORAGE_KEY = "rekh:presence";

  /* Swatches from the "Choose Your Presence" design.
     The first entry is the default. */
  const COLOURS = [
    { id: "cyan",    name: "Cyan",    hex: "#00FBFF" },
    { id: "magenta", name: "Magenta", hex: "#DF3FDC" },
    { id: "lime",    name: "Lime",    hex: "#BFFF00" },
    { id: "blue",    name: "Blue",    hex: "#0055FF" },
    { id: "violet",  name: "Violet",  hex: "#8F05FF" },
    { id: "amber",   name: "Amber",   hex: "#FFC800" }
  ];

  const DEFAULT_ID = COLOURS[0].id;

  const listeners = [];


  function find(id) {
    return COLOURS.find(colour => colour.id === id) || null;
  }


  function readStored() {
    try {
      return find(sessionStorage.getItem(STORAGE_KEY));
    } catch (error) {
      return null;
    }
  }


  /* The colour the visitor picked, or null if they have
     not picked one yet in this visit. */
  let chosen = readStored();


  /* The colour used for the guide: the visitor's choice,
     or the default when nothing has been picked. */
  function get() {
    return chosen || find(DEFAULT_ID);
  }


  function hasChosen() {
    return chosen !== null;
  }


  function set(id) {

    const colour = find(id);

    if (!colour) {
      return;
    }

    chosen = colour;

    try {
      sessionStorage.setItem(STORAGE_KEY, colour.id);
    } catch (error) {
      console.warn("Presence colour could not be saved");
    }

    applyCssColour();

    listeners.forEach(listener => listener(colour));
  }


  /* Call when the visitor leaves the presence screen,
     so later stages always have a colour to work with. */
  function confirm() {
    if (!chosen) {
      set(DEFAULT_ID);
    }
    return get();
  }


  function onChange(listener) {
    listeners.push(listener);
  }


  /* Exposes the colour to CSS as --presence-color. */
  function applyCssColour() {
    document.documentElement.style.setProperty(
      "--presence-color",
      get().hex
    );
  }


  applyCssColour();


  return {
    COLOURS,
    get,
    set,
    hasChosen,
    confirm,
    onChange
  };

})();


/* =====================================================
   CHOOSE YOUR PRESENCE SCREEN
===================================================== */

function setupPresenceScreen() {

  const group =
    document.getElementById("presenceSwatches");

  const guide =
    document.getElementById("presenceGuide");

  if (!group || !guide) {
    return;
  }


  RekhPresence.COLOURS.forEach(colour => {

    const swatch = document.createElement("button");

    swatch.type = "button";
    swatch.className = "presence-swatch";
    swatch.dataset.colour = colour.id;
    swatch.style.setProperty("--swatch", colour.hex);

    swatch.setAttribute("role", "radio");
    swatch.setAttribute("aria-label", colour.name);

    swatch.addEventListener("click", () => {
      triggerHaptic(15);
      RekhPresence.set(colour.id);
    });

    group.appendChild(swatch);

  });


  /* Arrow keys move between swatches, as in a radio group. */
  group.addEventListener("keydown", event => {

    const keys = {
      ArrowRight: 1,
      ArrowDown: 1,
      ArrowLeft: -1,
      ArrowUp: -1
    };

    if (!(event.key in keys)) {
      return;
    }

    event.preventDefault();

    const swatches = [...group.children];
    const current = swatches.indexOf(document.activeElement);
    const next =
      (Math.max(current, 0) + keys[event.key] + swatches.length) %
      swatches.length;

    swatches[next].focus();
    swatches[next].click();

  });


  RekhPresence.onChange(renderPresenceSelection);

  renderPresenceSelection();

}


function renderPresenceSelection() {

  const group =
    document.getElementById("presenceSwatches");

  const guide =
    document.getElementById("presenceGuide");

  const chosen =
    RekhPresence.hasChosen() ? RekhPresence.get() : null;


  [...group.children].forEach((swatch, index) => {

    const selected =
      chosen !== null && swatch.dataset.colour === chosen.id;

    swatch.classList.toggle("selected", selected);
    swatch.setAttribute("aria-checked", String(selected));

    /* Only one swatch is in the tab order: the selected
       one, or the first when nothing is selected yet. */
    swatch.tabIndex =
      selected || (chosen === null && index === 0) ? 0 : -1;

  });


  /* Before a choice the guide is shown plain, as in the
     design's first state. */
  guide.classList.toggle("glowing", chosen !== null);

}


function startExperienceFromPresence() {

  RekhPresence.confirm();

  triggerHaptic(25);

  continueSetup();

}


document.addEventListener(
  "DOMContentLoaded",
  setupPresenceScreen
);
