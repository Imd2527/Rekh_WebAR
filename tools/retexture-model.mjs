// Usage: node tools/retexture-model.mjs <in.glb> <out.glb> <basecolor.jpg> <roughness.png> 2048 1
// Needs the same npm packages as build-model.mjs. See docs/3D_MODEL_ASSESSMENT.md.
// Replace the base colour of the current GLB and add the source roughness map. Geometry and UVs untouched.
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { textureCompress } from '@gltf-transform/functions';
import sharp from 'sharp'; import fs from 'fs';
const [,, input, output, base, rough, size, normalScale] = process.argv;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const doc = await io.read(input);
const mat = doc.getRoot().listMaterials()[0];
mat.getBaseColorTexture().setImage(fs.readFileSync(base)).setMimeType('image/jpeg');
// glTF metallicRoughness: G = roughness, B = metallic (0). Source roughness (avg 0.67, semi-gloss)
// is remapped to 0.80-1.00 so the stone reads matte while keeping its variation.
const L = await sharp(rough).greyscale().resize(1024,1024).raw().toBuffer();
const rgb = Buffer.alloc(1024*1024*3); for (let i=0;i<L.length;i++){ rgb[i*3]=255; rgb[i*3+1]=Math.round(204+L[i]*0.2); rgb[i*3+2]=0; }
const mr = await sharp(rgb,{raw:{width:1024,height:1024,channels:3}}).jpeg({quality:88}).toBuffer();
const t = doc.createTexture('roughness').setImage(mr).setMimeType('image/jpeg');
mat.setMetallicRoughnessTexture(t).setRoughnessFactor(1).setMetallicFactor(0).setNormalScale(Number(normalScale||1));
await doc.transform(textureCompress({ encoder: sharp, targetFormat: 'jpeg', resize: [Number(size), Number(size)], quality: 85 }));
await io.write(output, doc);
console.log('bytes', fs.statSync(output).size);
