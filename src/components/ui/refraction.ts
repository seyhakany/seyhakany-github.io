/**
 * Draws the displacement map for a sheet of glass: neutral in the middle, bending
 * inwards along a rounded edge. Red moves pixels sideways, green moves them vertically.
 */
export function createRefractionMap(width: number, height: number, radius: number, bezel: number) {
  // Half resolution is enough, because the map is smooth.
  const scale = 0.5;
  const columns = Math.max(1, Math.round(width * scale));
  const rows = Math.max(1, Math.round(height * scale));
  const canvas = document.createElement("canvas");
  canvas.width = columns;
  canvas.height = rows;
  const context = canvas.getContext("2d");
  if (!context) return null;

  const image = context.createImageData(columns, rows);
  for (let row = 0; row < rows; row += 1) {
    for (let column = 0; column < columns; column += 1) {
      const { x, y } = bendAt((column + 0.5) / scale, (row + 0.5) / scale, width, height, radius, bezel);
      const offset = (row * columns + column) * 4;
      image.data[offset] = Math.round(127.5 + x * 127.5);
      image.data[offset + 1] = Math.round(127.5 + y * 127.5);
      image.data[offset + 2] = 128;
      image.data[offset + 3] = 255;
    }
  }
  context.putImageData(image, 0, 0);
  return canvas.toDataURL();
}

/** Direction and strength of the bend at one point, from -1 to 1 on each axis. */
export function bendAt(px: number, py: number, width: number, height: number, radius: number, bezel: number) {
  const r = Math.min(radius, width / 2, height / 2);
  // Vector from the rounded rectangle's inner skeleton to the point.
  const dx = px - Math.min(Math.max(px, r), width - r);
  const dy = py - Math.min(Math.max(py, r), height - r);
  const length = Math.hypot(dx, dy);
  const inside = r - length;
  if (length === 0 || inside >= bezel) return { x: 0, y: 0 };
  const strength = (1 - Math.max(inside, 0) / bezel) ** 2;
  return { x: (dx / length) * strength, y: (dy / length) * strength };
}
