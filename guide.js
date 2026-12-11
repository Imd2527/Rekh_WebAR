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
      home: { x: -0.27, y: -0.16 },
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

  /* "canvas": the drawn guide with its coloured outline.
     "direct": fallback if the drawing cannot be used; the
     original image is loaded directly (like the hotspots)
     with a coloured silhouette behind it. */
  let renderMode = "canvas";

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

      /* Ask for the image in CORS mode. If a host serves
         it from another domain (for example a CDN
         redirect), a plain request would "taint" the
         drawing canvas, and the browser would then refuse
         to turn the drawing into a texture: the guide
         would load but never appear in AR. A-Frame loads
         the hotspot images the same way. */
      img.crossOrigin = "anonymous";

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
    let src = IMAGE_SRC;

    if (renderMode === "canvas") {
      try {
        src = canvas.toDataURL("image/png");
      } catch (error) {
        console.warn("Warli guide: drawing blocked by the browser (" +
          error.message + "); showing the original image directly.");
        lastError = "canvas blocked: " + error.name;
        renderMode = "direct";
        src = IMAGE_SRC;
      }
    }

    if (src !== currentSrc) {
      currentSrc = src;
      textureLoaded = false;
      plane.setAttribute("material", "src", src);
    }

    updateFallbackGlow(width, height);

    if (!feet) {
      feet = TEST_MODE ? { x: 0, y: -0.45 } : { ...config().home };
    }
    placeRig(feet.x, feet.y, 0);

    plane.object3D.visible = true;
    plane.setAttribute("visible", true);

    lastError = "";
    return true;
  }


  /* Direct mode only: a slightly larger copy of the
     figure behind it, tinted in the chosen colour, so the
     visitor's colour still shows */
  function updateFallbackGlow(width, height) {

    const { rig, plane } = entities();
    if (!rig || !plane) return;

    let glow = document.getElementById("warliGuideGlow");

    if (renderMode !== "direct") {
      if (glow) glow.setAttribute("visible", false);
      return;
    }

    if (!glow) {
      glow = document.createElement("a-plane");
      glow.id = "warliGuideGlow";
      rig.insertBefore(glow, plane);
    }

    const pad = (GLOW_PAD / image.height) * (TEST_MODE ? 0.9 : config().height);
    const innerW = width - 2 * pad;
    const innerH = height - 2 * pad;

    glow.setAttribute("width", width);
    glow.setAttribute("height", height);

    applyGlowShader(glow, innerW / width, innerH / height);

    glow.setAttribute("visible", true);
    glow.object3D.position.set(0, plane.object3D.position.y, 0.035);

    /* In direct mode the main plane shows the image at
       its own size, without the drawing's padding */
    plane.setAttribute("width", innerW);
    plane.setAttribute("height", innerH);
  }


  /* Direct mode: the figure's own shape, thickened and
     filled with the chosen colour, drawn by the GPU (no
     canvas needed) */
  let glowTexture = null;

  function applyGlowShader(glow, scaleX, scaleY) {

    const THREE = AFRAME.THREE;
    const hex = RekhPresence.get().hex;

    const build = () => {
      const mesh = glow.getObject3D("mesh");
      if (!mesh) return;

      if (!glowTexture) {
        const loader = new THREE.TextureLoader();
        loader.setCrossOrigin("anonymous");
        glowTexture = loader.load(IMAGE_SRC);
      }

      if (!mesh.material || !mesh.material.isShaderMaterial) {
        mesh.material = new THREE.ShaderMaterial({
          transparent: true,
          depthWrite: false,
          side: THREE.DoubleSide,
          uniforms: {
            map: { value: glowTexture },
            colour: { value: new THREE.Color().setHex(parseInt(String(hex).replace("#", ""), 16), THREE.NoColorSpace || "") },
            inner: { value: new THREE.Vector2(scaleX, scaleY) }
          },
          vertexShader:
            "varying vec2 vUv; void main(){ vUv = uv; " +
            "gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }",
          fragmentShader: [
            "uniform sampler2D map; uniform vec3 colour; uniform vec2 inner;",
            "varying vec2 vUv;",
            "float a(vec2 p){ vec2 q = (p - 0.5) / inner + 0.5;",
            "  if(q.x<0.0||q.y<0.0||q.x>1.0||q.y>1.0) return 0.0;",
            "  return texture2D(map, q).a; }",
            "void main(){",
            "  float m = 0.0; float r = 0.055;",
            "  for(int i=0;i<12;i++){ float t = float(i)*0.5236;",
            "    m = max(m, a(vUv + vec2(cos(t), sin(t)*0.48)*r));",
            "    m = max(m, a(vUv + vec2(cos(t), sin(t)*0.48)*r*0.5));\n    m = max(m, a(vUv + vec2(cos(t), sin(t)*0.48)*r*0.25)); }",
            "  gl_FragColor = vec4(colour, m * 0.95);",
            "}"
          ].join("\n")
        });
      } else {
        mesh.material.uniforms.colour.value.setHex(parseInt(String(hex).replace("#", ""), 16), THREE.NoColorSpace || "");
      }
    };

    if (glow.hasLoaded) build();
    else glow.addEventListener("loaded", build, { once: true });
  }


  function placeRig(x, y, tilt) {

    const { rig } = entities();

    if (!rig) return;

    const shift = onScreenShift(x, y);

    rig.object3D.position.set(x + shift.x, y + shift.y, 0);
    rig.object3D.rotation.set(0, 0, tilt || 0);
  }


  /* ---------------- Keep the guide on screen ----------------

     On a portrait phone the camera picture is cropped
     to fill a narrow screen (and many phone cameras send
     a 4:3 picture, which is cropped even more), so the
     sides of the artifact are often outside the screen.
     The bottom of the screen is also covered by the
     "Artifact found" card, the hint and the story card.

     Each frame, work out which part of the artifact is
     actually visible and not covered, and nudge the
     guide (smoothly) so it stays inside that part.
     Its anchoring to the artifact is unchanged: it is
     still inside the tracked target and moves with it. */

  const SAFE_TOP_PX = 128;      /* below title + progress pills */
  const SAFE_SIDE_PX = 10;
  const SAFE_BOTTOM_GAP_PX = 12;

  let shiftNow = { x: 0, y: 0 };

  /* The visible cards at the bottom of the AR screen
     (not their full-screen transparent containers) */
  const BOTTOM_UI = [
    "#artifactFound .artifact-info",
    "#hotspotUI .hotspot-hint",
    "#hotspotInfo"
  ];

  function bottomLimitPx() {

    let limit = window.innerHeight - SAFE_BOTTOM_GAP_PX;

    BOTTOM_UI.forEach(selector => {
      const el = document.querySelector(selector);
      if (!el || el.getClientRects().length === 0) return;
      const style = getComputedStyle(el);
      if (style.visibility === "hidden" || Number(style.opacity) === 0) return;
      const r = el.getBoundingClientRect();
      if (r.height > 0 && r.top < limit) {
        limit = r.top - SAFE_BOTTOM_GAP_PX;
      }
    });

    return limit;
  }


  /* Screen point -> point on the target's surface, in
     target units */
  function screenToTarget(px, py, scene, target, THREE) {

    const rect = scene.canvas.getBoundingClientRect();
    const ndc = new THREE.Vector2(
      ((px - rect.left) / rect.width) * 2 - 1,
      -((py - rect.top) / rect.height) * 2 + 1
    );

    const ray = new THREE.Raycaster();
    ray.setFromCamera(ndc, scene.camera);

    const matrix = target.object3D.matrixWorld;
    const normal = new THREE.Vector3(0, 0, 1)
      .transformDirection(matrix);
    const origin = new THREE.Vector3().setFromMatrixPosition(matrix);
    const plane = new THREE.Plane().setFromNormalAndCoplanarPoint(normal, origin);

    const hit = ray.ray.intersectPlane(plane, new THREE.Vector3());
    if (!hit) return null;

    return target.object3D.worldToLocal(hit);
  }


  function safeArea() {

    const scene = document.getElementById("mindarScene");
    const target = document.getElementById("vishnuTarget");

    if (
      !scene || !scene.camera || !scene.canvas ||
      !target || !target.object3D || !target.object3D.visible
    ) {
      return null;
    }

    const THREE = AFRAME.THREE;
    scene.camera.updateMatrixWorld();
    target.object3D.updateMatrixWorld();

    const left = SAFE_SIDE_PX;
    const right = window.innerWidth - SAFE_SIDE_PX;
    const top = SAFE_TOP_PX;
    const bottom = bottomLimitPx();

    if (bottom - top < 60) return null;

    const a = screenToTarget(left, top, scene, target, THREE);
    const b = screenToTarget(right, bottom, scene, target, THREE);

    if (!a || !b) return null;

    return {
      minX: Math.min(a.x, b.x), maxX: Math.max(a.x, b.x),
      minY: Math.min(a.y, b.y), maxY: Math.max(a.y, b.y)
    };
  }


  function onScreenShift(x, y) {

    const area = safeArea();

    /* When no part of the artifact is free (e.g. a story
       card fills the screen), hold the current nudge so
       the guide does not jump while the card is open */
    let want = area ? { x: 0, y: 0 } : { ...shiftNow };

    if (area && image) {

      const guideH = (TEST_MODE ? 0.9 : config().height);
      const guideW = guideH * (image.width / image.height);

      const minX = area.minX + guideW / 2, maxX = area.maxX - guideW / 2;
      const minY = area.minY, maxY = area.maxY - guideH;

      const cx = minX > maxX ? (area.minX + area.maxX) / 2
               : Math.min(Math.max(x, minX), maxX);
      const cy = minY > maxY ? area.minY
               : Math.min(Math.max(y, minY), maxY);

      want = { x: cx - x, y: cy - y };
    }

    /* Ease towards the needed shift, so tracking jitter
       does not make the guide twitch */
    shiftNow.x += (want.x - shiftNow.x) * 0.25;
    shiftNow.y += (want.y - shiftNow.y) * 0.25;

    if (Math.abs(shiftNow.x) < 1e-4) shiftNow.x = 0;
    if (Math.abs(shiftNow.y) < 1e-4) shiftNow.y = 0;

    return shiftNow;
  }


  function refresh() {

    if (!ready) {
      return;
    }

    try {
      draw(RekhPresence.get().hex);
    } catch (error) {
      lastError = "draw failed: " + error.message;
      renderMode = "direct";
    }

    const { plane } = entities();

    if (plane && plane.hasLoaded) {
      applyTexture();
    }
  }


  /* ---------------- Movement ---------------- */

  /* The path to a hotspot: climb to the stand point's
     height, then walk across, unless the hotspot lists
     its own via points */
  function pathTo(id) {

    const c = config();
    const stop = c.stops[id];

    if (!stop) return null;

    const from = feet ? { ...feet } : { ...c.home };
    const stand = stop.stand;

    const points = [from];

    if (Array.isArray(stop.via) && stop.via.length) {

      stop.via.forEach(p => points.push({ ...p }));

    } else if (Math.abs(from.y - stand.y) > 0.005) {

      /* Climb up or down first, then walk across */
      points.push({ x: from.x, y: stand.y });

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

    } else if (feet) {

      /* Gentle idle sway while standing */
      const dt = lastTime ? Math.min((now - lastTime) / 1000, 0.1) : 0;
      idlePhase += dt * 1.6;
      placeRig(
        feet.x, feet.y,
        reduceMotion ? 0 : Math.sin(idlePhase) * 0.025
      );

    }

    lastTime = now;

    if (journey || feet) {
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
      renderMode,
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
        const r = scene.canvas.getBoundingClientRect();
        const top = document.elementFromPoint(
          r.left + (v.x + 1) / 2 * r.width,
          r.top + (1 - v.y) / 2 * r.height
        );
        out.coveredBy = !top ? "-" :
          (top === scene.canvas ? "nothing" : (top.id || top.className || top.tagName));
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
      /* Could not read the image for drawing: still show
         the guide, loading the original image directly
         the way the hotspots are loaded */
      lastError = error.message;
      console.warn(error.message + " – showing the original image directly.");
      image = { width: 216, height: 453, naturalWidth: 0, naturalHeight: 0 };
      renderMode = "direct";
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
