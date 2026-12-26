import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS); const d = await io.read('/home/claude/dragon-arena/../assets/agente.glb'); const r = d.getRoot();
console.log('materiais', r.listMaterials().map((m) => m.getName() + ' cor ' + m.getBaseColorFactor().map((x) => x.toFixed(2)).join(',') + (m.getBaseColorTexture() ? ' tex ' + m.getBaseColorTexture().getSize() : '')).join(' | '));
console.log('malhas', r.listMeshes().map((m) => m.getName() + ':' + m.listPrimitives().map((p) => p.getAttribute('POSITION').getCount() + (p.getMaterial() ? '/' + p.getMaterial().getName() : '')).join('+')).join(' | '));
console.log('ossos', r.listSkins().map((s) => s.listJoints().map((j) => j.getName()).join(',')).join(' || '));
console.log('anim', r.listAnimations().map((a) => a.getName()).join(','));
const pos = r.listMeshes()[0].listPrimitives()[0].getAttribute('POSITION'); let mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9]; for (let i = 0; i < pos.getCount(); i++) { const p = pos.getElement(i, []); for (let k = 0; k < 3; k++) { mn[k] = Math.min(mn[k], p[k]); mx[k] = Math.max(mx[k], p[k]); } } console.log('caixa', mn.map((x) => x.toFixed(2)), mx.map((x) => x.toFixed(2)));
