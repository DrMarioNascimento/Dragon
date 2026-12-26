// exporta posição, UV e índices do personagem para o gerador da roupa tática
import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions'; import fs from 'node:fs';
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS); const d = await io.read('../assets/agente.glb'); const pr = d.getRoot().listMeshes()[0].listPrimitives()[0];
const P = pr.getAttribute('POSITION').getArray(), U = pr.getAttribute('TEXCOORD_0').getArray(), I = pr.getIndices().getArray();
fs.writeFileSync('debug/malha.json', JSON.stringify({ P: Array.from(P), U: Array.from(U), I: Array.from(I) }));
const sk = d.getRoot().listSkins()[0]; const out = {}; for (const j of sk.listJoints()) { const w = j.getWorldTranslation(); out[j.getName()] = w.map((x) => +x.toFixed(3)); } console.log(JSON.stringify(out)); console.log('verts', P.length / 3, 'tris', I.length / 3, 'escala do nó raiz', d.getRoot().listNodes().slice(0, 3).map((n) => n.getName() + ':' + n.getScale().map((x) => x.toFixed(3)).join(',')).join(' | '));
