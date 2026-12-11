/* =====================================================
   REKH — EXPLORATION PROGRESS AND MUSEUM JOURNEY

   RekhProgress
     Which hotspots the visitor has opened in this visit.
     Kept in sessionStorage, so it survives leaving and
     re-entering AR, and starts fresh on a new visit.
     Each hotspot counts once.

   RekhJourney
     The visitor's saved artifacts ("My Museum Journey").
     Kept in localStorage on this device only. One entry
     per artifact: saving again updates it, never
     duplicates it.
===================================================== */

(function () {

  const artifact = () => window.RekhArtifact;

  const hotspotIds = () =>
    Object.keys(artifact().hotspots);


  /* ---------------- Progress ---------------- */

  const progressKey = () =>
    "rekh:explored:" + artifact().id;

  function readExplored() {
    try {
      const list = JSON.parse(
        sessionStorage.getItem(progressKey()) || "[]"
      );
      return Array.isArray(list)
        ? list.filter(id => hotspotIds().includes(id))
        : [];
    } catch (error) {
      return [];
    }
  }

  function writeExplored(list) {
    try {
      sessionStorage.setItem(
        progressKey(),
        JSON.stringify(list)
      );
    } catch (error) {
      /* Private mode: progress lasts for this page only */
    }
  }

  let explored = null;

  const RekhProgress = {

    total() {
      return hotspotIds().length;
    },

    list() {
      if (!explored) explored = readExplored();
      return explored.slice();
    },

    count() {
      return this.list().length;
    },

    has(id) {
      return this.list().includes(id);
    },

    isComplete() {
      return this.count() >= this.total();
    },

    /* Returns true only the first time a hotspot is
       explored. */

    mark(id) {
      if (!hotspotIds().includes(id) || this.has(id)) {
        return false;
      }
      explored = this.list().concat(id);
      writeExplored(explored);
      return true;
    }

  };


  /* ---------------- Journey library ---------------- */

  const JOURNEY_KEY = "rekh:journey";

  function readJourney() {
    try {
      const list = JSON.parse(
        localStorage.getItem(JOURNEY_KEY) || "[]"
      );
      return Array.isArray(list) ? list : [];
    } catch (error) {
      return [];
    }
  }

  const RekhJourney = {

    list() {
      return readJourney();
    },

    has(artifactId) {
      return readJourney().some(
        entry => entry.artifactId === artifactId
      );
    },

    get(artifactId) {
      return readJourney().find(
        entry => entry.artifactId === artifactId
      ) || null;
    },

    /* Saves the current artifact. Returns
       { saved: true, updated: boolean }. */

    saveCurrent() {

      const a = artifact();
      const colour =
        typeof RekhPresence !== "undefined"
          ? RekhPresence.get()
          : null;

      const entry = {
        artifactId: a.id,
        name: a.name,
        origin: a.origin,
        museum: a.museum,
        thumbnail: a.thumbnail,
        explored: RekhProgress.count(),
        total: RekhProgress.total(),
        complete: RekhProgress.isComplete(),
        presenceColour: colour ? colour.hex : null,
        presenceName: colour ? colour.name : null,
        exploredAt: new Date().toISOString()
      };

      const list = readJourney();
      const index = list.findIndex(
        item => item.artifactId === a.id
      );

      if (index >= 0) {
        list[index] = entry;
      } else {
        list.push(entry);
      }

      try {
        localStorage.setItem(
          JOURNEY_KEY,
          JSON.stringify(list)
        );
      } catch (error) {
        console.warn("Could not save journey:", error);
        return { saved: false, updated: false };
      }

      return { saved: true, updated: index >= 0 };
    }

  };

  window.RekhProgress = RekhProgress;
  window.RekhJourney = RekhJourney;


  /* ---------------- Progress pill ---------------- */

  function renderProgress() {

    const pill =
      document.getElementById("exploreProgress");

    if (!pill) return;

    const count = RekhProgress.count();
    const total = RekhProgress.total();

    const label =
      pill.querySelector(".explore-progress-count");

    if (label) {
      label.textContent =
        count + "/" + total + " Explored";
    }

    pill.classList.toggle(
      "complete",
      RekhProgress.isComplete()
    );

    pill.setAttribute(
      "aria-label",
      RekhProgress.isComplete()
        ? count + " of " + total + " stories explored. Open save options."
        : count + " of " + total + " stories explored"
    );

    pill.disabled = !RekhProgress.isComplete();

  }

  function setProgressVisible(isVisible) {
    const pill =
      document.getElementById("exploreProgress");
    if (!pill) return;
    pill.classList.toggle("visible", !!isVisible);
    if (isVisible) renderProgress();
  }


  /* ---------------- Completion sheet ---------------- */

  function openCompletion() {

    const sheet =
      document.getElementById("completionOverlay");

    if (!sheet) return;

    /* A short double pulse marks the completed exploration
       (only with haptic feedback on, where supported) */
    if (window.RekhSettings) RekhSettings.vibrate([30, 60, 30]);

    const saveButton =
      document.getElementById("saveJourneyButton");

    if (saveButton) {
      const saved = RekhJourney.has(artifact().id);
      saveButton.querySelector("span").textContent =
        saved ? "Saved · View My Museum Journey"
              : "Save to My Museum Journey";
    }

    sheet.classList.add("open");
    sheet.setAttribute("aria-hidden", "false");

    if (saveButton) saveButton.focus();

  }

  function closeCompletion() {

    const sheet =
      document.getElementById("completionOverlay");

    if (!sheet) return;

    sheet.classList.remove("open");
    sheet.setAttribute("aria-hidden", "true");

  }


  /* ---------------- Library screen ---------------- */

  function formatDate(iso) {
    const date = new Date(iso);
    if (isNaN(date)) return "";
    return date.toLocaleDateString(undefined, {
      day: "numeric",
      month: "short",
      year: "numeric"
    });
  }

  function renderLibrary() {

    const listEl =
      document.getElementById("journeyList");

    if (!listEl) return;

    listEl.textContent = "";

    const entries = RekhJourney.list();

    const empty =
      document.getElementById("journeyEmpty");

    if (empty) empty.hidden = entries.length > 0;

    /* Group by museum, as in the design */

    const groups = {};
    entries.forEach(entry => {
      const key = entry.museum || "Museum";
      (groups[key] = groups[key] || []).push(entry);
    });

    Object.keys(groups).forEach(museum => {

      const group = document.createElement("section");
      group.className = "journey-group";

      const heading = document.createElement("h3");
      heading.textContent = museum;
      group.appendChild(heading);

      groups[museum].forEach(entry => {

        const card = document.createElement("article");
        card.className = "journey-card";
        card.dataset.artifactId = entry.artifactId;

        const thumb = document.createElement("img");
        thumb.className = "journey-thumb";
        thumb.src = entry.thumbnail;
        thumb.alt = "";

        const body = document.createElement("div");
        body.className = "journey-body";

        const name = document.createElement("h4");
        name.textContent = entry.name;

        const origin = document.createElement("p");
        origin.className = "journey-origin";
        origin.textContent = entry.origin || "";

        const meta = document.createElement("div");
        meta.className = "journey-meta";

        const status = document.createElement("span");
        status.textContent =
          entry.explored + "/" + entry.total + " Explored";

        const date = document.createElement("span");
        date.textContent = formatDate(entry.exploredAt);

        meta.append(status, date);

        const guide = document.createElement("div");
        guide.className = "journey-guide";

        const dot = document.createElement("span");
        dot.className = "journey-guide-dot";
        if (entry.presenceColour) {
          dot.style.background = entry.presenceColour;
          dot.style.boxShadow =
            "0 0 10px " + entry.presenceColour;
        }

        const guideLabel = document.createElement("span");
        guideLabel.textContent =
          "Guide colour: " + (entry.presenceName || "—");

        guide.append(dot, guideLabel);

        const revisit = document.createElement("button");
        revisit.type = "button";
        revisit.className = "journey-revisit";
        revisit.textContent = "Revisit";
        revisit.dataset.artifactId = entry.artifactId;
        revisit.setAttribute(
          "aria-label",
          "Revisit " + entry.name + " in the 3D viewer"
        );
        revisit.addEventListener("click", () =>
          revisitArtifact(entry.artifactId)
        );

        body.append(name, origin, meta, guide, revisit);
        card.append(thumb, body);
        group.appendChild(card);

      });

      listEl.appendChild(group);

    });

  }

  function openLibrary() {
    renderLibrary();
    showScreen("library");
  }

  /* Revisit opens the saved artifact in the 3D viewer.
     It never starts the camera or AR scanning: the
     visitor does not need the physical artifact. */
  function revisitArtifact(artifactId) {
    if (typeof triggerHaptic === "function") triggerHaptic(20);
    if (window.RekhViewer) {
      RekhViewer.open(artifactId);
    }
  }


  /* ---------------- Save ---------------- */

  function saveJourney() {

    if (typeof triggerHaptic === "function") triggerHaptic(30);

    const result = RekhJourney.saveCurrent();

    closeCompletion();

    if (!result.saved) {
      alert("Your journey could not be saved on this device.");
      return;
    }

    /* Leave AR (stops the camera) and show the library */

    if (typeof exitAR === "function") exitAR();

    openLibrary();

    const toast =
      document.getElementById("journeyToast");

    if (toast) {
      toast.textContent = result.updated
        ? "Your journey was updated."
        : "Saved to My Museum Journey.";
      toast.classList.add("visible");
      clearTimeout(toast._timer);
      toast._timer = setTimeout(
        () => toast.classList.remove("visible"),
        3200
      );
    }

  }

  /* Tapping the dimmed area around the completion card
     closes it, like "Go back to exploring" */

  document.addEventListener("DOMContentLoaded", () => {
    const sheet =
      document.getElementById("completionOverlay");
    if (sheet) {
      sheet.addEventListener("click", event => {
        if (event.target === sheet) closeCompletion();
      });
    }
  });

  window.RekhJourneyUI = {
    renderProgress,
    setProgressVisible,
    openCompletion,
    closeCompletion,
    openLibrary,
    saveJourney
  };

})();
