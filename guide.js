/* =====================================================
   WARLI GUIDE IN AR

   Shows the visitor's Warli guide beside the tracked
   artifact. The guide is the original illustration
   (assets/images/WarliGuide.png); the colour chosen on
   "Choose Your Presence" is drawn as a glow around its
   outline, exactly as on that screen.

   The guide is an A-Frame plane inside the MindAR
   target (#vishnuTarget), so it is anchored to the
   artifact: MindAR shows it when the artifact is found
   and hides it when the artifact is lost.
===================================================== */

const RekhGuide = (() => {

  /* Where the guide stands, as a point on the target
     image (u: 0 left to 1 right, v: 0 top to 1 bottom).
     Beside the deity, in the space between the figure
     and the right-hand pillar, as in the UI design. */
  const PLACEMENT = {
    u: 0.86,
    footV: 0.72,
    height: 0.24,          /* target units (target is 1 wide) */
    surfaceOffset: 0.04    /* just in front of the image */
  };

  /* Target image size, used to turn u/v into AR units */
  const TARGET_IMAGE = { width: 584, height: 743 };

  const IMAGE_SRC = "assets/images/WarliGuide.png";

  /* Space around the figure for the glow, in pixels of
     the source image */
  const GLOW_PAD = 28;

  let image = null;
  let canvas = null;
  let ready = false;


  function loadImage() {

    return new Promise((resolve, reject) => {

      const img = new Image();

      img.onload = () => resolve(img);
      img.onerror = () =>
        reject(new Error("Warli guide image failed to load: " + IMAGE_SRC));

      img.src = IMAGE_SRC;

    });
  }


  /* Draw the guide with a glow in the given colour:
     several blurred passes for the glow, then the
     untouched illustration on top. */
  function draw(colourHex) {

    const ctx = canvas.getContext("2d");

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    ctx.save();
    ctx.shadowColor = colourHex;

    /* Tight passes for a clear coloured outline, wider
       ones for the soft halo, matching the presence
       screen's glow */
    [2, 2, 5, 5, 10, 18].forEach(blur => {
      ctx.shadowBlur = blur;
      ctx.drawImage(image, GLOW_PAD, GLOW_PAD);
    });

    ctx.restore();

    ctx.drawImage(image, GLOW_PAD, GLOW_PAD);
  }


  function applyToEntity() {

    const entity = document.getElementById("warliGuideAR");

    if (!entity || !canvas) {
      return;
    }

    const aspect = canvas.width / canvas.height;
    const height = PLACEMENT.height * (canvas.height / image.height);
    const width = height * aspect;

    const imageAspect = TARGET_IMAGE.height / TARGET_IMAGE.width;

    /* Centre of the plane, in target units */
    const x = PLACEMENT.u - 0.5;
    const footY = (0.5 - PLACEMENT.footV) * imageAspect;
    const padY = (GLOW_PAD / image.height) * PLACEMENT.height;
    const y = footY + height / 2 - padY;

    entity.setAttribute("width", width);
    entity.setAttribute("height", height);
    entity.setAttribute("position", `${x} ${y} ${PLACEMENT.surfaceOffset}`);

    const mesh = entity.getObject3D("mesh");

    if (mesh && mesh.material) {

      const THREE = AFRAME.THREE;

      if (!mesh.material.map || mesh.material.map.image !== canvas) {

        const texture = new THREE.CanvasTexture(canvas);

        if ("colorSpace" in texture) {
          texture.colorSpace = THREE.SRGBColorSpace;
        }

        mesh.material.map = texture;
        mesh.material.needsUpdate = true;

      } else {

        mesh.material.map.needsUpdate = true;

      }

      mesh.renderOrder = 20;
    }

    entity.setAttribute("visible", true);
  }


  function refresh() {

    if (!ready) {
      return;
    }

    draw(RekhPresence.get().hex);
    applyToEntity();
  }


  async function init() {

    try {
      image = await loadImage();
    } catch (error) {
      console.error(error.message);
      return;
    }

    canvas = document.createElement("canvas");
    canvas.width = image.width + GLOW_PAD * 2;
    canvas.height = image.height + GLOW_PAD * 2;

    ready = true;


    const entity = document.getElementById("warliGuideAR");

    if (!entity) {
      console.error("Warli guide entity not found");
      return;
    }

    /* The plane's mesh exists once A-Frame has set the
       entity up. */
    if (entity.hasLoaded) {
      refresh();
    } else {
      entity.addEventListener("loaded", refresh, { once: true });
    }

    /* Keep the AR guide in step with the chosen colour */
    RekhPresence.onChange(refresh);
  }


  document.addEventListener("DOMContentLoaded", init);


  return {
    refresh,
    get isReady() {
      return ready;
    }
  };

})();
