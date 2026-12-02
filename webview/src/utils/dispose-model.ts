import type { BufferGeometry, Material, Object3D, Texture } from "three";

function resources(root: Object3D) {
    const result = new Set<BufferGeometry | Material | Texture>();
    root.traverse(node => {
        const mesh = node as Object3D & { geometry?: BufferGeometry; material?: Material | Material[] };
        if (mesh.geometry) result.add(mesh.geometry);
        if (!mesh.material) return;
        const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        for (const material of materials) {
            if (result.has(material)) continue;
            result.add(material);
            for (const value of Object.values(material)) {
                if (value?.isTexture) result.add(value);
            }
        }
    });
    return result;
}

/** Release GPU allocations. Cached CPU templates can upload again when reused. */
export function disposeReplacedModel(old: Object3D, next: Object3D) {
    const retained = resources(next);
    for (const resource of resources(old)) {
        if (!retained.has(resource)) resource.dispose();
    }
}
