const fs = require("fs");
const path = require("path");
const AdmZip = require("adm-zip");
const { XMLParser } = require("fast-xml-parser");
const pointInPolygon = require("point-in-polygon");
const db = require("../database/db");

const normalizeArray = (value) => {
  if (!value) return [];
  return Array.isArray(value) ? value : [value];
};

const normalizeName = (name) => {
  if (!name) return "";
  return Buffer.from(name, "latin1").toString("utf8");
};

const normalizeCoveragePolygon = (polygon) => {
  if (Array.isArray(polygon)) {
    return {
      outer: closeRing(polygon),
      holes: []
    };
  }

  return {
    outer: closeRing(polygon?.outer || []),
    holes: Array.isArray(polygon?.holes) ? polygon.holes.map(closeRing) : []
  };
};

const parseStoredPolygons = (value) => {
  try {
    const polygons = JSON.parse(value || "[]");

    if (!Array.isArray(polygons)) {
      return [];
    }

    return polygons
      .map(normalizeCoveragePolygon)
      .filter((polygon) => Array.isArray(polygon.outer) && polygon.outer.length >= 4);
  } catch {
    return [];
  }
};

const isClosedRing = (points) => {
  if (!points || points.length < 3) return false;
  const first = points[0];
  const last = points[points.length - 1];
  return first.lat === last.lat && first.lng === last.lng;
};

const closeRing = (points) => {
  if (!points || !points.length) return [];
  if (isClosedRing(points)) return points;
  return [...points, points[0]];
};

const extractKmlString = (file) => {
  if (!file || !file.path) {
    throw new Error("Arquivo inválido");
  }

  const originalName = normalizeName(file.originalname || "");
  const ext = path.extname(originalName).toLowerCase();

  if (ext === ".kmz") {
    const zip = new AdmZip(file.path);
    const entries = zip.getEntries();

    const kmlEntry = entries.find((entry) =>
      entry.entryName.toLowerCase().endsWith(".kml")
    );

    if (!kmlEntry) {
      throw new Error("Nenhum arquivo .kml encontrado dentro do KMZ");
    }

    return kmlEntry.getData().toString("utf8");
  }

  if (ext === ".kml") {
    return fs.readFileSync(file.path, "utf8");
  }

  throw new Error("Formato não suportado. Envie .kml ou .kmz");
};

const parseKml = (kmlString) => {
  const parser = new XMLParser({
    ignoreAttributes: false,
    attributeNamePrefix: ""
  });

  return parser.parse(kmlString);
};

const parseCoordinatesString = (coordinatesString) => {
  if (!coordinatesString) return [];

  return coordinatesString
    .trim()
    .split(/\s+/)
    .map((point) => {
      const [lng, lat] = point.split(",").map(Number);
      return { lat, lng };
    })
    .filter((point) => !Number.isNaN(point.lat) && !Number.isNaN(point.lng));
};

const extractRingCoordinates = (node) => {
  const coords =
    node?.LinearRing?.coordinates ||
    node?.coordinates ||
    node?.LinearRing?.coordinates?.coordinates ||
    "";

  return closeRing(parseCoordinatesString(coords));
};

const extractPolygonFromNode = (polygonNode) => {
  const outerNode =
    polygonNode?.outerBoundaryIs?.LinearRing ||
    polygonNode?.outerBoundaryIs ||
    polygonNode?.outerBoundary ||
    polygonNode?.LinearRing ||
    polygonNode;

  const outer = extractRingCoordinates(outerNode);

  const innerNodes = normalizeArray(polygonNode?.innerBoundaryIs);
  const holes = [];

  for (const inner of innerNodes) {
    const ring = extractRingCoordinates(inner);
    if (Array.isArray(ring) && ring.length >= 4) {
      holes.push(ring);
    }
  }

  return { outer, holes };
};

const extractPolygonsFromPlacemark = (placemark) => {
  const polygons = [];
  const polygonNodes = normalizeArray(
    placemark?.Polygon || placemark?.MultiGeometry?.Polygon
  );

  for (const node of polygonNodes) {
    if (!node) continue;

    const polygon = extractPolygonFromNode(node);
    if (Array.isArray(polygon.outer) && polygon.outer.length >= 4) {
      polygons.push(polygon);
    }
  }

  return polygons;
};

const extractCoverageData = (parsedKml) => {
  const kml = parsedKml?.kml || parsedKml?.KML;
  if (!kml) {
    throw new Error("Arquivo KML inválido");
  }

  const documentNode = kml.Document || kml.Folder;
  if (!documentNode) {
    return { name: null, polygons: [] };
  }

  const placemarks = normalizeArray(documentNode.Placemark);
  const polygons = [];

  for (const placemark of placemarks) {
    polygons.push(...extractPolygonsFromPlacemark(placemark));
  }

  return {
    name: documentNode.name || null,
    polygons
  };
};

const processCoverageFile = (file) => {
  const kmlString = extractKmlString(file);
  const parsedKml = parseKml(kmlString);
  const coverageData = extractCoverageData(parsedKml);

  return { parsedKml, coverageData };
};

