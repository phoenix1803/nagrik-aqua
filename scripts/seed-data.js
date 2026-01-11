/* eslint-disable */
const fs = require('fs');
const path = require('path');

const drainsFile = path.resolve(__dirname, '..', 'data', 'geo', 'drains', 'central_delhi.geojson');
const reportsFile = path.resolve(__dirname, '..', 'data', 'reports', 'reports.json');
const usersFile = path.resolve(__dirname, '..', 'data', 'auth', 'users.json');
const derivedDir = path.resolve(__dirname, '..', 'data', 'derived');
const historicalDir = path.resolve(__dirname, '..', 'data', 'historical');

function ensureDir(dir) {
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
}

function flattenCoords(geometry) {
    if (!geometry) return [];
    const { coordinates } = geometry;
    if (!coordinates) return [];
    const collected = [];
    const walk = (value) => {
        if (Array.isArray(value)) {
            if (typeof value[0] === 'number') {
                collected.push(value);
            } else {
                value.forEach(walk);
            }
        }
    };
    walk(coordinates);
    return collected;
}

function centroid(coords) {
    if (!coords.length) return [0, 0];
    const sum = coords.reduce(
        (acc, [lng, lat]) => [acc[0] + lng, acc[1] + lat],
        [0, 0],
    );
    return [sum[0] / coords.length, sum[1] / coords.length];
}

function loadDrains() {
    const raw = fs.readFileSync(drainsFile, 'utf-8');
    const parsed = JSON.parse(raw);
    return parsed.features || [];
}

function makeDrainPriority(features) {
    const statuses = ['active', 'under_observation', 'resolved'];
    const priorities = ['high', 'medium', 'low'];

    return features.slice(0, 15).map((feature, idx) => {
        const coords = flattenCoords(feature.geometry);
        const center = centroid(coords);
        const priority = priorities[idx % priorities.length];
        const status = statuses[idx % statuses.length];
        const forecast = Math.max(8, 32 - idx * 1.5);
        const distance = 120 + idx * 22;
        const historicalFrequency = 1 + (idx % 5);

        return {
            id: `DRN-${String(idx + 1).padStart(3, '0')}`,
            name: feature.properties?.name || `Drain Segment ${idx + 1}`,
            coords: center,
            priority,
            confidence: priority === 'high' ? 'high' : priority === 'medium' ? 'medium' : 'low',
            status,
            ward: feature.properties?.ward || 'Central Delhi',
            priority_reason: {
                distance_to_hotspot_m: distance,
                historical_frequency: historicalFrequency,
                forecast_rain_mm: Number(forecast.toFixed(1)),
            },
            explanation: `Distance ${distance}m, historical ${historicalFrequency}x, forecast ${forecast.toFixed(1)}mm`,
            last_updated: new Date('2025-06-01T10:00:00Z').toISOString(),
            resolution_verified: status === 'resolved',
            verification_method: status === 'resolved' ? 'sensor' : null,
        };
    });
}

function writeJSON(filePath, value) {
    ensureDir(path.dirname(filePath));
    fs.writeFileSync(filePath, JSON.stringify(value, null, 2));
}

function seed() {
    const drains = loadDrains();
    const drainPriority = makeDrainPriority(drains);
    writeJSON(path.join(derivedDir, 'drain_priority.json'), drainPriority);

    const wardScores = [
        { ward: 'Karol Bagh', high_priority: 18, medium_priority: 11, low_priority: 6 },
        { ward: 'Chanakyapuri', high_priority: 9, medium_priority: 14, low_priority: 12 },
        { ward: 'Rajinder Nagar', high_priority: 12, medium_priority: 10, low_priority: 8 },
        { ward: 'Patel Nagar', high_priority: 15, medium_priority: 9, low_priority: 7 },
    ];
    writeJSON(path.join(derivedDir, 'ward_scores.json'), wardScores);

    const cityMetrics = {
        high_priority_drains: drainPriority.filter((d) => d.priority === 'high').length,
        resolved: drainPriority.filter((d) => d.status === 'resolved').length,
        avg_response_time_days: 1.8,
        last_updated: new Date('2025-06-02T12:00:00Z').toISOString(),
    };
    writeJSON(path.join(derivedDir, 'city_metrics.json'), cityMetrics);

    const reports = [
        {
            id: 'REP-001',
            image: '/uploads/sample-water.jpg',
            coords: drainPriority[0]?.coords || [77.2, 28.63],
            caption: 'Standing water near underpass, slow discharge observed.',
            priority: 'high',
            linked_drains: [drainPriority[0]?.id || 'DRN-001'],
            created_at: new Date('2025-06-02T08:30:00Z').toISOString(),
            notes: 'Traffic flowing slowly; barricades needed.',
            traffic_issue: true,
        },
    ];
    writeJSON(reportsFile, reports);

    const users = [
        {
            username: 'ndmc_central',
            password: 'test1234',
            role: 'municipal',
            district: 'Central Delhi',
        },
        {
            username: 'admin_central',
            password: 'admin1234',
            role: 'central-admin',
            district: 'All',
        },
    ];
    writeJSON(usersFile, users);

    ensureDir(historicalDir);
    const csv = [
        'date,ward,location,lat,lng,depth_cm,duration_hours,reported_by',
        '2024-07-12,Karol Bagh,DB Gupta Road,28.6461,77.1885,18,2.5,field',
        '2024-07-18,Patel Nagar,Jhandewalan Ext,28.6413,77.1989,12,1.2,public',
        '2024-08-03,Rajinder Nagar,Shankar Road,28.6398,77.1894,22,3.1,field',
        '2024-08-16,Chanakyapuri,Sardar Patel Marg,28.5972,77.1738,9,0.9,public',
        '2024-09-01,Minto Road,Minto Bridge,28.6366,77.2249,25,4.0,field',
    ].join('\n');
    fs.writeFileSync(path.join(historicalDir, 'waterlogging.csv'), csv);

    console.log('Seeded derived data, reports, users, and historical CSV.');
}

seed();
