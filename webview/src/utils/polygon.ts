import { ShapeUtils, Vector2, Vector3 } from "three";

/** Triangulate an ordered simple boundary on its dominant projection.
 * Keep the original 3D vertices for both the surface and its area.
 */
export function triangulatePolygon(points: Vector3[]): number[] {
    if (points.length < 3) return [];
    const origin = points[0];
    const local = points.map(p => p.clone().sub(origin));
    const normal = new Vector3();
    const cross = new Vector3();
    for (let i = 2; i < local.length; i++) {
        normal.add(cross.crossVectors(local[i - 1], local[i]));
    }
    const x = Math.abs(normal.x), y = Math.abs(normal.y), z = Math.abs(normal.z);
    if (Math.max(x, y, z) === 0) return [];
    const contour = local.map(p => x >= y && x >= z ? new Vector2(p.y, p.z)
        : y >= z ? new Vector2(p.z, p.x) : new Vector2(p.x, p.y));
    return ShapeUtils.triangulateShape(contour, []).flat();
}

export function surfaceArea(points: Vector3[], indices: number[]): number {
    const a = new Vector3(), b = new Vector3();
    let area = 0;
    for (let i = 0; i < indices.length; i += 3) {
        const origin = points[indices[i]];
        a.subVectors(points[indices[i + 1]], origin);
        b.subVectors(points[indices[i + 2]], origin);
        area += a.cross(b).length() / 2;
    }
    return area;
}