const saveCoverage = (coverageData) =>
  new Promise((resolve, reject) => {
    db.run(
      `INSERT INTO coverages (name, polygons) VALUES (?, ?)`,
      [
        coverageData.name || "Cobertura sem nome",
        JSON.stringify(coverageData.polygons)
      ],
      function (err) {
        if (err) return reject(err);
        resolve({ id: this.lastID });
      }
    );
  });

const getCoverageById = (id) =>
  new Promise((resolve, reject) => {
    db.get(`SELECT * FROM coverages WHERE id = ?`, [id], (err, row) => {
      if (err) return reject(err);
      if (!row) return resolve(null);

      resolve({
        ...row,
        polygons: parseStoredPolygons(row.polygons)
      });
    });
  });

const listCoverage = () =>
  new Promise((resolve, reject) => {
    db.all(`SELECT * FROM coverages ORDER BY id DESC`, [], (err, rows) => {
      if (err) return reject(err);

      resolve(
        rows.map((row) => ({
          ...row,
          polygons: parseStoredPolygons(row.polygons)
        }))
      );
    });
  });

// Cache em memória: chave = "lat,lng,coverageId"
const coverageCache = new Map();

const GRAY_ZONE_METERS = 50;

const toRadians = (deg) => (deg * Math.PI) / 180;

const distanceToSegmentMeters = (lat, lng, p1, p2) => {
  const R = 6371000;
  const dLat = toRadians(p2.lat - p1.lat);
  const dLng = toRadians(p2.lng - p1.lng);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRadians(p1.lat)) * Math.cos(toRadians(p2.lat)) * Math.sin(dLng / 2) ** 2;
  const segLen = 2 * R * Math.asin(Math.sqrt(a));
  if (segLen === 0) {
    const d = 2 * R * Math.asin(Math.sqrt(
      Math.sin(toRadians(lat - p1.lat) / 2) ** 2 +
      Math.cos(toRadians(p1.lat)) * Math.cos(toRadians(lat)) *
      Math.sin(toRadians(lng - p1.lng) / 2) ** 2
    ));
    return d;
  }
  const t = Math.max(0, Math.min(1,
    ((lat - p1.lat) * (p2.lat - p1.lat) + (lng - p1.lng) * (p2.lng - p1.lng)) /
    ((p2.lat - p1.lat) ** 2 + (p2.lng - p1.lng) ** 2)
  ));
  const closestLat = p1.lat + t * (p2.lat - p1.lat);
  const closestLng = p1.lng + t * (p2.lng - p1.lng);
  const dL = toRadians(lat - closestLat);
  const dG = toRadians(lng - closestLng);
  const b =
    Math.sin(dL / 2) ** 2 +
    Math.cos(toRadians(closestLat)) * Math.cos(toRadians(lat)) * Math.sin(dG / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(b));
};

const minDistanceToRing = (lat, lng, ring) => {
  let min = Infinity;
  for (let i = 0; i < ring.length - 1; i++) {
    const d = distanceToSegmentMeters(lat, lng, ring[i], ring[i + 1]);
    if (d < min) min = d;
  }
  return min;
};

const isPointInsideRing = (lat, lng, ring) => {
  if (!Array.isArray(ring) || ring.length < 3) return false;

  const testPoint = [lng, lat];
  const polygonArray = ring.map((p) => [p.lng, p.lat]);
  return pointInPolygon(testPoint, polygonArray);
};

// Retorna: true | false | "gray"
const checkCoveragePoint = (lat, lng, coverageData) => {
  if (!coverageData || !Array.isArray(coverageData.polygons) || !coverageData.polygons.length) {
    throw new Error("Nenhuma cobertura carregada para validação");
  }

  const cacheKey = `${lat},${lng},${coverageData.id}`;
  if (coverageCache.has(cacheKey)) {
    return coverageCache.get(cacheKey);
  }

  let result = false;

  for (const polygon of coverageData.polygons) {
    if (!polygon?.outer || !Array.isArray(polygon.outer) || polygon.outer.length < 3) {
      continue;
    }

    const insideOuter = isPointInsideRing(lat, lng, polygon.outer);

    if (!insideOuter) {
      const dist = minDistanceToRing(lat, lng, polygon.outer);
      if (dist <= GRAY_ZONE_METERS) {
        result = "gray";
        break;
      }
      continue;
    }

    let insideHole = false;
    for (const hole of polygon.holes || []) {
      if (isPointInsideRing(lat, lng, hole)) {
        insideHole = true;
        const dist = minDistanceToRing(lat, lng, hole);
        if (dist <= GRAY_ZONE_METERS) {
          result = "gray";
        }
        break;
      }
    }

    if (result === "gray") break;

    if (!insideHole) {
      result = true;
      break;
    }
  }

  coverageCache.set(cacheKey, result);
  return result;
};

module.exports = {
  listCoverage,
  getAllCoverages: listCoverage,
  saveCoverage,
  getCoverageById,
  processCoverageFile,
  checkCoveragePoint
};
