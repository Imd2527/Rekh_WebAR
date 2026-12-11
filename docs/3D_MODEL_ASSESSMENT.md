# 3D model assessment: Shri Vishnu (Raja Dinkar Kelkar Museum)

![Photo of the artifact, the supplied model's front view and close-ups, then the model from the front, right side, back and left side](images/model_assessment.jpg)

## Assets checked

| File | What it is | Usable as the artifact? |
|---|---|---|
| `assets/images/visnu_lokesvara17mb.glb` (and a duplicate at the repository root) | A scan of a **different sculpture** (Vishnu Lokesvara). Its rear surface is incomplete. | **No.** |
| `ancient_vishnu_statue_3d_model.usdz` (uploaded, 17 MB; not added to the repository) | An **AI-generated** model. The file is named `tripo_convert_…usdc`, the output of the Tripo image-to-3D service. It has 206,774 vertices, 413,544 triangles and 4096² PBR textures. | **No, not as the real artifact.** See below. |

## Findings on the AI-generated model

The model was generated from a photograph of this artifact. Its overall layout matches the photo: the arched stele, the two side pillars, the standing four-armed deity, the two small attendant figures and the plinth. It is **not a measured scan**. These parts differ from the real object:

- **Invented objects.** A vertical sword- or club-like object stands between the legs, with a horizontal bar near the feet. Neither is in the stone. In the photograph that area is the lower garment and its looped sash.
- **Lost detail.** The face is smooth and featureless, and the granular stone texture and the crown's carving are simplified away.
- **Invented back and sides.** The back is a flat, plain slab, and the side depth and the figure's projection are guesses. They have never been photographed.
- **Wrong colour.** The bluish-grey wall behind the artifact in the photo is baked into the stone colour.
- **Unreliable attributes.** The objects in the hands cannot be checked against the eroded originals.

Showing this model as "the artifact" would misrepresent it. Its "reconstruction" also cannot be separated from its errors, so it is not a sound base for an "Original / Reconstructed" comparison.

## What is needed to complete the viewer

1. **A measured 3D capture of the real artifact.** Any one of these will do:
   - **Photogrammetry:** 80–200 sharp, evenly lit photos taken all around the object, including the top and as much of the back and sides as the display allows. Process them with RealityCapture, Metashape, Polycam or a similar tool.
   - **A LiDAR or structured-light scan**, for example from the museum, a university lab, or a phone with LiDAR for a first pass.
   - **An existing museum scan.** Ask Raja Dinkar Kelkar Museum whether one exists, and whether it may be used.

   Deliver it as **GLB**, about 100–200k triangles, with a 2048² base-colour texture. Draco or Meshopt compression is fine. Keep it under 15 MB. Use real-world scale with Y up and the front of the artifact facing +Z.

2. **Notes on what could not be captured.** For example, if the back is against a wall, note that it was not captured. It should then be shown as uncaptured, not invented.

3. **References for the reconstruction.** These are needed before any restored version is modelled:
   - The museum's catalogue entry: accession number, material, dating and any condition report.
   - Comparable, well-documented South Indian sthanaka (standing) Vishnu stelae of a similar period, with their published sources.
   - A short note from a specialist or curator on what the damaged attributes (in the upper hands) most likely were.

   The reconstruction should then be modelled as **separate pieces** on top of the scan, so the viewer can show them as interpretive. They will appear in a distinct colour, with a label and a "speculative" note.

## What is built now

- My Museum Journey → **Revisit** opens the dedicated viewer directly. It never uses the camera or AR.
- The viewer shows a photograph of the artifact with a clear **"3D model in preparation"** note.
- The view controls (Front, Side, Back, Reset, Original / Reconstructed) are in place but disabled.
- The saved journey details and all three stories (with their audio and video) are available.
- When a verified model is ready, set `model: { src, verified: true }` in `stories.js`.
