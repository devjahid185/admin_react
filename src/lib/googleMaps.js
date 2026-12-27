import { apiRequest } from "./api.js";

const BUILD_TIME_KEY = import.meta.env.VITE_GOOGLE_MAPS_WEB_API_KEY || "";
let settingsPromise = null;

async function resolveGoogleMapsKey() {
  if (!settingsPromise) {
    settingsPromise = apiRequest("/map-settings")
      .then((data) => data?.settings || {})
      .catch((error) => {
        settingsPromise = null;
        if (BUILD_TIME_KEY) return { is_enabled: true, maps_javascript_enabled: true, browser_api_key: BUILD_TIME_KEY };
        throw error;
      });
  }

  const settings = await settingsPromise;
  if (!settings.is_enabled) {
    throw new Error("Google Maps is disabled in Admin > Map Settings.");
  }
  if (!settings.maps_javascript_enabled) {
    throw new Error("Maps JavaScript API is disabled in Admin > Map Settings.");
  }

  const key = String(settings.browser_api_key || BUILD_TIME_KEY || "").trim();
  if (!key) {
    throw new Error("Google Maps browser key is missing in Admin > Map Settings.");
  }
  return key;
}

export async function loadGoogleMaps() {
  if (window.google?.maps) return window.google.maps;
  if (window.__bholavashiGoogleMapsLoading) return window.__bholavashiGoogleMapsLoading;

  window.__bholavashiGoogleMapsLoading = resolveGoogleMapsKey()
    .then((key) => new Promise((resolve, reject) => {
      if (window.google?.maps) {
        resolve(window.google.maps);
        return;
      }

      const existing = document.querySelector("script[data-bholavashi-google-maps]");
      if (existing) {
        existing.addEventListener("load", () => resolve(window.google?.maps), { once: true });
        existing.addEventListener("error", () => reject(new Error("Google map could not be loaded.")), { once: true });
        return;
      }

      const script = document.createElement("script");
      script.dataset.bholavashiGoogleMaps = "true";
      script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(key)}&v=weekly`;
      script.async = true;
      script.defer = true;
      script.onload = () => {
        if (window.google?.maps) resolve(window.google.maps);
        else reject(new Error("Google Maps loaded without the Maps JavaScript API."));
      };
      script.onerror = () => reject(new Error("Google map could not be loaded."));
      document.head.appendChild(script);
    }))
    .catch((error) => {
      window.__bholavashiGoogleMapsLoading = null;
      throw error;
    });

  return window.__bholavashiGoogleMapsLoading;
}

