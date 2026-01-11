import os
import sys
import numpy as np
import joblib

# Resolve model directory automatically
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
MODEL_DIR = os.path.join(BASE_DIR, 'scripts', 'model-weights')

MODEL_PATH = os.path.join(MODEL_DIR, 'best_model.pkl')
SCALER_PATH = os.path.join(MODEL_DIR, 'scaler.pkl')
KMEANS_PATH = os.path.join(MODEL_DIR, 'kmeans.pkl')
LABELS_PATH = os.path.join(MODEL_DIR, 'severity_labels.pkl')
DISPERSION_PATH = os.path.join(MODEL_DIR, 'cluster_dispersion.pkl')

if not all(os.path.exists(p) for p in [MODEL_PATH, SCALER_PATH, KMEANS_PATH, LABELS_PATH, DISPERSION_PATH]):
    raise FileNotFoundError(f"Model artifacts missing in {MODEL_DIR}. Run the notebook to generate them.")

model = joblib.load(MODEL_PATH)
scaler = joblib.load(SCALER_PATH)
kmeans = joblib.load(KMEANS_PATH)
severity_labels = joblib.load(LABELS_PATH)
cluster_dispersion = joblib.load(DISPERSION_PATH)


def predict_severity(lat: float, lon: float):
    coords = np.array([[lat, lon]])
    coords_scaled = scaler.transform(coords)
    cluster = kmeans.predict(coords_scaled)[0]
    # Feature engineering consistent with training
    centroids = kmeans.cluster_centers_
    assigned_centroid = centroids[cluster]
    dist_to_centroid = float(np.linalg.norm(coords_scaled[0] - assigned_centroid))
    dists_to_all = np.linalg.norm(coords_scaled - centroids, axis=1)
    min_dist_to_any = float(np.min(dists_to_all))
    disp = cluster_dispersion[cluster] if cluster_dispersion[cluster] > 0 else 1.0
    norm_dist_to_centroid = dist_to_centroid / disp

    features = np.column_stack([
        coords_scaled,           # lat_std, lon_std
        np.array([cluster]),     # cluster index
        np.array([dist_to_centroid]),
        np.array([min_dist_to_any]),
        np.array([norm_dist_to_centroid])
    ])
    pred = model.predict(features)[0]

    prob = None
    if hasattr(model, 'predict_proba'):
        prob = model.predict_proba(features)[0][pred]
    return pred, prob


if __name__ == '__main__':
    if len(sys.argv) < 3:
        print("Usage: python predict_severity.py <latitude> <longitude>")
        sys.exit(1)

    lat = float(sys.argv[1])
    lon = float(sys.argv[2])
    pred, prob = predict_severity(lat, lon)
    label = severity_labels[pred]

    print(f"Coordinates: ({lat}, {lon})")
    print(f"Predicted Severity: {label}")
    if prob is not None:
        print(f"Confidence: {prob*100:.2f}%")
