const assert = require('node:assert/strict');
const { test } = require('node:test');

test('concave area follows the filled surface across rotation, scale and winding', async () => {
    const { Vector3 } = await import('three');
    const { triangulatePolygon, surfaceArea } = await import('../webview/src/utils/polygon.ts');
    // U shape of area 9 - 2. A fan from the first vertex crosses the notch.
    const outline = [[0, 0], [3, 0], [3, 3], [2, 3], [2, 1], [1, 1], [1, 3], [0, 3]];
    for (const scale of [0.001, 1, 1000]) {
        const points = outline.map(([x, y]) => new Vector3(x, y, 0).multiplyScalar(scale)
            .applyAxisAngle(new Vector3(1, 2, 3).normalize(), 1.8).addScalar(100));
        for (const boundary of [points, points.slice().reverse(), [...points, points[0]]]) {
            const triangles = triangulatePolygon(boundary);
            assert.equal(triangles.length, 18);
            assert.ok(Math.abs(surfaceArea(boundary, triangles) / scale ** 2 - 7) < 1e-9);
        }
    }
    for (const points of [[], [new Vector3()], [0, 1, 1, 2].map(x => new Vector3(x, 0, 0))]) {
        assert.equal(surfaceArea(points, triangulatePolygon(points)), 0);
    }
});
