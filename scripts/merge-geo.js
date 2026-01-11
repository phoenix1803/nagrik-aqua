/* eslint-disable */
const fs = require('fs');
const path = require('path');

const centralBox = {
    minLat: 28.55,
    maxLat: 28.72,
    minLng: 77.0,
    maxLng: 77.30,
};

const sets = [
    {
        dir: 'roads',
        outputAll: 'all_roads.geojson',
        outputCentral: 'central_delhi.geojson',
    },
    {
        dir: 'drains',
        outputAll: 'all_drains.geojson',
        outputCentral: 'central_delhi.geojson',
    },
];

function readFeatureCollection(filePath) {
    const raw = fs.readFileSync(filePath, 'utf-8');
    const parsed = JSON.parse(raw);
    if (parsed.type !== 'FeatureCollection' || !Array.isArray(parsed.features)) {
        throw new Error(`File is not a FeatureCollection: ${filePath}`);
    }
    return parsed;
}

function flattenCoords(geometry) {
    if (!geometry) return [];
    const { type, coordinates } = geometry;
    if (!coordinates) return [];
    const coords = [];
    const push = (coord) => {
        if (Array.isArray(coord) && typeof coord[0] === 'number' && typeof coord[1] === 'number') {
            coords.push(coord);
        }
    };
    const walk = (value) => {
        if (Array.isArray(value)) {
            if (typeof value[0] === 'number') {
                push(value);
            } else {
                value.forEach(walk);
            }
        }
    };
    walk(coordinates);
    return coords;
}

function isCoordInBox([lng, lat]) {
    return lat >= centralBox.minLat && lat <= centralBox.maxLat && lng >= centralBox.minLng && lng <= centralBox.maxLng;
}

function featureTouchesBox(feature) {
    const coords = flattenCoords(feature.geometry);
    return coords.some(isCoordInBox);
}

function writeCollection(filePath, features) {
    const collection = { type: 'FeatureCollection', features };
    fs.writeFileSync(filePath, JSON.stringify(collection, null, 2));
}

function mergeSet(set) {
    const baseDir = path.resolve(__dirname, '..', 'data', 'geo', set.dir);
    const files = fs.readdirSync(baseDir).filter((f) => f.toLowerCase().endsWith('.geojson'));
    const combined = [];

    files.forEach((file) => {
        const fc = readFeatureCollection(path.join(baseDir, file));
        fc.features.forEach((feat, index) => {
            const clone = { ...feat, properties: { ...(feat.properties || {}), source_file: file, source_index: index } };
            combined.push(clone);
        });
    });

    const central = combined.filter(featureTouchesBox);
    writeCollection(path.join(baseDir, set.outputAll), combined);
    writeCollection(path.join(baseDir, set.outputCentral), central);

    return { files, total: combined.length, central: central.length };
}

sets.forEach((set) => {
    const result = mergeSet(set);
    console.log(`${set.dir}: merged ${result.files.length} files -> ${result.total} features; central ${result.central}`);
});
