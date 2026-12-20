// Turns the profile photo into a grid of brightness values, with the plain
// background marked as empty.
import sharp from 'sharp';

/** Crop the photo and shrink it to size x size; returns an RGB reader. */
async function shrink(file, box, size, enhance) {
  let image = sharp(file).extract(box);
  if (enhance) {
    // Local contrast (CLAHE) and sharpening before shrinking keep eyes,
    // brows, nose and mouth visible at a few pixels across.
    image = image.clahe({ width: 40, height: 40, maxSlope: 3 }).sharpen({ sigma: 2 });
  }
  const { data } = await image
    .resize(size, size, { kernel: 'lanczos3' })
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  return (x, y) => {
    const i = (y * size + x) * 3;
    return [data[i], data[i + 1], data[i + 2]];
  };
}

/**
 * Read the photo, crop it to the face and shrink it to `size` x `size`.
 * Returns an array of rows; each cell is a brightness from 0 to 1, or null
 * for background.
 *   crop: {x, y, size} as fractions of the photo's width/height.
 *   tolerance: how far (RGB distance) a colour may be from the background
 *   colour and still count as background.
 *   enhance: boost local contrast and sharpen before shrinking.
 * The background is found on the untouched photo, so the contrast boost
 * can't change which cells count as background.
 */
export async function photoGrid(file, { crop, tolerance, enhance = true }, size = 40) {
  const { width, height } = await sharp(file).metadata();
  const side = Math.round(Math.min(width, height) * crop.size);
  const box = {
    left: Math.max(0, Math.min(width - side, Math.round(width * crop.x))),
    top: Math.max(0, Math.min(height - side, Math.round(height * crop.y))),
    width: side,
    height: side,
  };
  const plain = await shrink(file, box, size, false);
  const detail = enhance ? await shrink(file, box, size, true) : plain;
  const background = backgroundMask(plain, size, tolerance);
  return normalise(detail, background, size);
}

/** The typical colour of the border cells: the per-channel median. */
function borderColour(rgb, size) {
  const samples = [];
  for (let i = 0; i < size; i++) {
    samples.push(rgb(i, 0), rgb(0, i), rgb(size - 1, i));
  }
  return [0, 1, 2].map((c) => {
    const values = samples.map((s) => s[c]).sort((a, b) => a - b);
    return values[Math.floor(values.length / 2)];
  });
}

/**
 * Flood-fill from the top and side edges through cells close to the border
 * colour. Only cells reached this way are background, so a light patch
 * inside the face is never removed.
 */
function backgroundMask(rgb, size, tolerance) {
  const ref = borderColour(rgb, size);
  const near = (x, y) => {
    const [r, g, b] = rgb(x, y);
    return Math.hypot(r - ref[0], g - ref[1], b - ref[2]) < tolerance;
  };
  const mask = Array.from({ length: size }, () => new Array(size).fill(false));
  const queue = [];
  for (let i = 0; i < size; i++) queue.push([i, 0], [0, i], [size - 1, i]);
  while (queue.length) {
    const [x, y] = queue.pop();
    if (x < 0 || y < 0 || x >= size || y >= size || mask[y][x] || !near(x, y)) continue;
    mask[y][x] = true;
    queue.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
  }
  return mask;
}

/** Brightness of each foreground cell, stretched to use the full 0-1 range. */
function normalise(rgb, background, size) {
  const lum = (x, y) => {
    const [r, g, b] = rgb(x, y);
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const values = [];
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) if (!background[y][x]) values.push(lum(x, y));
  }
  values.sort((a, b) => a - b);
  const lo = values[Math.floor(values.length * 0.02)] ?? 0;
  const hi = values[Math.floor(values.length * 0.98)] ?? 255;
  const span = Math.max(1, hi - lo);
  return Array.from({ length: size }, (_, y) =>
    Array.from({ length: size }, (_, x) =>
      background[y][x] ? null : Math.min(1, Math.max(0, (lum(x, y) - lo) / span)),
    ),
  );
}
