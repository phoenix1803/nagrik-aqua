import joblib
import os
import numpy as np
import pandas as pd

# Load saved artifacts
MODEL_DIR = os.path.join(os.getcwd(), 'scripts', 'model-weights')
kmeans = joblib.load(os.path.join(MODEL_DIR, 'kmeans.pkl'))
scaler = joblib.load(os.path.join(MODEL_DIR, 'scaler.pkl'))
cluster_dispersion = joblib.load(os.path.join(MODEL_DIR, 'cluster_dispersion.pkl'))

centroids = kmeans.cluster_centers_

# Function to analyze a batch of coordinates
def analyze_risk_batch(coords_list):
    """
    Analyze risk zones for a batch of coordinates.
    
    Parameters:
    - coords_list: list of tuples (latitude, longitude) or (latitude, longitude, name)
    
    Returns:
    - DataFrame with results
    """
    results = []
    for item in coords_list:
        if len(item) == 3:
            lat, lon, name = item
        else:
            lat, lon = item
            name = f"({lat:.4f}, {lon:.4f})"
        
        risk_zone, cluster_id, distance = get_risk_zone(lat, lon)
        results.append({
            'Name': name,
            'Latitude': lat,
            'Longitude': lon,
            'Nearest_Cluster': cluster_id,
            'Distance': f"{distance:.4f}",
            'Risk_Zone': risk_zone
        })
    
    return pd.DataFrame(results)


batch_results = analyze_risk_batch(batch_coords)
print(batch_results.to_string(index=False))