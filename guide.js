/* =====================================================
   WARLI GUIDE IN AR

   Shows the visitor's Warli guide beside the tracked
   artifact, and walks or climbs it to a hotspot before
   that hotspot's story opens.

   - The illustration is the original
     assets/images/WarliGuide.png, unchanged. The colour
     chosen on "Choose Your Presence" is drawn as an
     outline and glow around it.
   - The guide lives inside the MindAR target
     (#vishnuTarget), so it is anchored to the artifact:
     MindAR shows it when the artifact is found and hides
     it when the artifact is lost.
   - Positions and paths come from
     RekhArtifact.guide in stories.js.

   Add ?debug to the page address to show a small
   status panel for checking the guide on a phone.
===================================================== */

const RekhGuide = (() => {

  const IMAGE_SRC = "assets/images/WarliGuide.png";

  /* Space around the figure for the outline and glow,
     in pixels of the source image */
  const GLOW_PAD = 28;

  /* Thickness of the solid coloured outline, in pixels
     of the source image */
  const OUTLINE = 4;

  const config = () =>
    (window.RekhArtifact && window.RekhArtifact.guide) || {
      height: 0.28,
      home: { x: 0.4, y: -0.28 },
      rail: 0.47,
      speed: 0.55,
      maxSeconds: 2.2,
      stops: {}
    };

  const reduceMotion =
    window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  let image = null;
  let canvas = null;
  let ready = false;
  let lastError = "";
  let currentSrc = "";
  let textureLoaded = false;

  /* ?guidetest: a temporary, very large guide in the
     middle of the artifact, to prove on a phone that
     the guide renders at all. Never used normally. */
  const TEST_MODE = /[?&]guidetest\b/.test(location.search);

  /* Where the guide's feet are now (target units) */
  let feet = null;

  /* Current journey, or null when standing */
  let journey = null;

  let rafId = 0;
  let idlePhase = 0;
  let lastTime = 0;


  /* ---------------- Image and colour ---------------- */

  function loadImage() {

    return new Promise((resolve, reject) => {

      const img = new Image();

      img.onload = () => resolve(img);
      img.onerror = () =>
        reject(new Error("Warli guide image failed to load: " + IMAGE_SRC));

      img.src = IMAGE_SRC;

    });
  }


  /* The figure filled with one colour, same shape */
  function silhouette(colourHex) {

    const c = document.createElement("canvas");
    c.width = image.width;
    c.height = image.height;

    const ctx = c.getContext("2d");
    ctx.drawImage(image, 0, 0);
    ctx.globalCompositeOperation = "source-in";
    ctx.fillStyle = colourHex;
    ctx.fillRect(0, 0, c.width, c.height);

    return c;
  }


  /* Coloured outline + soft glow, then the untouched
     illustration on top */
  function draw(colourHex) {

    const ctx = canvas.getContext("2d");

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    const shape = silhouette(colourHex);

    /* Soft halo */
    ctx.save();
    ctx.shadowColor = colourHex;
    [6, 12, 20].forEach(blur => {
      ctx.shadowBlur = blur;
      ctx.drawImage(shape, GLOW_PAD, GLOW_PAD);
    });
    ctx.restore();

    /* Solid outline: the coloured shape stamped in a
       ring around the figure */
    const steps = 16;
    for (let i = 0; i < steps; i++) {
      const a = (i / steps) * Math.PI * 2;
      ctx.drawImage(
        shape,
        GLOW_PAD + Math.cos(a) * OUTLINE,
        GLOW_PAD + Math.sin(a) * OUTLINE
      );
    }

    /* Original illustration */
    ctx.drawImage(image, GLOW_PAD, GLOW_PAD);
  }


  /* ---------------- Scene set-up ---------------- */

  function entities() {
    return {
      rig: document.getElementById("warliGuideRig"),
      plane: document.getElementById("warliGuideAR")
    };
  }


  function applyTexture() {

    const { rig, plane } = entities();

    if (!rig || !plane || !canvas) {
      lastError = "Guide entities not found";
      return false;
    }

    const guideHeight = TEST_MODE ? 0.9 : config().height;
    const height = guideHeight * (canvas.height / image.height);
    const width = height * (canvas.width / canvas.height);
    const padY = (GLOW_PAD / image.height) * guideHeight;

    /* The plane is drawn above the rig, so the rig's
       position is where the feet stand */
    plane.setAttribute("width", width);
    plane.setAttribute("height", height);
    plane.object3D.position.set(0, height / 2 - padY, 0.04);

    /* Hand the drawing to A-Frame as an image, exactly
       the way the hotspot images are loaded, so the
       guide uses the same proven texture path. A-Frame
       fires "materialtextureloaded" once it is on the
       GPU. */
    const dataUrl = canvas.toDataURL("image/png");

    if (dataUrl !== currentSrc) {
      currentSrc = dataUrl;
      textureLoaded = false;
      plane.setAttribute("material", "src", dataUrl);
    }

    if (!feet) {
      feet = TEST_MODE ? { x: 0, y: -0.45 } : { ...config().home };
    }
    placeRig(feet.x, feet.y, 0);

    plane.object3D.visible = true;
    plane.setAttribute("visible", true);

    lastError = "";
    return true;
  }


  function placeRig(x, y, tilt) {

    const { rig } = entities();

    if (!rig) return;

    rig.object3D.position.set(x, y, 0);
    rig.object3D.rotation.set(0, 0, tilt || 0);
  }


  function refresh() {

    if (!ready) {
      return;
    }

    draw(RekhPresence.get().hex);

    const { plane } = entities();

    if (plane && plane.hasLoaded) {
      applyTexture();
    }
  }


  /* ---------------- Movement ---------------- */

  /* The path to a hotspot: along the rail to the stand
     point, unless the hotspot lists its own via points */
  function pathTo(id) {

    const c = config();
    const stop = c.stops[id];

    if (!stop) return null;

    const from = feet ? { ...feet } : { ...c.home };
    const stand = stop.stand;

    const points = [from];

    if (Array.isArray(stop.via) && stop.via.length) {

      stop.via.forEach(p => points.push({ ...p }));

    } else if (typeof c.rail === "number") {

      if (Math.abs(from.x - c.rail) > 0.005) {
        points.push({ x: c.rail, y: from.y });
      }
      if (Math.abs(from.y - stand.y) > 0.005) {
        points.push({ x: c.rail, y: stand.y });
      }

    }

    points.push({ ...stand });

    /* Drop repeated points */
    const clean = [points[0]];
    points.slice(1).forEach(p => {
      const q = clean[clean.length - 1];
      if (Math.hypot(p.x - q.x, p.y - q.y) > 0.002) clean.push(p);
    });

    return clean;
  }


  /* Walk (or climb) to a hotspot. Resolves on arrival. */
  function walkTo(id) {

    const points = pathTo(id);

    if (!ready || !points) {
      return Promise.resolve();
    }

    if (journey) {
      journey.resolve();
      journey = null;
    }

    const segments = [];
    let total = 0;

    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1], b = points[i];
      const length = Math.hypot(b.x - a.x, b.y - a.y);
      segments.push({
        a, b, length,
        start: total,
        climb: Math.abs(b.y - a.y) > Math.abs(b.x - a.x)
      });
      total += length;
    }

    if (total < 0.002 || reduceMotion) {
      feet = { ...points[points.length - 1] };
      placeRig(feet.x, feet.y, 0);
      return Promise.resolve();
    }

    const c = config();
    const duration = Math.min(
      Math.max(total / c.speed, 0.5),
      c.maxSeconds
    );

    return new Promise(resolve => {
      journey = {
        segments, total, duration,
        startTime: performance.now(),
        resolve
      };
      startLoop();
    });
  }


  function stepJourney(now) {

    const j = journey;
    const t = Math.min((now - j.startTime) / 1000 / j.duration, 1);

    /* Ease in and out over the whole trip */
    const eased = t < 0.5
      ? 2 * t * t
      : 1 - Math.pow(-2 * t + 2, 2) / 2;

    const distance = eased * j.total;

    let seg = j.segments[j.segments.length - 1];
    for (const s of j.segments) {
      if (distance <= s.start + s.length) { seg = s; break; }
    }

    const k = seg.length ? (distance - seg.start) / seg.length : 1;
    const x = seg.a.x + (seg.b.x - seg.a.x) * k;
    const y = seg.a.y + (seg.b.y - seg.a.y) * k;

    /* Steps: a little bounce and sway when walking,
       a side-to-side reach when climbing. Strides are
       tied to distance, so they look the same at any
       speed. */
    const stride = distance / 0.045 * Math.PI;
    const settle = Math.min(1, (1 - t) * 6);   /* calm at arrival */

    let bob, sway, tilt;

    if (seg.climb) {
      bob = 0;
      sway = Math.sin(stride) * 0.010 * settle;
      tilt = Math.sin(stride) * 0.06 * settle;
    } else {
      bob = Math.abs(Math.sin(stride)) * 0.014 * settle;
      sway = 0;
      tilt = Math.sin(stride) * 0.08 * settle;
    }

    feet = { x, y };
    placeRig(x + sway, y + bob, tilt);

    if (t >= 1) {
      feet = { ...seg.b };
      placeRig(feet.x, feet.y, 0);
      const done = j.resolve;
      journey = null;
      done();
    }
  }


  function loop(now) {

    rafId = 0;

    if (journey) {

      stepJourney(now);

    } else if (feet && !reduceMotion) {

      /* Gentle idle sway while standing */
      const dt = lastTime ? Math.min((now - lastTime) / 1000, 0.1) : 0;
      idlePhase += dt * 1.6;
      placeRig(feet.x, feet.y, Math.sin(idlePhase) * 0.025);

    }

    lastTime = now;

    if (journey || (feet && !reduceMotion)) {
      rafId = requestAnimationFrame(loop);
    }
  }


  function startLoop() {
    if (!rafId) {
      lastTime = 0;
      rafId = requestAnimationFrame(loop);
    }
  }


  /* Back to the start position (when leaving AR) */
  function reset() {

    if (journey) {
      journey.resolve();
      journey = null;
    }

    feet = { ...config().home };
    placeRig(feet.x, feet.y, 0);
  }


  /* ---------------- Status (for ?debug) ---------------- */

  function status() {

    const { rig, plane } = entities();
    const target = document.getElementById("vishnuTarget");
    const mesh = plane && plane.getObject3D("mesh");

    const out = {
      imageLoaded: !!image,
      imageSize: image ? image.naturalWidth + "x" + image.naturalHeight : "-",
      textureReady: !!(mesh && mesh.material && mesh.material.map) && textureLoaded,
      colour: typeof RekhPresence !== "undefined" ? RekhPresence.get().hex : "?",
      targetFound: !!(target && target.object3D && target.object3D.visible),
      guideVisible: !!(plane && plane.object3D && plane.object3D.visible),
      walking: !!journey,
      feet: feet ? feet.x.toFixed(2) + ", " + feet.y.toFixed(2) : "-",
      onScreen: "-",
      inView: "-",
      webgl: "-",
      testMode: TEST_MODE,
      error: lastError
    };

    try {
      const scene = document.getElementById("mindarScene");
      const gl = scene && scene.renderer && scene.renderer.getContext();
      if (gl) {
        out.webgl =
          (typeof WebGL2RenderingContext !== "undefined" &&
           gl instanceof WebGL2RenderingContext) ? "2" : "1";
      }
      if (scene && scene.camera && mesh && out.targetFound) {
        const THREE = AFRAME.THREE;
        scene.camera.updateMatrixWorld();
        const frustum = new THREE.Frustum().setFromProjectionMatrix(
          new THREE.Matrix4().multiplyMatrices(
            scene.camera.projectionMatrix,
            scene.camera.matrixWorldInverse
          )
        );
        out.inView = frustum.intersectsObject(mesh) ? "yes" : "no";
      }
    } catch (error) { /* ignore */ }

    try {
      const scene = document.getElementById("mindarScene");
      if (scene && scene.camera && plane && out.targetFound) {
        const THREE = AFRAME.THREE;
        const v = plane.object3D
          .getWorldPosition(new THREE.Vector3())
          .project(scene.camera);
        out.onScreen =
          Math.abs(v.x) <= 1 && Math.abs(v.y) <= 1
            ? "yes (" + Math.round((v.x + 1) * 50) + "%, " + Math.round((1 - v.y) * 50) + "%)"
            : "no";
      }
    } catch (error) { /* ignore */ }

    return out;
  }


  function setupDebugPanel() {

    if (!/[?&](debug|guidetest)\b/.test(location.search)) return;

    const panel = document.createElement("pre");
    panel.id = "guideDebug";
    panel.style.cssText =
      "position:fixed;left:8px;bottom:8px;z-index:9999;margin:0;" +
      "padding:8px 10px;max-width:70vw;border-radius:8px;" +
      "background:rgba(0,0,0,.72);color:#fff4e8;" +
      "font:11px/1.35 monospace;pointer-events:none;white-space:pre-wrap";
    document.body.appendChild(panel);

    /* A small copy of the drawn guide texture, to show
       on the phone that the image and colour are ready
       (diagnostic only) */
    const thumb = document.createElement("img");
    thumb.id = "guideDebugThumb";
    thumb.alt = "";
    thumb.style.cssText =
      "position:fixed;right:8px;bottom:8px;z-index:9999;width:40px;" +
      "background:rgba(0,0,0,.6);border-radius:6px;pointer-events:none";
    document.body.appendChild(thumb);
    setInterval(() => {
      if (currentSrc && thumb.src !== currentSrc) thumb.src = currentSrc;
    }, 800);

    setInterval(() => {
      const s = status();
      panel.textContent = Object.keys(s)
        .map(k => k + ": " + s[k])
        .join("\n");
    }, 400);
  }


  /* ---------------- Start ---------------- */

  async function init() {

    setupDebugPanel();

    try {
      image = await loadImage();
    } catch (error) {
      lastError = error.message;
      console.error(error.message);
      return;
    }

    canvas = document.createElement("canvas");
    canvas.width = image.width + GLOW_PAD * 2;
    canvas.height = image.height + GLOW_PAD * 2;

    ready = true;

    const { plane } = entities();

    if (!plane) {
      lastError = "Warli guide entity not found";
      console.error(lastError);
      return;
    }

    /* The plane's mesh exists once A-Frame has set the
       entity up. */
    if (plane.hasLoaded) {
      refresh();
    } else {
      plane.addEventListener("loaded", refresh, { once: true });
    }

    plane.addEventListener("materialtextureloaded", () => {
      textureLoaded = true;
      console.log("WARLI GUIDE TEXTURE READY");
    });

    plane.addEventListener("materialtextureloaderror", () => {
      lastError = "Guide texture failed to load";
      console.error(lastError);
    });

    /* Each time the artifact is found, make sure the
       guide's texture and colour are in place. MindAR
       hides the whole target (and so the guide) when the
       artifact is lost, and shows it again when found. */
    const target = document.getElementById("vishnuTarget");
    if (target) {
      target.addEventListener("targetFound", () => {
        refresh();
        startLoop();
        console.log("WARLI GUIDE SHOWN WITH ARTIFACT");
      });
      target.addEventListener("targetLost", () => {
        console.log("WARLI GUIDE HIDDEN WITH ARTIFACT");
      });
    }

    /* Keep the AR guide in step with the chosen colour */
    RekhPresence.onChange(refresh);
  }


  document.addEventListener("DOMContentLoaded", init);


  return {
    refresh,
    walkTo,
    reset,
    status,
    get isWalking() {
      return !!journey;
    },
    get isReady() {
      return ready;
    }
  };

})();
