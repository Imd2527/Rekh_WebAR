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


  /* The model stage: a verified model, or the honest
     "in preparation" state */
  function renderStage() {

    const model = window.RekhArtifact.model;
    const stage = document.getElementById("viewerStage");

    stage.classList.toggle(
      "has-model",
      !!(model && model.src && model.verified)
    );

    document.querySelectorAll("#viewerToolbar button").forEach(btn => {
      btn.disabled = !(model && model.src && model.verified);
    });
  }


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
    returnStoryCardToAR,
    get currentId() { return currentId; }
  };

})();
