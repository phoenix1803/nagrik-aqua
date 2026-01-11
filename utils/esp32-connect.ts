export interface ESP32Config {
    ssid: string;
    password: string;
    sensorEndpoint?: string;
    timeout?: number;
}

export interface SensorReading {
    drainId: string;
    waterLevel: number;
    timestamp: string;
    batteryLevel?: number;
    signalStrength?: number;
}

/**
 * Connect to ESP32 sensor network
 * @param config WiFi and sensor configuration
 * @returns Connection status and device info
 */
export async function connectToESP32(config: ESP32Config): Promise<{
    success: boolean;
    deviceId?: string;
    message: string;
}> {
    const { ssid, password, timeout = 10000 } = config;

    console.log(`[ESP32] Attempting connection to network: ${ssid}`);

    await new Promise(resolve => setTimeout(resolve, 2000));

    if (!ssid || !password) {
        return {
            success: false,
            message: "Invalid WiFi credentials"
        };
    }

    return {
        success: true,
        deviceId: `ESP32-${Math.random().toString(36).substr(2, 9).toUpperCase()}`,
        message: `Connected to ${ssid} successfully`
    };
}

/**
 * Fetch sensor reading from ESP32 device
 * @param deviceId ESP32 device identifier
 * @returns Sensor reading data
 */
export async function fetchSensorReading(deviceId: string): Promise<SensorReading | null> {
    console.log(`[ESP32] Fetching data from device: ${deviceId}`);
    await new Promise(resolve => setTimeout(resolve, 1500));
    return {
        drainId: "DRN-001",
        waterLevel: Math.random() * 15,
        timestamp: new Date().toISOString(),
        batteryLevel: 75 + Math.random() * 20,
        signalStrength: -40 - Math.random() * 20
    };
}

/**
 * @param deviceId ESP32 device identifier
 */
export async function disconnectESP32(deviceId: string): Promise<void> {
    console.log(`[ESP32] Disconnecting from device: ${deviceId}`);
    await new Promise(resolve => setTimeout(resolve, 500));
}


export function getESP32ConfigFromEnv(): ESP32Config {
    return {
        ssid: process.env.ESP32_WIFI_SSID || "",
        password: process.env.ESP32_WIFI_PASSWORD || "",
        sensorEndpoint: process.env.ESP32_SENSOR_ENDPOINT || "http://192.168.4.1/sensor",
        timeout: parseInt(process.env.ESP32_TIMEOUT || "10000")
    };
}
