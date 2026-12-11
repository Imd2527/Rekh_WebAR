// Build the web model from the supplied USDZ (after converting its mesh and
// base-colour texture to GLB). Needs: npm i @gltf-transform/core@4
// @gltf-transform/functions@4 @gltf-transform/extensions@4 meshoptimizer sharp
// See docs/3D_MODEL_ASSESSMENT.md.
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { weld, simplify, normals, quantize, textureCompress, prune, dedup } from '@gltf-transform/functions';
import { MeshoptSimplifier } from 'meshoptimizer';
import sharp from 'sharp';
import fs from 'fs';
function smooth(){return (doc)=>{for(const m of doc.getRoot().listMeshes())for(const p of m.listPrimitives()){
 const pos=p.getAttribute('POSITION'),idx=p.getIndices(),n=pos.getCount(),P=pos.getArray(),I=idx.getArray(),N=new Float32Array(n*3);
 for(let t=0;t<I.length;t+=3){const a=I[t]*3,b=I[t+1]*3,c=I[t+2]*3;
  const ux=P[b]-P[a],uy=P[b+1]-P[a+1],uz=P[b+2]-P[a+2],vx=P[c]-P[a],vy=P[c+1]-P[a+1],vz=P[c+2]-P[a+2];
  const nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx; for(const k of [a,b,c]){N[k]+=nx;N[k+1]+=ny;N[k+2]+=nz;}}
 for(let i=0;i<n*3;i+=3){const l=Math.hypot(N[i],N[i+1],N[i+2])||1;N[i]/=l;N[i+1]/=l;N[i+2]/=l;}
 p.setAttribute('NORMAL',doc.createAccessor().setType('VEC3').setArray(N).setBuffer(pos.getBuffer()));}};}
const [,, input, output, ratio] = process.argv;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const doc = await io.read(input);
const root = doc.getRoot();
await MeshoptSimplifier.ready;
await doc.transform(weld(), simplify({ simplifier: MeshoptSimplifier, ratio: Number(ratio), error: 0.0008 }), smooth());
const mat = root.listMaterials()[0];
const nrm = doc.createTexture('normal').setImage(fs.readFileSync('../usdz/textures/ancient_vishnu_statue_3d_model_normal.JPEG')).setMimeType('image/jpeg').setURI('normal.jpg');
mat.setNormalTexture(nrm).setNormalScale(1).setRoughnessFactor(0.88).setMetallicFactor(0).setName('ai_approx_stone');
mat.getBaseColorTexture().setName('basecolor');
root.getAsset().generator = 'Rekh build from user-supplied USDZ (Tripo AI generation)';
await doc.transform(textureCompress({ encoder: sharp, targetFormat: 'jpeg', resize: [2048, 2048], quality: 82 }), quantize(), dedup(), prune());
await io.write(output, doc);
let t=0; for (const p of root.listMeshes()[0].listPrimitives()) t+=p.getIndices().getCount()/3;
console.log('tris', t, 'bytes', fs.statSync(output).size);
