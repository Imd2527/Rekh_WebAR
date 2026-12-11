/* =====================================================
   REKH — SAVED ARTIFACT VIEWER (from My Museum Journey)

   Revisit  ->  loadSavedJourney(artifactId)
            ->  openArtifactViewer(artifactId)

   This flow is independent of AR: it never calls
   startAR(), never starts MindAR and never asks for the
   camera. The visitor does not need the artifact.

   3D model: the viewer is laid out for an interactive
   model (rotate, zoom, reset, front/back/side,
   original/reconstructed, information points). Until a
   verified model of THIS artifact is supplied, the stage
   shows the artifact photograph and says the 3D model is
   being prepared. Set RekhArtifact.model in stories.js
   once a verified model exists.
===================================================== */

(function () {

  let currentId = null;


  function loadSavedJourney(artifactId) {
    return window.RekhJourney
      ? RekhJourney.get(artifactId)
      : null;
  }


  function formatDate(iso) {
    const date = new Date(iso);
    if (isNaN(date)) return "";
    return date.toLocaleDateString(undefined, {
      day: "numeric", month: "short", year: "numeric"
    });
  }


  /* The visitor's Warli guide, in their saved colour */
  function renderGuide(entry) {
    const guide = document.getElementById("viewerGuide");
    if (!guide) return;
    const colour = entry.presenceColour || "#00FBFF";
    guide.style.setProperty("--guide-colour", colour);
  }


  function renderJourney(entry) {

    const a = window.RekhArtifact;

    document.getElementById("viewerTitle").textContent = entry.name;
    document.getElementById("viewerOrigin").textContent = entry.origin || "";

    document.getElementById("viewerProgress").textContent =
      entry.explored + "/" + entry.total + " stories explored";

    document.getElementById("viewerDate").textContent =
      "Explored " + formatDate(entry.exploredAt);

    const dot = document.getElementById("viewerGuideDot");
    dot.style.background = entry.presenceColour || "";
    document.getElementById("viewerGuideName").textContent =
      "Guide: " + (entry.presenceName || "—");

    renderGuide(entry);

    /* Story list: every saved story is open right away,
       nothing has to be repeated to unlock it. */
    const list = document.getElementById("viewerStories");
    list.textContent = "";

    Object.keys(a.hotspots).forEach((id, index) => {

      const story = a.hotspots[id];

      const item = document.createElement("button");
      item.type = "button";
      item.className = "viewer-story";
      item.dataset.hotspot = id;

      const num = document.createElement("span");
      num.className = "viewer-story-num";
      num.textContent = index + 1;

      const text = document.createElement("span");
      text.className = "viewer-story-text";

      const title = document.createElement("strong");
      title.textContent = story.title;

      const sub = document.createElement("span");
      sub.textContent = story.subtitle;

      text.append(title, sub);

      const state = document.createElement("span");
      state.className = "viewer-story-state";
      state.textContent = "Explored";

      item.append(num, text, state);
      item.addEventListener("click", () => openViewerStory(id));

      list.appendChild(item);
    });
  }


  /* The model stage: the 3D model when one is set in
     stories.js (with a disclosure note if it is not a
     verified scan), otherwise the photograph and the
     "in preparation" state. The photograph stays until
     the model has actually loaded. */
  function renderStage() {

    const model = window.RekhArtifact.model;
    const stage = document.getElementById("viewerStage");
    const ready = !!(model && model.src);
    const note = document.getElementById("viewerModelNote");

    stage.classList.remove("has-model");
    if (note) note.hidden = true;

    setControlsEnabled(false);

    const hint = document.getElementById("viewerHint");

    if (!ready || typeof RekhModelViewer === "undefined") {
      if (hint) hint.textContent =
        "Rotate, zoom, viewing angles and the reconstructed view will open here with the 3D model.";
      return;
    }

    if (hint) hint.textContent = "Loading the 3D model…";

    RekhModelViewer.mount(stage, model).then(() => {
      stage.classList.add("has-model");
      setControlsEnabled(true);
      if (note && !model.verified && model.note) {
        note.textContent = model.note;
        note.hidden = false;
      }
      if (hint) hint.textContent =
        "Drag to turn the artifact. Pinch or scroll to zoom. Use two fingers (or right-drag) to move it.";
    }).catch(error => {
      console.error("3D model failed to load:", error);
      RekhModelViewer.unmount();
      stage.classList.remove("has-model");
      if (hint) hint.textContent = "The 3D model could not be loaded. Showing the photograph.";
    });
  }


  function setControlsEnabled(enabled) {

    document.querySelectorAll("#viewerToolbar button").forEach(btn => {
      btn.disabled = !enabled;
    });

    const original = document.querySelector('.viewer-segment [data-version="original"]');
    const rec = document.querySelector('.viewer-segment [data-version="reconstructed"]');

    if (original) original.disabled = !enabled;
    if (rec) rec.disabled = !(enabled && RekhModelViewer.hasReconstructed());
  }


  function setupControls() {

    document.querySelectorAll("#viewerToolbar button").forEach(btn => {
      btn.addEventListener("click", () => {
        if (btn.dataset.view === "reset") RekhModelViewer.reset();
        else RekhModelViewer.setView(btn.dataset.view);
      });
    });

    document.querySelectorAll(".viewer-segment button").forEach(btn => {
      btn.addEventListener("click", () => {
        if (RekhModelViewer.setVersion(btn.dataset.version)) {
          document.querySelectorAll(".viewer-segment button").forEach(b =>
            b.classList.toggle("active", b === btn));
        }
      });
    });

    document.addEventListener("rekh:reconstructed-ready", () => {
      const rec = document.querySelector('.viewer-segment [data-version="reconstructed"]');
      if (rec) rec.disabled = false;
    });
  }

  document.addEventListener("DOMContentLoaded", setupControls);


  /* Story panel: the same story card as in AR, moved
     into the viewer while it is open */
  function openViewerStory(id) {

    const card = document.getElementById("hotspotInfo");
    const viewer = document.getElementById("artifactViewer");

    if (card && viewer && card.parentElement !== viewer) {
      viewer.appendChild(card);
    }

    if (typeof showStoryCard === "function") {
      showStoryCard(id);
    }

    document
      .querySelectorAll(".viewer-story")
      .forEach(el => el.classList.toggle("active", el.dataset.hotspot === id));
  }


  function returnStoryCardToAR() {
    const card = document.getElementById("hotspotInfo");
    const ar = document.getElementById("arScreen");
    if (card && ar && card.parentElement !== ar) {
      if (typeof closeHotspot === "function" && card.classList.contains("visible")) {
        closeHotspot();
      }
      ar.appendChild(card);
    }
  }


  function openArtifactViewer(artifactId) {

    const entry = loadSavedJourney(artifactId);

    if (!entry || !window.RekhArtifact || window.RekhArtifact.id !== artifactId) {
      console.warn("No saved journey for", artifactId);
      if (window.RekhJourneyUI) RekhJourneyUI.openLibrary();
      return;
    }

    currentId = artifactId;

    renderJourney(entry);
    renderStage();

    showScreen("artifactViewer");

    const viewer = document.getElementById("artifactViewer");
    if (viewer) viewer.scrollTop = 0;

    console.log("ARTIFACT VIEWER OPENED:", artifactId);
  }


  function closeArtifactViewer() {
    returnStoryCardToAR();
    if (typeof RekhModelViewer !== "undefined") RekhModelViewer.unmount();
    currentId = null;
    if (window.RekhJourneyUI) {
      RekhJourneyUI.openLibrary();
    } else {
      showScreen("library");
    }
  }


  window.RekhViewer = {
    open: openArtifactViewer,
    close: closeArtifactViewer,
    loadSavedJourney,
    openStory: openViewerStory,
    returnStoryCardToAR,
    get currentId() { return currentId; }
  };

})();
