# Reconstruction candidate: `visnu-lokesvara.zip`

**Status: assessed; not integrated.** This is waiting for the project owner's review. Nothing in the app has been changed for it.

![Left to right: photograph of the Shri Vishnu artifact; the current model; the supplied OBJ from the front, three-quarter and back; the visnu_lokesvara17mb.glb already in the repository](images/reconstruction_candidate_compare.jpg)

## What the package contains

| Path inside the ZIP | Size | Notes |
|---|---|---|
| `source/visnu loke-1.zip` | 38,270,697 bytes | Nested ZIP. |
| ↳ `visnu loke.obj` | 60,217,759 bytes | Header: "320464 vertices, 561417 faces". It has normals and UVs and a single material. |
| ↳ `visnu loke.mtl` | 144 bytes | Material `Material_0`, `map_Kd visnu loke01.jpg`. |
| ↳ `visnu loke01.jpg` | 20,094,399 bytes | 8192 × 8192 RGB. |
| `textures/visnu loke01.jpeg` | 24,116,740 bytes | 8192 × 8192 RGB. Same image, re-encoded (different checksum). |

The files are dated May 2017 (inner) and March 2023 (outer).

## Inspection

- **Loading:** the OBJ loads with its MTL and texture. The UVs map correctly, and the texture renders as black stone.
- **Size and orientation:** the model is 11.6 × 14.2 × 33.6 units, with Z up. It was rendered from the front, three-quarter view, side and back.
- **Completeness:** the front is a detailed scan. The back has **large holes** and stretched, smeared texture. This is typical of a photogrammetry capture of an object standing against a wall.

## It is the same scan as `visnu_lokesvara17mb.glb`

The repository already holds `visnu_lokesvara17mb.glb`. That file's metadata names it "Visnu Lokesvara" by Geoffrey Marchal on Sketchfab, licensed CC-BY-NC-SA-4.0. The new OBJ matches it:

- The same number of faces: **561,417** in both.
- The same height: 33.6 units.
- The same sculpture, carving for carving, as the renders show.
- The only differences are orientation and file format.

## Comparison with the Shri Vishnu artifact

| | Shri Vishnu (photograph) | Supplied OBJ |
|---|---|---|
| Proportions (height ÷ width) | about 1.7, a broad stele | about 2.4, a tall, narrow stele |
| Stone | coarse, porous brown-grey stone | smooth, dark grey-black stone |
| Arch | a plain rounded arch with spiral scroll carving at the top | a pointed top crowded with small seated figures |
| Side frames | two plain pillars with horizontal mouldings | columns of small figures in niches |
| Central figure | eroded; a tall conical crown with a large plain halo behind the head | crisp; a tall cylindrical crown, an oval halo and detailed jewellery |
| Attendants | two small figures beside the legs, partly broken | several attendants, plus a lotus pedestal with small kneeling figures |
| Base | a plain plinth | a carved, multi-tier lotus pedestal with figures |

These are not "restored" versions of broken parts of the Shri Vishnu. They are a **different sculpture**, of a different composition and style. Nearly every element differs, including those that survive intact on the Shri Vishnu: the arch outline, the pillars, the plinth and the halo. So no part of this model can be identified as a reconstruction of a missing or damaged part of our artifact.

## Conclusion

**It is not suitable for the Reconstructed Artifact view.** Using it would show visitors another museum object as "our artifact restored". Its back is also incomplete. The CC-BY-NC-SA licence would require attribution and non-commercial use.

Because no reconstructed portions can be identified, the glowing-outline treatment has not been built. Nothing should be highlighted as "reconstructed" on this model.

## What a reconstruction needs

- **A base model of the Shri Vishnu itself.** This can be the current AI approximation. A photogrammetry capture of the real object would be better.
- **Evidence for what is missing:**
  - the museum's catalogue entry and condition report (accession number, dating);
  - photographs of the damaged areas;
  - comparable, documented South Indian standing Vishnu stelae of the same period;
  - a curator's or specialist's note on what the eroded parts (the upper hands' attributes, the attendants, the face) most likely were.
- **A reconstruction model made from that evidence**, with the restored parts as **separate meshes** (or a vertex-colour or texture mask). The viewer can then outline exactly those parts in gold, without guessing from geometric differences.

The supplied files are kept outside the repository, unchanged. The OBJ alone is 60 MB, and nothing in the app uses it.
