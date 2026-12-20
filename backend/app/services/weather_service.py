"""Live weather service using Open-Meteo (free, no API key required) with optional OpenWeatherMap."""

from __future__ import annotations

from typing import Any

import httpx

WMO_CODES: dict[int, tuple[str, str]] = {
    0: ("Clear Sky", "clear"),
    1: ("Mainly Clear", "clear"),
    2: ("Partly Cloudy", "partly-cloudy"),
    3: ("Overcast", "cloudy"),
    45: ("Foggy", "fog"),
    48: ("Depositing Rime Fog", "fog"),
    51: ("Light Drizzle", "drizzle"),
    53: ("Moderate Drizzle", "drizzle"),
    55: ("Dense Drizzle", "drizzle"),
    61: ("Slight Rain", "rain"),
    63: ("Moderate Rain", "rain"),
    65: ("Heavy Rain", "heavy-rain"),
    71: ("Slight Snow", "snow"),
    73: ("Moderate Snow", "snow"),
    75: ("Heavy Snow", "snow"),
    80: ("Slight Rain Showers", "rain"),
    81: ("Moderate Rain Showers", "rain"),
    82: ("Violent Rain Showers", "heavy-rain"),
    95: ("Thunderstorm", "storm"),
    96: ("Thunderstorm with Hail", "storm"),
    99: ("Severe Thunderstorm", "storm"),
}


def _build_farming_advisory(temp: float, humidity: float, precip: float, wind: float) -> list[dict[str, str]]:
    advisories = []
    if precip >= 5.0:
        advisories.append({"level": "warning", "title": "Heavy Rain Active", "text": "Delay spraying and fertilizer spreading to avoid wash-off and runoff; inspect drainage channels."})
    elif precip > 0.2:
        advisories.append({"level": "info", "title": "Light Precipitation", "text": "Hold irrigation schedules and allow natural rainfall to recharge root-zone moisture."})
    else:
        advisories.append({"level": "good", "title": "Dry Conditions", "text": "Suitable window for field scouting and timely harvest operations if foliage is dry."})

    if wind >= 22:
        advisories.append({"level": "warning", "title": "Elevated Wind Speed", "text": "Avoid foliar spraying due to drift risk; check staking on tall vines and banana crops."})
    elif humidity >= 82 and temp >= 18:
        advisories.append({"level": "warning", "title": "High Humidity — Disease Watch", "text": "Warm, humid conditions favor fungal blights and mildew. Inspect leaf undersides regularly."})

    if temp >= 35:
        advisories.append({"level": "warning", "title": "Heat Stress Risk", "text": "Prefer early morning or evening irrigation and maintain organic mulch to protect soil moisture."})

    return advisories


async def fetch_weather(location: str) -> dict[str, Any]:
    clean_location = location.strip()
    if not clean_location:
        raise ValueError("Please provide a city, district, or region name.")

    async with httpx.AsyncClient(timeout=12.0) as client:
        # Step 1: Geocode location via Open-Meteo Geocoding API
        geo_resp = await client.get(
            "https://geocoding-api.open-meteo.com/v1/search",
            params={"name": clean_location, "count": 1, "language": "en", "format": "json"},
        )
        geo_resp.raise_for_status()
        geo_data = geo_resp.json()
        results = geo_data.get("results") or []
        if not results:
            raise LookupError(f"Could not find location '{clean_location}'. Try a nearby major city or town.")

        place = results[0]
        lat = place["latitude"]
        lon = place["longitude"]
        resolved_name = ", ".join(
            part for part in [place.get("name"), place.get("admin1"), place.get("country")] if part
        )

        # Step 2: Fetch current, hourly, and 7-day daily forecast via Open-Meteo Forecast API
        wx_resp = await client.get(
            "https://api.open-meteo.com/v1/forecast",
            params={
                "latitude": lat,
                "longitude": lon,
                "current": "temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,rain,weather_code,cloud_cover,wind_speed_10m",
                "hourly": "temperature_2m,relative_humidity_2m,precipitation,precipitation_probability",
                "daily": "weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max,wind_speed_10m_max",
                "timezone": "auto",
                "forecast_days": 7,
            },
        )
        wx_resp.raise_for_status()
        wx = wx_resp.json()

    current = wx.get("current", {})
    hourly = wx.get("hourly", {})
    daily = wx.get("daily", {})

    code = int(current.get("weather_code", 0))
    condition_label, condition_icon = WMO_CODES.get(code, ("Partly Cloudy", "partly-cloudy"))

    temp = float(current.get("temperature_2m", 0.0))
    humidity = float(current.get("relative_humidity_2m", 0.0))
    precip = float(current.get("precipitation", 0.0))
    wind = float(current.get("wind_speed_10m", 0.0))

    # Next 24 hours series for Recharts
    hourly_times = hourly.get("time", [])[:24]
    hourly_temp = hourly.get("temperature_2m", [])[:24]
    hourly_rain = hourly.get("precipitation", [])[:24]
    hourly_prob = hourly.get("precipitation_probability", [])[:24]
    hourly_hum = hourly.get("relative_humidity_2m", [])[:24]

    hourly_series = [
        {
            "time": t.split("T")[-1][:5] if "T" in t else t,
            "temperature": round(float(ht), 1),
            "rainfall": round(float(hr), 2),
            "rain_probability": int(hp or 0),
            "humidity": round(float(hh), 0),
        }
        for t, ht, hr, hp, hh in zip(hourly_times, hourly_temp, hourly_rain, hourly_prob, hourly_hum)
    ]

    daily_forecast = []
    for d, dc, tmax, tmin, psum, pprob, wmax in zip(
        daily.get("time", []),
        daily.get("weather_code", []),
        daily.get("temperature_2m_max", []),
        daily.get("temperature_2m_min", []),
        daily.get("precipitation_sum", []),
        daily.get("precipitation_probability_max", []),
        daily.get("wind_speed_10m_max", []),
    ):
        lbl, icon = WMO_CODES.get(int(dc), ("Partly Cloudy", "partly-cloudy"))
        daily_forecast.append(
            {
                "date": d,
                "condition": lbl,
                "icon": icon,
                "temp_max": round(float(tmax), 1),
                "temp_min": round(float(tmin), 1),
                "rainfall_mm": round(float(psum), 1),
                "rain_probability": int(pprob or 0),
                "wind_max_kmh": round(float(wmax), 1),
            }
        )

    weekly_rain_total = round(sum(item["rainfall_mm"] for item in daily_forecast), 1)

    return {
        "source": "Open-Meteo Live Weather API",
        "location": resolved_name,
        "latitude": round(float(lat), 4),
        "longitude": round(float(lon), 4),
        "timezone": wx.get("timezone", "UTC"),
        "observed_at": current.get("time"),
        "current": {
            "temperature": round(temp, 1),
            "feels_like": round(float(current.get("apparent_temperature", temp)), 1),
            "humidity": round(humidity, 0),
            "rainfall_mm": round(precip, 2),
            "cloud_cover": round(float(current.get("cloud_cover", 0)), 0),
            "wind_speed_kmh": round(wind, 1),
            "condition": condition_label,
            "icon": condition_icon,
        },
        "weekly_rainfall_mm": weekly_rain_total,
        "hourly": hourly_series,
        "daily": daily_forecast,
        "farming_advisories": _build_farming_advisory(temp, humidity, precip, wind),
    }
