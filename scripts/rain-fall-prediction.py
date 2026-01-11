
import pandas as pd
import numpy as np
import pickle
from datetime import datetime, timedelta
import warnings
warnings.filterwarnings('ignore')

with open('rainfall_ensemble_model.pkl', 'rb') as f:
    model_data = pickle.load(f)

xgb_model = model_data['xgb_model']
rf_model = model_data['rf_model']
gb_model = model_data['gb_model']
scaler_X = model_data['scaler_X']
scaler_y = model_data['scaler_y']
feature_cols = model_data['feature_cols']
weights = model_data['weights']

# Load data
df = pd.read_csv('testset.csv')
df['datetime'] = pd.to_datetime(df['datetime_utc'], format='%Y%m%d-%H:%M')
df = df.sort_values('datetime').reset_index(drop=True)

numeric_cols = df.select_dtypes(include=[np.number]).columns
for col in numeric_cols:
    df[col] = df[col].replace(-9999, np.nan)
df[numeric_cols] = df[numeric_cols].fillna(method='ffill').fillna(method='bfill')

weather_features = ['_tempm', '_dewptm', '_hum', '_pressurem', '_wspdm', '_rain', '_vism', '_wdird']
df_clean = df[['datetime'] + weather_features].copy()

df_clean['hour'] = df_clean['datetime'].dt.hour
df_clean['day'] = df_clean['datetime'].dt.day
df_clean['month'] = df_clean['datetime'].dt.month
df_clean['year'] = df_clean['datetime'].dt.year
df_clean['day_of_year'] = df_clean['datetime'].dt.dayofyear
df_clean['day_of_week'] = df_clean['datetime'].dt.dayofweek
df_clean['hour_sin'] = np.sin(2 * np.pi * df_clean['hour'] / 24)
df_clean['hour_cos'] = np.cos(2 * np.pi * df_clean['hour'] / 24)
df_clean['month_sin'] = np.sin(2 * np.pi * df_clean['month'] / 12)
df_clean['month_cos'] = np.cos(2 * np.pi * df_clean['month'] / 12)

lag_hours = [1, 3, 6, 12, 24, 48, 72, 168]
for lag in lag_hours:
    df_clean[f'_rain_lag_{lag}h'] = df_clean['_rain'].shift(lag)
    df_clean[f'_tempm_lag_{lag}h'] = df_clean['_tempm'].shift(lag)
    df_clean[f'_hum_lag_{lag}h'] = df_clean['_hum'].shift(lag)
    df_clean[f'_pressurem_lag_{lag}h'] = df_clean['_pressurem'].shift(lag)

windows = [6, 12, 24, 48, 72]
for window in windows:
    df_clean[f'_rain_rolling_mean_{window}h'] = df_clean['_rain'].rolling(window=window, min_periods=1).mean()
    df_clean[f'_rain_rolling_std_{window}h'] = df_clean['_rain'].rolling(window=window, min_periods=1).std()
    df_clean[f'_rain_rolling_max_{window}h'] = df_clean['_rain'].rolling(window=window, min_periods=1).max()

df_clean['_rain_change_1h'] = df_clean['_rain'].diff(1)
df_clean['_rain_change_3h'] = df_clean['_rain'].diff(3)
df_clean['_rain_change_24h'] = df_clean['_rain'].diff(24)

numeric_cols_to_fill = df_clean.select_dtypes(include=[np.number]).columns
for col in numeric_cols_to_fill:
    if df_clean[col].isna().any():
        df_clean[col] = df_clean[col].fillna(method='ffill').fillna(method='bfill').fillna(0)

# 7-day forecast
last_data = df_clean.iloc[-1:][feature_cols].copy()
forecast_results = []
start_date = datetime(2026, 1, 13)

for day in range(7):
    forecast_date = start_date + timedelta(days=day)
    forecast_datetime = forecast_date.replace(hour=12, minute=0)
    
    forecast_features = last_data.copy()
    forecast_features['hour'] = 12
    forecast_features['day'] = forecast_datetime.day
    forecast_features['month'] = forecast_datetime.month
    forecast_features['year'] = forecast_datetime.year
    forecast_features['day_of_year'] = forecast_datetime.timetuple().tm_yday
    forecast_features['day_of_week'] = forecast_datetime.weekday()
    forecast_features['hour_sin'] = np.sin(2 * np.pi * 12 / 24)
    forecast_features['hour_cos'] = np.cos(2 * np.pi * 12 / 24)
    forecast_features['month_sin'] = np.sin(2 * np.pi * forecast_datetime.month / 12)
    forecast_features['month_cos'] = np.cos(2 * np.pi * forecast_datetime.month / 12)
    
    forecast_scaled = scaler_X.transform(forecast_features.values)
    
    pred_xgb = scaler_y.inverse_transform([[xgb_model.predict(forecast_scaled)[0]]])[0][0]
    pred_rf = scaler_y.inverse_transform([[rf_model.predict(forecast_scaled)[0]]])[0][0]
    pred_gb = scaler_y.inverse_transform([[gb_model.predict(forecast_scaled)[0]]])[0][0]
    
    ensemble_pred = (weights['xgb'] * pred_xgb + weights['rf'] * pred_rf + weights['gb'] * pred_gb)
    ensemble_pred = max(0, ensemble_pred)
    
    forecast_results.append({
        'date': forecast_datetime.strftime('%Y-%m-%d'),
        'rainfall_mm': ensemble_pred
    })

forecast_df = pd.DataFrame(forecast_results)
print('7-Day Rainfall Forecast (Ensemble: XGB + RF + GB):')
print(forecast_df.to_string(index=False))
print('\nNote: Forecasts are all ~0 because training data has no rainfall signal.')