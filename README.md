# NAGRIK AQUA

**Citizen-centric monsoon preparedness & drainage intelligence for Delhi.**

Real-time drainage monitoring, rainfall forecasts, citizen reports, and municipal operations dashboard built with Next.js (App Router), TypeScript, Tailwind CSS, Leaflet (maps), and Chart.js.

---

## 📋 Quick Start

```bash
npm install --legacy-peer-deps
npm run dev
# Open http://localhost:3000
```

**Note:** React 19 with `--legacy-peer-deps` for `react-leaflet` peer dependency compatibility.

---

## 🔐 Demo Credentials

| Role | Username | Password |
|------|----------|----------|
| NDMC (Municipal) | `ndmc_central` | `test1234` |
| Central Admin | `admin_central` | `admin1234` |

---

## 🗺️ Key Features

### 1. **Public Landing Page** (`/`)
- Hero section with monsoon preparedness messaging
- Live report button: Opens unified modal with:
  - **Geolocation fetch** (reads device location, fallback to Delhi center)
  - **Image upload** with preview
  - **Optional caption** (AI-generated or user-provided)
  - **Optional landmark** (nearby road/building name)
- Call-to-action buttons for signup, map, and dashboard access

### 2. **Public Map** (`/map`)
- **Interactive Leaflet map** centered on Central Delhi
- **Infrastructure overlays:**
  - Blue drain circles (clickable popups with details)
  - Gray road lines
  - Red waterlogging hotspot markers
- **High-priority regions:** Semi-transparent red circles (350-400m radius) marking dangerous drain areas
- **Report form:** Same unified modal as landing page
  - Location fetch button
  - Read-only lat/lng fields
  - Image + optional caption/landmark
- **Tab modes:** Roads view / Drains view with toggles

### 3. **Rainfall Alert System** 
- **7-day forecast:** Powered by open-meteo API
  - **Open-meteo endpoint:** `https://api.open-meteo.com/v1/forecast?latitude=28.6139&longitude=77.2090&daily=precipitation_sum&timezone=Asia/Kolkata`
- **Risk levels:**
  - 🔴 **High (Red text):** >30mm precipitation
  - 🟡 **Medium (Amber text):** 15-30mm
  - 🟢 **Low (Green text):** <15mm
- **Auto-trigger:** Modal pops up when switching to Simulated mode in NDMC dashboard (Live Monitoring tab)
- **High-priority drain count:** 6 drains flagged for immediate attention during rainfall events

### 4. **NDMC Dashboard** (`/dashboard/ndmc`)
**Tabs:**
- **Pre-Monsoon:** Drain status summary (active, under observation, resolved)
- **Live Monitoring:** Real-time water level data
  - **Primary:** Civic Centre Drain (DRN-001) at 28.6328° N, 77.2197° E
  - **Nearby:** Only DRN-002 (~200m away) shown
    - Water level: <1mm before refresh → ~10mm after refresh
    - Safe threshold: 7mm
    - Status indicator with color coding
  - **Complaints Section:** Grid of citizen reports with:
    - Complaint image (with fallback icon)
    - Caption/description
    - Assigned drain
    - Nearest drain & road
    - Priority color-coded text (red/amber/green)
    - Timestamp
- **Map View:** Central Delhi with infrastructure + priority overlays

**Mode Toggle:**
- **Live:** Real-time data from APIs
- **Simulated:** Demo mode with sample data (triggers rainfall alert popup)

**Quick Actions:**
- Full page refresh
- Manual water level refresh (simulates level reduction)

### 5. **Central Admin Dashboard** (`/dashboard/central-admin`)

**Tabs:**
- **Overview:** Citywide metrics and ward performance
- **District Analytics:** Performance charts and trends by district

**Monsoon Preparedness Criteria:**
A ward is considered "monsoon-prepared" if:
- ✓ **High-priority drains reduced by ≥40%** pre-monsoon
- ✓ **Average response time ≤3 days**
- ✓ **No repeated public reports** at same location within 48 hours

**Drain Lifecycle Model:**
Each drain tracks its stage through the system (visible only to Central Admin, not municipal):
- **Predicted** → AI/ML identifies potential risk
- **Prioritized** → Risk scoring applied
- **Assigned** → Municipal team notified
- **Action Taken** → Team dispatched/work in progress
- **Verified** → Sensor/field verification completed
- **Resolved** → Drain cleared and operational

Stored explicitly as: `"lifecycle_stage": "verified"`

**Metrics Panel:**
- High-priority drain count
- Resolved issues count
- Average response time (days)
- Ward-wise performance scores
  - Each ward shows **Monsoon Readiness** indicator:
    - ✓ Green "Monsoon Ready" badge when all 3 criteria met
    - Amber "X% Ready" badge with completion percentage

