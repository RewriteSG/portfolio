// This adapter owns its topology and morph strategy. A future asset adapter only
// needs to supply positions, triangle indices, bounds, and morphTo(amount).
// No file format or correspondence with this placeholder is required.
export function createPlaceholderMesh() {
  const subdivisions = 8;
  const sphere = [];
  const cube = [];
  const triangles = [];
  const faces = [
    [[1, 0, 0], [0, 1, 0], [0, 0, 1]],
    [[-1, 0, 0], [0, 0, 1], [0, 1, 0]],
    [[0, 1, 0], [0, 0, 1], [1, 0, 0]],
    [[0, -1, 0], [1, 0, 0], [0, 0, 1]],
    [[0, 0, 1], [1, 0, 0], [0, 1, 0]],
    [[0, 0, -1], [0, 1, 0], [1, 0, 0]],
  ];

  for (const [normal, u, v] of faces) {
    const offset = cube.length / 3;
    for (let row = 0; row <= subdivisions; row += 1) {
      for (let column = 0; column <= subdivisions; column += 1) {
        const s = 2 * column / subdivisions - 1;
        const t = 2 * row / subdivisions - 1;
        const point = normal.map((value, axis) => value + u[axis] * s + v[axis] * t);
        const length = Math.hypot(...point);
        cube.push(...point.map(value => value * 1.1));
        sphere.push(...point.map(value => value / length * 1.4));
        if (row < subdivisions && column < subdivisions) {
          const a = offset + row * (subdivisions + 1) + column;
          const b = a + 1;
          const c = a + subdivisions + 1;
          triangles.push(a, b, c, b, c + 1, c);
        }
      }
    }
  }

  const positions = new Float32Array(sphere);
  return {
    positions,
    indices: new Uint16Array(triangles),
    // Conservative bounds encompass every placeholder morph state.
    bounds: { min: [-1.4, -1.4, -1.4], max: [1.4, 1.4, 1.4] },
    morphTo(amount) {
      const value = Number.isFinite(amount) ? Math.max(0, Math.min(1, amount)) : 0;
      for (let index = 0; index < positions.length; index += 1) {
        positions[index] = sphere[index] + (cube[index] - sphere[index]) * value;
      }
      return positions;
    },
  };
}
