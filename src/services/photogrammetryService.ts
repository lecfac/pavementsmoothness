export interface Point3D {
  x: number;
  y: number;
  z: number;
}

export interface Camera {
  position: Point3D;
  rotation: number[][];
  K: number[][];
}

export interface PhotogrammetryResult {
  pointCloud: Point3D[];
  mtd: number;
  coverage: number;
  error: number;
}

function extractImageFeatures(canvas: HTMLCanvasElement): ImageData {
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Cannot get canvas context');
  return ctx.getImageData(0, 0, canvas.width, canvas.height);
}

function matchFeatures(
  img1Data: ImageData,
  img2Data: ImageData
): Array<[number, number, number, number]> {
  const matches: Array<[number, number, number, number]> = [];

  const intensity1 = new Uint8Array(img1Data.data.length / 4);
  const intensity2 = new Uint8Array(img2Data.data.length / 4);

  for (let i = 0; i < img1Data.data.length; i += 4) {
    intensity1[i / 4] = (
      img1Data.data[i] * 0.299 +
      img1Data.data[i + 1] * 0.587 +
      img1Data.data[i + 2] * 0.114
    );
  }

  for (let i = 0; i < img2Data.data.length; i += 4) {
    intensity2[i / 4] = (
      img2Data.data[i] * 0.299 +
      img2Data.data[i + 1] * 0.587 +
      img2Data.data[i + 2] * 0.114
    );
  }

  const w = img1Data.width;
  const h = img1Data.height;
  const step = 16;

  for (let y = step; y < h - step; y += step) {
    for (let x = step; x < w - step; x += step) {
      const idx1 = y * w + x;
      let bestMatch = null;
      let bestScore = Infinity;

      for (let dy = -step; dy <= step; dy += 2) {
        for (let dx = -step; dx <= step; dx += 2) {
          const ny = y + dy;
          const nx = x + dx;
          if (nx >= 0 && nx < w && ny >= 0 && ny < h) {
            const idx2 = ny * w + nx;
            const score = Math.abs(intensity1[idx1] - intensity2[idx2]);

            if (score < bestScore && score < 30) {
              bestScore = score;
              bestMatch = [x, y, nx, ny];
            }
          }
        }
      }

      if (bestMatch) {
        matches.push(bestMatch as [number, number, number, number]);
      }
    }
  }

  return matches;
}

function triangulate(
  matches: Array<[number, number, number, number]>,
  K: number[][]
): Point3D[] {
  const points: Point3D[] = [];

  const focalLength = K[0][0];
  const cx = K[0][2];
  const cy = K[1][2];
  const baseline = 0.05;

  for (const [x1, y1, x2, y2] of matches) {
    const disparity = Math.abs(x2 - x1);

    if (disparity > 0.5) {
      const depth = (focalLength * baseline) / disparity;

      const px = ((x1 - cx) * depth) / focalLength;
      const py = ((y1 - cy) * depth) / focalLength;

      points.push({
        x: px,
        y: py,
        z: depth
      });
    }
  }

  return points;
}

function calculateSurfaceHeightVariation(points: Point3D[]): number {
  if (points.length === 0) return 0;

  let zMin = Infinity;
  let zMax = -Infinity;

  for (const p of points) {
    zMin = Math.min(zMin, p.z);
    zMax = Math.max(zMax, p.z);
  }

  return Math.abs(zMax - zMin);
}

function estimateMTDFromPointCloud(points: Point3D[], resolution: number = 0.001): number {
  if (points.length === 0) return 0;

  const gridSize = Math.ceil(2.0 / resolution);
  const grid: Map<string, number[]> = new Map();

  for (const p of points) {
    const gx = Math.round(p.x / resolution);
    const gy = Math.round(p.y / resolution);
    const key = `${gx},${gy}`;

    if (!grid.has(key)) {
      grid.set(key, []);
    }
    grid.get(key)!.push(p.z);
  }

  let totalDeviation = 0;
  const profilePoints: number[] = [];

  for (const heights of grid.values()) {
    const avgHeight = heights.reduce((a, b) => a + b, 0) / heights.length;
    profilePoints.push(avgHeight);
    totalDeviation += Math.abs(avgHeight - (profilePoints[profilePoints.length - 1] || 0));
  }

  const baselineHeight = Math.min(...profilePoints);
  const deviations = profilePoints.map(z => z - baselineHeight);

  let meanTextureDepth = 0;
  for (let i = 0; i < deviations.length; i++) {
    if (deviations[i] > 0.01) {
      meanTextureDepth += deviations[i] * 0.1;
    }
  }

  return Math.min(2.0, meanTextureDepth / Math.max(1, profilePoints.length) * 1000);
}

export async function reconstructFromMultiplePhotos(
  canvases: HTMLCanvasElement[]
): Promise<PhotogrammetryResult> {
  if (canvases.length < 2) {
    throw new Error('Need at least 2 photos for 3D reconstruction');
  }

  if (canvases.length > 5) {
    console.warn('Using only first 5 photos for performance');
    canvases = canvases.slice(0, 5);
  }

  const K: number[][] = [
    [500, 0, 112],
    [0, 500, 112],
    [0, 0, 1]
  ];

  let allPoints: Point3D[] = [];

  for (let i = 0; i < canvases.length - 1; i++) {
    const img1 = extractImageFeatures(canvases[i]);
    const img2 = extractImageFeatures(canvases[i + 1]);

    const matches = matchFeatures(img1, img2);
    const points = triangulate(matches, K);

    allPoints = allPoints.concat(points);
  }

  allPoints = allPoints.filter(
    p => p.z > 0.01 && p.z < 1.0 && Math.abs(p.x) < 1.0 && Math.abs(p.y) < 1.0
  );

  const mtd = estimateMTDFromPointCloud(allPoints);
  const coverage = allPoints.length > 0 ? Math.min(1, allPoints.length / 1000) : 0;
  const heightVariation = calculateSurfaceHeightVariation(allPoints);

  return {
    pointCloud: allPoints.slice(0, 5000),
    mtd: Math.max(0, Math.min(2.0, mtd)),
    coverage,
    error: heightVariation
  };
}