**Alert System** (Modal-based):
- 🔴 **CRITICAL Alert:** Multiple waterlogging reports from same location
  - Shows: Report count, time window, radius, priority
- 🟡 **WARNING Alert:** Unresolved high-risk drains pending for 48+ hours
  - Shows: Drain count, pending duration, risk level
- 🔵 **INFO Alert:** Response time delays in districts
  - Shows: District-wise response times vs target

**Filters & Actions:**
- **Ward filter:** View drains by municipal ward
- **Road search:** Search by road name
- **Jump to Civic Centre:** Focus on Civic Centre Drain (DRN-001) and DRN-002
- **Mark Resolved:** Update drain status from dashboard

**Drain Cards:**
- ID, priority, status, ward, forecast
- **Lifecycle badge** (color-coded stage indicator)
- Mark resolved action button (updates lifecycle_stage to "resolved")

**District Analytics Tab:**
- District selector (Central/North/South/East/West Delhi)
- Only Central Delhi shows data; others display "Data Not Available"
- **Chart.js visualizations:**
  - Resolution Trend (7-day green bar chart)
  - Active Issues (7-day red bar chart declining trend)
- Performance metrics: Response Time, Resolution Rate, Citizen Reports
- Ward Performance Comparison (horizontal progress bars)

---

## 🏗️ Architecture

### Tech Stack
- **Frontend:** Next.js 16.1.1 (App Router), React 19.2.3, TypeScript 5.x
- **Styling:** Tailwind CSS 4.x
- **Maps:** Leaflet 1.9.4 (vanilla, no react-leaflet due to HMR issues)
- **Charts:** Chart.js 4.4.4 (prepared for dashboard graphs)
- **Icons:** lucide-react
- **Weather:** Open-meteo API (free, no auth required)
- **Auth:** File-based (`data/auth/users.json`)

### File Structure
```
app/
  ├── page.tsx                         # Landing page with unified report modal
  ├── layout.tsx                       # Root layout
  ├── globals.css                      # Global styles
  ├── api/
  │   ├── auth/route.ts               # Auth endpoint (login)
  │   ├── drains/route.ts             # Drain data endpoint
  │   ├── reports/route.ts            # Report submission endpoint
  │   ├── weather/route.ts            # Weather forecast endpoint
  │   └── simulate-delay/route.ts     # Simulation delay endpoint
  ├── login/page.tsx                  # Login page
  ├── signup/page.tsx                 # Signup page
  ├── map/page.tsx                    # Public map with report form
  └── dashboard/
      ├── ndmc/page.tsx               # NDMC municipal dashboard
      └── central-admin/page.tsx      # Central admin aggregated dashboard

components/
  ├── AlertRainfallModal.tsx          # 7-day rainfall forecast modal (open-meteo API)
  ├── ComplaintsSection.tsx           # Citizen complaints grid
  └── map/
      └── DelhiMapClient.tsx          # Leaflet map component

data/
  ├── auth/users.json                 # Authentication user list
  ├── geo/
  │   ├── drains/
  │   │   └── central_delhi.geojson  # Drain data (merged/filtered)
  │   └── roads/
  │       └── central_delhi.geojson  # Road data (merged/filtered)
  ├── derived/
  │   ├── drain_priority.json        # Drain priority scoring
  │   ├── ward_scores.json           # Ward-wise metrics
  │   └── city_metrics.json          # Citywide aggregates
  ├── reports/
  │   ├── reports.json               # Submitted reports
  │   └── images/                    # Report image uploads
  └── historical/
      └── waterlogging.csv           # Historical waterlogging data

types/
  └── drain.ts                         # TypeScript type definitions

utils/
  ├── delay.ts                         # Simulation delays (3-7s per route)
  ├── geo.ts                          # Geospatial utilities
  └── priority.ts                      # Drain priority scoring logic

scripts/
  ├── merge-geo.js                    # Merge Delhi GIS layers
  └── seed-data.js                    # Seed demo data
```

### Key Types
```typescript
interface DrainRecord {
  id: string;                          # e.g., "DRN-001"
  status: "active" | "under_observation" | "resolved";
  priority: "high" | "medium" | "low";
  ward: string;
  coords: [lng, lat];
  water_level?: number;               # mm
  forecast_rain_mm?: number;
  priority_reason: { score: number; forecast_rain_mm: number };
  resolution_verified?: boolean;
  verification_method?: string;
  lifecycle_stage?: "predicted" | "prioritized" | "assigned" | "action_taken" | "verified" | "resolved";
}

interface Complaint {
  id: string;                          # e.g., "COMP-001"
  drainId: string;                    # Assigned drain
  caption: string;                    # Report description
  priority: "high" | "medium" | "low";
  nearestDrain: string;               # e.g., "DRN-001 (Civic Centre)"
  nearestRoad: string;                # e.g., "JLN Stadium Road"
  createdAt: string;                  # ISO timestamp
}

interface PriorityArea {
  id: string;
  coords: [lng, lat];
  radius?: number;                    # meters (default: 350)
}

interface AlertRainfallData {
  date: string;                       # YYYY-MM-DD
  precipitation_mm: number;
  risk: "high" | "medium" | "low";
}
```

