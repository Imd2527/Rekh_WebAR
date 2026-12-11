/* =====================================================
   REKH — ARTIFACT AND STORY CONTENT

   Everything a visitor sees or hears for this artifact
   lives here, so new text, audio or video can be
   swapped in without touching the layout or logic.

   Each hotspot has its own story layer:
     title, subtitle, description (also the captions),
     audio  — narration file, played only from the player
     visual — { type: "image" | "video", src, poster }
              Videos are always muted and loop silently.

   To replace a video later, drop the new file into
   assets/videos/ and change its "src" (and "poster")
   below. Keep videos short (5–10 s), H.264 MP4, about
   480–720 px wide, without an audio track.
===================================================== */

window.RekhArtifact = {

  id: "shri-vishnu",

  name: "Shri Vishnu",

  origin: "South India, 17th Century A.D.",

  museum: "Raja Dinkar Kelkar Museum",

  thumbnail: "assets/images/Vishnu_Artifact.png",

  /* 3D model for the saved-artifact viewer.
     src: the model supplied for this project
       (ancient_vishnu_statue_3d_model.usdz, converted to
       GLB, simplified and compressed for phones).
     verified: false. It is an AI-generated approximation
       made from a photograph (Tripo), not a scan of the
       artifact. The viewer shows it with a disclosure note.
       Set to true only for a photogrammetry / scan model.
     reconstructedSrc: add a separate model here for the
       "Reconstructed" view. None exists yet, so that view
       stays disabled.
     points: information points in the model's own
       coordinates (1 unit = full height, y up, front +Z),
       placed on the model surface.
     See docs/3D_MODEL_ASSESSMENT.md. The unrelated
     visnu_lokesvara17mb.glb must not be used here. */
  model: {
    src: "assets/models/shri-vishnu-ai-approximation.glb",
    verified: false,
    note: "AI-generated approximation of the artifact, made from a photograph. Its shape is close to the original, but some details (the face, the object between the legs, the back) are invented and are not accurate.",
    reconstructedSrc: null,
    points: {
      hotspot1: [0, 0.775, 0.1],
      hotspot2: [0.13, 0.48, -0.006],
      hotspot3: [0.10, 0.93, -0.039]
    }
  },

  /* Warli guide in AR. Positions are in target units:
     the target image is 1 unit wide, centred on 0,
     x to the right, y up (top edge y = +0.636).
     Each position is where the guide's feet stand.

     The guide walks sideways and climbs up or down
     along the "rail" (a vertical line beside the
     artifact) to reach a hotspot's "stand" point.
     A hotspot can instead list its own "via" points to
     follow a custom path. */

  guide: {

    height: 0.28,

    /* Starts on the left of the deity, at mid height,
       away from the hotspots. On a phone the guide is
       also nudged so it always stays inside the part of
       the artifact that is visible on screen. */
    home: { x: -0.27, y: -0.16 },

    /* Travel speed in target units per second, and the
       longest a single journey may take */
    speed: 0.55,
    maxSeconds: 2.2,

    /* Where the guide's feet stand at each hotspot. The
       guide climbs up or down first, then walks across.
       Add "via: [{x, y}, ...]" to a stop for a custom
       path. */
    stops: {
      /* Left of the crown */
      hotspot1: { stand: { x: -0.14, y: 0.17 } },
      /* Beside the hand, on its left */
      hotspot2: { stand: { x: 0.12, y: -0.13 } },
      /* Right of the arch hotspot, on the arch */
      hotspot3: { stand: { x: 0.34, y: 0.28 } }
    }

  },


  /* The order here is the order stories are counted
     and listed. */

  hotspots: {

    hotspot1: {

      title: "THE CROWN & FACE",

      subtitle: "The divine presence of Vishnu",

      description:
        "The calm face and elaborate crown give Vishnu a composed, authoritative presence. In sacred sculpture, such details communicate the deity's divine and royal character.",

      audio: "assets/images/Audio1.mp3",

      visual: {
        type: "image",
        src: "assets/images/Artifact_GIF.gif",
        alt: "Close-up of the deity's face and crown"
      }

    },


    hotspot2: {

      title: "THE HAND & ITS SYMBOLISM",

      subtitle: "Symbols of power and protection",

      description:
        "The objects held in Vishnu's hands are symbols of his divine power. His attributes, traditionally including the conch and discus, represent the preservation of cosmic order and the protection of the universe.",

      audio: "assets/audio/Audio2_Hand.mp3",

      /* Sentence timing measured from the narration's pause
         at 3.9–4.3 s */
      captions: [
        { start: 0, text: "The objects held in Vishnu's hands are symbols of his divine power." },
        { start: 4.1, text: "His attributes, traditionally including the conch and discus, represent the preservation of cosmic order and the protection of the universe." }
      ],

      visual: {
        type: "video",
        src: "assets/videos/Story2_Hand.mp4",
        poster: "assets/videos/Story2_Hand_poster.jpg",
        alt: "Close-up of the deity's hands and the attributes they hold"
      }

    },


    hotspot3: {

      title: "THE ORNAMENTAL ARCH",

      subtitle: "Framing the divine figure",

      description:
        "The intricately carved arch surrounding Vishnu creates a sacred frame around the deity. Its layered patterns and decorative details draw attention towards the central figure, adding depth and grandeur to the sculpture.",

      audio: "assets/audio/Audio3_Arch.mp3",

      visual: {
        type: "video",
        src: "assets/videos/Story3_Arch.mp4",
        poster: "assets/videos/Story3_Arch_poster.jpg",
        alt: "Close-up of the carved arch and its patterns"
      }

    }

  }

};
