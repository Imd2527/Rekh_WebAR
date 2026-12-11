/* =====================================================
   REKH — 3D ARTIFACT VIEWER CONTROLS

   Renders the artifact model in the saved-artifact
   viewer, with direct manipulation as the main way to
   look at it:

   - Drag (one finger / left mouse): rotate freely,
     360° around and up/down to see the top and bottom.
   - Pinch (two fingers) / mouse wheel: zoom, with limits.
   - Two-finger drag / right mouse or Shift + drag: pan,
     without rotating.
   - Reset / Front / Side / Back: secondary controls.
   - Information points follow the model; tapping one
     opens its story and never rotates the model.

   Only runs when RekhArtifact.model is set to a
   verified model of this artifact (stories.js). Uses
   the three.js bundled with A-Frame.
===================================================== */

const RekhModelViewer = (() => {

  const ROTATE_SPEED = 0.0085;   /* radians per pixel */
  const DAMPING = 0.12;           /* 0..1, higher = snappier */
  const MIN_POLAR = 0.12;         /* keep away from straight down/up */
  const MAX_POLAR = Math.PI - 0.12;
  const DEFAULT_POLAR = Math.PI / 2 - 0.06;

  let THREE = null;
  let stage = null, canvas = null, renderer = null, scene = null, camera = null;
  let pointsLayer = null;
  let keyLight = null;
  const KEY_OFFSET = [-0.55, 0.75, 0.35];  /* in view space: left, up, towards viewer */
  let models = { original: null, reconstructed: null };
  let current = "original";
  let modelConfig = null;
  let radius = 1, centre = null;
  let running = false, rafId = 0;

  /* Camera orbit: where we are and where we are heading */
  const now = { theta: 0, phi: DEFAULT_POLAR, dist: 3, tx: 0, ty: 0, tz: 0 };
  const goal = { ...now };
  let limits = { minDist: 1, maxDist: 5, pan: 0.6 };

  const pointers = new Map();
  let pinchStart = null;
  let panMode = false;
  let activePoint = null;


  /* ---------------- Set-up ---------------- */

  function mount(stageEl, config) {

    THREE = (window.AFRAME && AFRAME.THREE) || window.THREE;

    if (!THREE || !THREE.GLTFLoader) {
      return Promise.reject(new Error("three.js GLTFLoader not available"));
    }

    unmount();

    stage = stageEl;
    modelConfig = config;

    canvas = document.createElement("canvas");
    canvas.className = "viewer-canvas";
    canvas.setAttribute("aria-label",
      "3D model of the artifact. Drag to rotate, pinch or scroll to zoom, " +
      "two fingers or right-drag to move it.");
    canvas.setAttribute("role", "img");
    stage.appendChild(canvas);

    pointsLayer = document.createElement("div");
    pointsLayer.className = "viewer-points";
    stage.appendChild(pointsLayer);

    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    if ("outputColorSpace" in renderer) renderer.outputColorSpace = THREE.SRGBColorSpace;

    scene = new THREE.Scene();

    /* Museum-style lighting: a soft fill plus a warm key
       light that stays above and to the left of the
       visitor's viewpoint, so the carved relief always
       casts readable shading, whichever way the model is
       turned. */
    scene.add(new THREE.HemisphereLight(0xfff1e0, 0x2a1a0c, 0.85));
    keyLight = new THREE.DirectionalLight(0xffe9cf, 2.3);
    scene.add(keyLight);
    scene.add(keyLight.target);
    const rim = new THREE.DirectionalLight(0xd8c85e, 0.35);
    rim.position.set(2, 1, -2);
    scene.add(rim);

    camera = new THREE.PerspectiveCamera(30, 1, 0.01, 100);

    attachInput();
    window.addEventListener("resize", resize);

    return loadModel(config.src).then(root => {

      models.original = root;
      scene.add(root);

      fitToModel(root);
      buildPoints(config.points || {});

      if (config.reconstructedSrc) {
        loadModel(config.reconstructedSrc).then(rec => {
          rec.visible = false;
          models.reconstructed = rec;
          scene.add(rec);
          document.dispatchEvent(new CustomEvent("rekh:reconstructed-ready"));
        }).catch(err => console.warn("Reconstructed model failed:", err));
      }

      resize();
      reset(true);
      start();
    });
  }


  function loadModel(src) {
    return new Promise((resolve, reject) => {
      const loader = new THREE.GLTFLoader();
      loader.load(src, gltf => resolve(gltf.scene), undefined, reject);
    });
  }


  /* Centre the model and set zoom limits from its size */
  function fitToModel(root) {

    const box = new THREE.Box3().setFromObject(root);
    const sphere = box.getBoundingSphere(new THREE.Sphere());

    centre = sphere.center.clone();
    radius = sphere.radius || 1;

    const fit = radius / Math.sin(THREE.MathUtils.degToRad(camera.fov / 2));

    limits = {
      minDist: fit * 0.35,
      maxDist: fit * 1.8,
      defaultDist: fit * 1.05,
      pan: radius * 0.7
    };

    camera.near = radius / 100;
    camera.far = radius * 100;
    camera.updateProjectionMatrix();
  }


  function unmount() {

    stop();
    detachInput();
    window.removeEventListener("resize", resize);

    if (renderer) renderer.dispose();
    if (canvas && canvas.parentElement) canvas.parentElement.removeChild(canvas);
    if (pointsLayer && pointsLayer.parentElement) pointsLayer.parentElement.removeChild(pointsLayer);

    renderer = scene = camera = canvas = pointsLayer = keyLight = null;
    models = { original: null, reconstructed: null };
    current = "original";
    activePoint = null;
    pointers.clear();
  }


  function resize() {
    if (!renderer || !stage) return;
    const w = stage.clientWidth, h = stage.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }


  /* ---------------- Input ---------------- */

  function attachInput() {
    canvas.addEventListener("pointerdown", onDown);
    canvas.addEventListener("pointermove", onMove);
    canvas.addEventListener("pointerup", onUp);
    canvas.addEventListener("pointercancel", onUp);
    canvas.addEventListener("lostpointercapture", onUp);
    canvas.addEventListener("wheel", onWheel, { passive: false });
    canvas.addEventListener("contextmenu", e => e.preventDefault());
  }

  function detachInput() {
    if (!canvas) return;
    canvas.removeEventListener("pointerdown", onDown);
    canvas.removeEventListener("pointermove", onMove);
    canvas.removeEventListener("pointerup", onUp);
    canvas.removeEventListener("pointercancel", onUp);
    canvas.removeEventListener("lostpointercapture", onUp);
    canvas.removeEventListener("wheel", onWheel);
  }

  function onDown(e) {
    e.preventDefault();
    canvas.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    panMode = e.button === 2 || e.shiftKey || e.ctrlKey || e.metaKey;
    if (pointers.size === 2) pinchStart = pinchInfo();
    canvas.classList.add("dragging");
  }

  function onMove(e) {

    const prev = pointers.get(e.pointerId);
    if (!prev) return;
    e.preventDefault();

    const p = { x: e.clientX, y: e.clientY };

    if (pointers.size === 1) {

      const dx = p.x - prev.x, dy = p.y - prev.y;

      if (panMode) {
        pan(dx, dy);
      } else {
        goal.theta -= dx * ROTATE_SPEED;
        goal.phi = clamp(goal.phi - dy * ROTATE_SPEED, MIN_POLAR, MAX_POLAR);
      }

      pointers.set(e.pointerId, p);

    } else if (pointers.size === 2) {

      pointers.set(e.pointerId, p);

      const info = pinchInfo();
      if (pinchStart) {
        /* Pinch: zoom by the change in finger spread */
        const scale = pinchStart.spread / Math.max(info.spread, 1);
        goal.dist = clamp(goal.dist * scale, limits.minDist, limits.maxDist);
        /* Two-finger drag: pan */
        pan(info.mid.x - pinchStart.mid.x, info.mid.y - pinchStart.mid.y);
      }
      pinchStart = info;
    }
  }

  function onUp(e) {
    pointers.delete(e.pointerId);
    pinchStart = pointers.size === 2 ? pinchInfo() : null;
    if (pointers.size === 0) {
      panMode = false;
      if (canvas) canvas.classList.remove("dragging");
    }
  }

  function onWheel(e) {
    e.preventDefault();
    const factor = Math.exp(e.deltaY * 0.0015);
    goal.dist = clamp(goal.dist * factor, limits.minDist, limits.maxDist);
  }

  function pinchInfo() {
    const [a, b] = [...pointers.values()];
    return {
      spread: Math.hypot(a.x - b.x, a.y - b.y),
      mid: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }
    };
  }

  /* Move the look-at point in the screen plane */
  function pan(dx, dy) {

    const h = stage.clientHeight || 1;
    const worldPerPx =
      2 * goal.dist * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) / h;

    const right = new THREE.Vector3(Math.cos(goal.theta), 0, -Math.sin(goal.theta));
    const up = new THREE.Vector3(0, 1, 0);

    const t = new THREE.Vector3(goal.tx, goal.ty, goal.tz)
      .addScaledVector(right, -dx * worldPerPx)
      .addScaledVector(up, dy * worldPerPx);

    /* Keep the model on screen */
    const off = t.clone().sub(centre);
    if (off.length() > limits.pan) off.setLength(limits.pan);
    t.copy(centre).add(off);

    goal.tx = t.x; goal.ty = t.y; goal.tz = t.z;
  }


  /* ---------------- Views ---------------- */

  function setView(name) {
    /* Turn the shortest way to the requested side */
    const targets = { front: 0, side: Math.PI / 2, back: Math.PI };
    if (!(name in targets)) return;
    const base = targets[name];
    const turns = Math.round((goal.theta - base) / (2 * Math.PI));
    goal.theta = base + turns * 2 * Math.PI;
    goal.phi = DEFAULT_POLAR;
  }

  function reset(instant) {
    const turns = Math.round(goal.theta / (2 * Math.PI));
    goal.theta = turns * 2 * Math.PI;
    goal.phi = DEFAULT_POLAR;
    goal.dist = limits.defaultDist || goal.dist;
    if (centre) { goal.tx = centre.x; goal.ty = centre.y; goal.tz = centre.z; }
    if (instant) Object.assign(now, goal);
  }

  function setVersion(name) {
    if (name === "reconstructed" && !models.reconstructed) return false;
    current = name;
    if (models.original) models.original.visible = name === "original";
    if (models.reconstructed) models.reconstructed.visible = name === "reconstructed";
    return true;
  }


  /* ---------------- Information points ---------------- */

  const pointList = [];

  function buildPoints(points) {

    pointList.length = 0;
    pointsLayer.textContent = "";

    const stories = (window.RekhArtifact && RekhArtifact.hotspots) || {};

    Object.keys(points).forEach((id, index) => {

      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "viewer-point";
      btn.dataset.hotspot = id;
      btn.textContent = String(index + 1);
      btn.setAttribute(
        "aria-label",
        "Open story: " + (stories[id] ? stories[id].title : id)
      );

      /* A tap on a point opens its story. A drag that
         starts on a point turns the model instead: once the
         finger moves more than 8px, the canvas takes over
         the pointer, and the click is ignored. */
      let start = null, dragged = false;
      btn.addEventListener("pointerdown", e => {
        e.stopPropagation();
        start = { x: e.clientX, y: e.clientY, id: e.pointerId };
        dragged = false;
      });
      btn.addEventListener("pointermove", e => {
        if (!start || dragged || e.pointerId !== start.id || !canvas) return;
        if (Math.hypot(e.clientX - start.x, e.clientY - start.y) < 8) return;
        dragged = true;
        try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* pointer gone */ }
        pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
        canvas.classList.add("dragging");
      });
      const endPress = () => { start = null; };
      btn.addEventListener("pointerup", endPress);
      btn.addEventListener("pointercancel", endPress);
      btn.addEventListener("click", e => {
        e.stopPropagation();
        if (dragged) { dragged = false; return; }
        highlight(id);
        if (window.RekhViewer && RekhViewer.openStory) RekhViewer.openStory(id);
      });

      pointsLayer.appendChild(btn);

      const pos = new THREE.Vector3().fromArray(points[id]);
      pointList.push({ id, pos, btn });
    });
  }

  function highlight(id) {
    activePoint = id;
    pointList.forEach(p => p.btn.classList.toggle("active", p.id === id));
  }

  const raycaster = { obj: null };
  let lastOcclusionCheck = 0;

  function updatePoints() {

    if (!pointList.length) return;

    /* The occlusion test raycasts the full mesh, so it
       runs at most every 120 ms; positions update every
       frame. */
    const now = performance.now();
    const checkOcclusion = now - lastOcclusionCheck > 120;
    if (checkOcclusion) lastOcclusionCheck = now;

    const w = stage.clientWidth, h = stage.clientHeight;
    const model = models[current] || models.original;
    if (!raycaster.obj) raycaster.obj = new THREE.Raycaster();

    pointList.forEach(p => {

      const world = p.pos.clone();
      const v = world.clone().project(camera);
      const inFront = v.z < 1 && Math.abs(v.x) <= 1.05 && Math.abs(v.y) <= 1.05;

      /* Hidden when the model is in front of the point */
      let visible = inFront && (checkOcclusion || p.visible !== false);
      if (visible && model && checkOcclusion) {
        const dir = world.clone().sub(camera.position);
        const dist = dir.length();
        raycaster.obj.set(camera.position, dir.normalize());
        const hit = raycaster.obj.intersectObject(model, true)[0];
        if (hit && hit.distance < dist - radius * 0.04) visible = false;
      }

      p.btn.style.transform =
        "translate(" + ((v.x + 1) / 2 * w) + "px," + ((1 - v.y) / 2 * h) + "px) translate(-50%,-50%)";
      p.visible = visible;
      p.btn.classList.toggle("hidden", !visible);
      p.btn.tabIndex = visible ? 0 : -1;
    });
  }


  /* ---------------- Render loop ---------------- */

  let lastFrame = 0;

  function frame() {

    rafId = 0;
    if (!running || !renderer) return;

    /* Ease towards the goal for smooth, natural motion.
       Time-based, so a slow phone (low frame rate) reaches
       the goal in the same time as a fast one. */
    const t = performance.now();
    const steps = Math.min((t - (lastFrame || t - 16.7)) / 16.7, 6);
    lastFrame = t;
    const k = a => 1 - Math.pow(1 - DAMPING * a, steps);
    now.theta += (goal.theta - now.theta) * k(1.6);
    now.phi += (goal.phi - now.phi) * k(1.6);
    now.dist += (goal.dist - now.dist) * k(1.4);
    now.tx += (goal.tx - now.tx) * k(1.6);
    now.ty += (goal.ty - now.ty) * k(1.6);
    now.tz += (goal.tz - now.tz) * k(1.6);

    const sinPhi = Math.sin(now.phi);
    camera.position.set(
      now.tx + now.dist * sinPhi * Math.sin(now.theta),
      now.ty + now.dist * Math.cos(now.phi),
      now.tz + now.dist * sinPhi * Math.cos(now.theta)
    );
    camera.lookAt(now.tx, now.ty, now.tz);

    if (keyLight) {
      const o = new THREE.Vector3().fromArray(KEY_OFFSET)
        .multiplyScalar(now.dist).applyQuaternion(camera.quaternion);
      keyLight.position.copy(camera.position).add(o);
      keyLight.target.position.set(now.tx, now.ty, now.tz);
    }

    renderer.render(scene, camera);
    updatePoints();

    rafId = requestAnimationFrame(frame);
  }

  function start() {
    if (running) return;
    running = true;
    lastFrame = 0;
    rafId = requestAnimationFrame(frame);
  }

  function stop() {
    running = false;
    if (rafId) cancelAnimationFrame(rafId);
    rafId = 0;
  }

  function clamp(v, a, b) {
    return Math.min(Math.max(v, a), b);
  }


  return {
    mount,
    unmount,
    reset: () => reset(false),
    setView,
    setVersion,
    highlight,
    hasReconstructed: () => !!models.reconstructed,
    /* For tests and debugging */
    state: () => ({
      theta: now.theta, phi: now.phi, dist: now.dist,
      target: [now.tx, now.ty, now.tz],
      goal: { ...goal }, limits: { ...limits },
      centre: centre ? centre.toArray() : null,
      mounted: !!renderer, version: current
    })
  };

})();