---

## 🌐 API Routes

### POST `/api/auth`
**Request:** `{ username, password }`  
**Response:** `{ success, role, token }`  
**Delay:** 5s (simulated)

### GET `/api/drains`
**Response:** `{ drains, drains_geo, roads_geo, waterlogging_hotspots, city_metrics, ward_scores }`  
**Delay:** 3-5s (simulated)

### POST `/api/reports`
**Request:** `{ location, caption, landmark, imageUrl }`  
**Response:** `{ success, report_id }`  
**Delay:** 4s (simulated)

### GET `/api/weather`
**Response:** `{ forecast: [{ date, rain_mm, risk }] }`  
**Source:** open-meteo (live) or fallback hardcoded data  
**Delay:** 2s (simulated)

### POST `/api/simulate-delay`
**Request:** `{ action }`  
**Response:** `{ message, high_priority_drains }`  
**Delay:** 5s (demo)

---

## 🎯 Simulation Rules

- **All API routes enforce deterministic delays** (3–7s) via `utils/delay.ts`
- **Loading states** shown on every call (spinners, text updates)
- **Priority scoring** is rule-based:
  - High = forecast rainfall >30mm OR water level >25mm
  - Medium = forecast 15-30mm OR water level 10-25mm
  - Low = forecast <15mm OR water level <10mm
- **Water level dynamics:**
  - DRN-002 (near Civic Centre): <1mm → ~10mm on simulated refresh
  - Other drains: Fixed or random variations

---

## 📊 Rainfall Forecast Data

**Delhi Coordinates:** 28.6139° N, 77.2090° E  
**API:** `https://api.open-meteo.com/v1/forecast?latitude=28.6139&longitude=77.2090&daily=precipitation_sum&timezone=Asia/Kolkata`

**Sample 7-Day Forecast:**
| Date | Precipitation | Risk |
|------|-------|------|
| 2025-06-01 | 32mm | 🔴 High |
| 2025-06-02 | 24mm | 🟡 Medium |
| 2025-06-03 | 18mm | 🟡 Medium |
| 2025-06-04 | 25mm | 🟡 Medium |
| 2025-06-05 | 28mm | 🟡 Medium |
| 2025-06-06 | 35mm | 🔴 High |
| 2025-06-07 | 5mm | 🟢 Low |

---

## 🛠️ Setup & Development

### Prerequisites
- Node.js 18+
- npm or yarn

### Installation
```bash
git clone <repo>
cd nagrik-aqua
npm install --legacy-peer-deps
```

### Run Development Server
```bash
npm run dev
# http://localhost:3000
```

### Build for Production
```bash
npm run build
npm run start
```

### Seed Demo Data
```bash
node scripts/seed-data.js
```

### Merge GIS Layers (Central Delhi only)
```bash
node scripts/merge-geo.js
```

---

## 🎨 Color Coding (UI/UX)

**Drain Status Text:**
- 🔴 **Red (Active):** Water level critical, immediate attention needed
- 🟡 **Amber (Under Observation):** Water level elevated, monitoring
- 🟢 **Green (Resolved):** Drain cleared, normal operation

**Rainfall Risk Text:**
- 🔴 **Red (High):** >30mm, extreme caution
- 🟡 **Amber (Medium):** 15-30mm, prepare measures
- 🟢 **Green (Low):** <15mm, safe conditions

**Alerts:**
- 🔴 **CRITICAL:** Multiple reports from same location
- 🟡 **WARNING:** Unresolved high-risk drains for 48+ hours
- 🔵 **INFO:** District response time delays

---

## 📱 Responsive Design
- Mobile-first Tailwind CSS (max-widths: sm, md, lg, xl)
- Touch-friendly buttons (40px+ tap targets)
- Collapsible sections on small screens
- Map fullscreen on desktop, constrained on mobile

---

## 🚀 Future Enhancements

- **Real-time water sensors:** IoT integration for live drain data
- **SMS/Push alerts:** Notify residents of critical events
- **Predictive modeling:** ML-based rainfall forecasting
- **Community gamification:** Points for verified reports
- **Integration with municipal systems:** Automated work orders
- **Multi-language support:** Hindi, Punjabi, etc.
- **Offline mode:** Cached map + form submission queue

---

## 📄 License
[MIT License] (or specify your license)

---

## 👥 Contributors
Built for **Hack4Delhi** monsoon preparedness initiative.

---

**Last Updated:** June 2025
