// import React, { useState, useEffect } from "react";
// import {
//   Clock,
//   MapPin,
//   Calendar,
//   Globe,
//   Loader2,
//   Sun,
//   Moon,
//   Star,
//   Compass,
//   ChevronDown,
// } from "lucide-react";

// const PrayerTimesApp = () => {
//   const [prayerTimes, setPrayerTimes] = useState(null);
//   const [loading, setLoading] = useState(false);
//   const [loadingLocation, setLoadingLocation] = useState(true);
//   const [selectedCountry, setSelectedCountry] = useState("");
//   const [selectedCity, setSelectedCity] = useState("");
//   const [date, setDate] = useState(new Date().toISOString().split("T")[0]);
//   const [countries, setCountries] = useState([]);
//   const [cities, setCities] = useState([]);
//   const [userLocation, setUserLocation] = useState(null);
//   const [currentPrayer, setCurrentPrayer] = useState(null);

//   // Extended location data with coordinates and timezone info
//   const locationData = {
//     MA: {
//       name: "Morocco",
//       cities: {
//         Casablanca: { lat: 33.5731, lng: -7.5898, timezone: 1 },
//         Rabat: { lat: 34.0209, lng: -6.8416, timezone: 1 },
//         Marrakech: { lat: 31.6295, lng: -7.9811, timezone: 1 },
//         Fes: { lat: 34.0181, lng: -5.0078, timezone: 1 },
//         Tangier: { lat: 35.7673, lng: -5.834, timezone: 1 },
//         Agadir: { lat: 30.4278, lng: -9.5981, timezone: 1 },
//         Meknes: { lat: 33.8935, lng: -5.5473, timezone: 1 },
//         Oujda: { lat: 34.6814, lng: -1.9086, timezone: 1 },
//         Kenitra: { lat: 34.261, lng: -6.5802, timezone: 1 },
//         Tetouan: { lat: 35.5889, lng: -5.3626, timezone: 1 },
//       },
//     },
//     SA: {
//       name: "Saudi Arabia",
//       cities: {
//         Riyadh: { lat: 24.7136, lng: 46.6753, timezone: 3 },
//         Jeddah: { lat: 21.4858, lng: 39.1925, timezone: 3 },
//         Mecca: { lat: 21.3891, lng: 39.8579, timezone: 3 },
//         Medina: { lat: 24.5247, lng: 39.5692, timezone: 3 },
//         Dammam: { lat: 26.4367, lng: 50.1032, timezone: 3 },
//         Taif: { lat: 21.2703, lng: 40.4178, timezone: 3 },
//         Tabuk: { lat: 28.3998, lng: 36.57, timezone: 3 },
//         Khobar: { lat: 26.2172, lng: 50.1971, timezone: 3 },
//       },
//     },
//     AE: {
//       name: "United Arab Emirates",
//       cities: {
//         Dubai: { lat: 25.2048, lng: 55.2708, timezone: 4 },
//         "Abu Dhabi": { lat: 24.2992, lng: 54.6969, timezone: 4 },
//         Sharjah: { lat: 25.3463, lng: 55.4209, timezone: 4 },
//         Ajman: { lat: 25.4052, lng: 55.5136, timezone: 4 },
//         Fujairah: { lat: 25.1164, lng: 56.3424, timezone: 4 },
//         "Ras Al Khaimah": { lat: 25.7889, lng: 55.9433, timezone: 4 },
//       },
//     },
//     EG: {
//       name: "Egypt",
//       cities: {
//         Cairo: { lat: 30.0444, lng: 31.2357, timezone: 2 },
//         Alexandria: { lat: 31.2001, lng: 29.9187, timezone: 2 },
//         Giza: { lat: 30.0131, lng: 31.2089, timezone: 2 },
//         Luxor: { lat: 25.6872, lng: 32.6396, timezone: 2 },
//         Aswan: { lat: 24.0889, lng: 32.8998, timezone: 2 },
//         "Port Said": { lat: 31.2653, lng: 32.3019, timezone: 2 },
//       },
//     },
//     TR: {
//       name: "Turkey",
//       cities: {
//         Istanbul: { lat: 41.0082, lng: 28.9784, timezone: 3 },
//         Ankara: { lat: 39.9334, lng: 32.8597, timezone: 3 },
//         Izmir: { lat: 38.4192, lng: 27.1287, timezone: 3 },
//         Bursa: { lat: 40.1826, lng: 29.0665, timezone: 3 },
//         Antalya: { lat: 36.8969, lng: 30.7133, timezone: 3 },
//         Adana: { lat: 37.0, lng: 35.3213, timezone: 3 },
//       },
//     },
//     PK: {
//       name: "Pakistan",
//       cities: {
//         Karachi: { lat: 24.8607, lng: 67.0011, timezone: 5 },
//         Lahore: { lat: 31.5204, lng: 74.3587, timezone: 5 },
//         Islamabad: { lat: 33.6844, lng: 73.0479, timezone: 5 },
//         Rawalpindi: { lat: 33.5651, lng: 73.0169, timezone: 5 },
//         Faisalabad: { lat: 31.4504, lng: 73.135, timezone: 5 },
//         Multan: { lat: 30.1575, lng: 71.5249, timezone: 5 },
//       },
//     },
//     BD: {
//       name: "Bangladesh",
//       cities: {
//         Dhaka: { lat: 23.8103, lng: 90.4125, timezone: 6 },
//         Chittagong: { lat: 22.3569, lng: 91.7832, timezone: 6 },
//         Sylhet: { lat: 24.8949, lng: 91.8687, timezone: 6 },
//         Rajshahi: { lat: 24.3636, lng: 88.6241, timezone: 6 },
//         Khulna: { lat: 22.8456, lng: 89.5403, timezone: 6 },
//         Barisal: { lat: 22.701, lng: 90.3535, timezone: 6 },
//       },
//     },
//     ID: {
//       name: "Indonesia",
//       cities: {
//         Jakarta: { lat: -6.2088, lng: 106.8456, timezone: 7 },
//         Surabaya: { lat: -7.2575, lng: 112.7521, timezone: 7 },
//         Bandung: { lat: -6.9175, lng: 107.6191, timezone: 7 },
//         Medan: { lat: 3.5952, lng: 98.6722, timezone: 7 },
//         Semarang: { lat: -6.9667, lng: 110.4167, timezone: 7 },
//         Makassar: { lat: -5.1477, lng: 119.4327, timezone: 8 },
//       },
//     },
//     MY: {
//       name: "Malaysia",
//       cities: {
//         "Kuala Lumpur": { lat: 3.139, lng: 101.6869, timezone: 8 },
//         "George Town": { lat: 5.4164, lng: 100.3327, timezone: 8 },
//         Ipoh: { lat: 4.5975, lng: 101.0901, timezone: 8 },
//         "Shah Alam": { lat: 3.0733, lng: 101.5185, timezone: 8 },
//         "Petaling Jaya": { lat: 3.1073, lng: 101.6067, timezone: 8 },
//         "Johor Bahru": { lat: 1.4927, lng: 103.7414, timezone: 8 },
//       },
//     },
//     US: {
//       name: "United States",
//       cities: {
//         "New York": { lat: 40.7128, lng: -74.006, timezone: -5 },
//         "Los Angeles": { lat: 34.0522, lng: -118.2437, timezone: -8 },
//         Chicago: { lat: 41.8781, lng: -87.6298, timezone: -6 },
//         Houston: { lat: 29.7604, lng: -95.3698, timezone: -6 },
//         Phoenix: { lat: 33.4484, lng: -112.074, timezone: -7 },
//         Miami: { lat: 25.7617, lng: -80.1918, timezone: -5 },
//         Seattle: { lat: 47.6062, lng: -122.3321, timezone: -8 },
//         Denver: { lat: 39.7392, lng: -104.9903, timezone: -7 },
//       },
//     },
//     GB: {
//       name: "United Kingdom",
//       cities: {
//         London: { lat: 51.5074, lng: -0.1278, timezone: 0 },
//         Birmingham: { lat: 52.4862, lng: -1.8904, timezone: 0 },
//         Manchester: { lat: 53.4808, lng: -2.2426, timezone: 0 },
//         Leeds: { lat: 53.8008, lng: -1.5491, timezone: 0 },
//         Liverpool: { lat: 53.4084, lng: -2.9916, timezone: 0 },
//         Bristol: { lat: 51.4545, lng: -2.5879, timezone: 0 },
//       },
//     },
//     CA: {
//       name: "Canada",
//       cities: {
//         Toronto: { lat: 43.6532, lng: -79.3832, timezone: -5 },
//         Montreal: { lat: 45.5017, lng: -73.5673, timezone: -5 },
//         Vancouver: { lat: 49.2827, lng: -123.1207, timezone: -8 },
//         Calgary: { lat: 51.0447, lng: -114.0719, timezone: -7 },
//         Edmonton: { lat: 53.5461, lng: -113.4938, timezone: -7 },
//         Ottawa: { lat: 45.4215, lng: -75.6972, timezone: -5 },
//       },
//     },
//     AU: {
//       name: "Australia",
//       cities: {
//         Sydney: { lat: -33.8688, lng: 151.2093, timezone: 10 },
//         Melbourne: { lat: -37.8136, lng: 144.9631, timezone: 10 },
//         Brisbane: { lat: -27.4698, lng: 153.0251, timezone: 10 },
//         Perth: { lat: -31.9505, lng: 115.8605, timezone: 8 },
//         Adelaide: { lat: -34.9285, lng: 138.6007, timezone: 9.5 },
//         Darwin: { lat: -12.4634, lng: 130.8456, timezone: 9.5 },
//       },
//     },
//     FR: {
//       name: "France",
//       cities: {
//         Paris: { lat: 48.8566, lng: 2.3522, timezone: 1 },
//         Marseille: { lat: 43.2965, lng: 5.3698, timezone: 1 },
//         Lyon: { lat: 45.764, lng: 4.8357, timezone: 1 },
//         Toulouse: { lat: 43.6047, lng: 1.4442, timezone: 1 },
//         Nice: { lat: 43.7102, lng: 7.262, timezone: 1 },
//         Nantes: { lat: 47.2184, lng: -1.5536, timezone: 1 },
//       },
//     },
//     DE: {
//       name: "Germany",
//       cities: {
//         Berlin: { lat: 52.52, lng: 13.405, timezone: 1 },
//         Hamburg: { lat: 53.5511, lng: 9.9937, timezone: 1 },
//         Munich: { lat: 48.1351, lng: 11.582, timezone: 1 },
//         Cologne: { lat: 50.9375, lng: 6.9603, timezone: 1 },
//         Frankfurt: { lat: 50.1109, lng: 8.6821, timezone: 1 },
//         Stuttgart: { lat: 48.7758, lng: 9.1829, timezone: 1 },
//       },
//     },
//     IN: {
//       name: "India",
//       cities: {
//         Mumbai: { lat: 19.076, lng: 72.8777, timezone: 5.5 },
//         Delhi: { lat: 28.7041, lng: 77.1025, timezone: 5.5 },
//         Bangalore: { lat: 12.9716, lng: 77.5946, timezone: 5.5 },
//         Hyderabad: { lat: 17.385, lng: 78.4867, timezone: 5.5 },
//         Chennai: { lat: 13.0827, lng: 80.2707, timezone: 5.5 },
//         Kolkata: { lat: 22.5726, lng: 88.3639, timezone: 5.5 },
//         Pune: { lat: 18.5204, lng: 73.8567, timezone: 5.5 },
//         Ahmedabad: { lat: 23.0225, lng: 72.5714, timezone: 5.5 },
//       },
//     },
//   };

//   // Prayer time calculation functions
//   const dtr = (d) => (d * Math.PI) / 180.0;
//   const rtd = (r) => (r * 180.0) / Math.PI;

//   const calculateDistance = (lat1, lng1, lat2, lng2) => {
//     const R = 6371;
//     const dLat = dtr(lat2 - lat1);
//     const dLng = dtr(lng2 - lng1);
//     const a =
//       Math.sin(dLat / 2) * Math.sin(dLat / 2) +
//       Math.cos(dtr(lat1)) *
//         Math.cos(dtr(lat2)) *
//         Math.sin(dLng / 2) *
//         Math.sin(dLng / 2);
//     const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
//     return R * c;
//   };

//   const findClosestCity = (userLat, userLng) => {
//     let closestDistance = Infinity;
//     let closestLocation = null;

//     Object.entries(locationData).forEach(([countryCode, countryData]) => {
//       Object.entries(countryData.cities).forEach(([cityName, cityData]) => {
//         const distance = calculateDistance(
//           userLat,
//           userLng,
//           cityData.lat,
//           cityData.lng
//         );
//         if (distance < closestDistance) {
//           closestDistance = distance;
//           closestLocation = {
//             country: countryCode,
//             city: cityName,
//             distance: distance,
//           };
//         }
//       });
//     });

//     return closestDistance <= 500 ? closestLocation : null;
//   };

//   const detectUserLocation = async () => {
//     try {
//       if (!navigator.geolocation) {
//         throw new Error("Geolocation not supported");
//       }

//       const position = await new Promise((resolve, reject) => {
//         navigator.geolocation.getCurrentPosition(resolve, reject, {
//           timeout: 10000,
//           enableHighAccuracy: true,
//         });
//       });

//       const { latitude, longitude } = position.coords;
//       setUserLocation({ lat: latitude, lng: longitude });

//       const closestLocation = findClosestCity(latitude, longitude);
//       if (closestLocation) {
//         setSelectedCountry(closestLocation.country);
//         setSelectedCity(closestLocation.city);
//         setCities(Object.keys(locationData[closestLocation.country].cities));
//       } else {
//         setSelectedCountry("MA");
//         setSelectedCity("Casablanca");
//         setCities(Object.keys(locationData["MA"].cities));
//       }
//     } catch (error) {
//       console.log("Location detection failed:", error.message);
//       setSelectedCountry("MA");
//       setSelectedCity("Casablanca");
//       setCities(Object.keys(locationData["MA"].cities));
//     }
//   };

//   const fetchCountries = async () => {
//     try {
//       setLoadingLocation(true);
//       const response = await fetch(
//         "https://restcountries.com/v3.1/all?fields=name,cca2"
//       );

//       if (!response.ok) {
//         throw new Error("Failed to fetch countries");
//       }

//       const data = await response.json();

//       const availableCountries = data
//         .filter((country) => locationData[country.cca2])
//         .map((country) => ({
//           code: country.cca2,
//           name: country.name.common,
//         }))
//         .sort((a, b) => a.name.localeCompare(b.name));

//       setCountries(availableCountries);
//       await detectUserLocation();
//     } catch (error) {
//       console.error("Error fetching countries:", error);
//       const fallbackCountries = Object.entries(locationData)
//         .map(([code, data]) => ({
//           code,
//           name: data.name,
//         }))
//         .sort((a, b) => a.name.localeCompare(b.name));

//       setCountries(fallbackCountries);
//       setSelectedCountry("MA");
//       setCities(Object.keys(locationData["MA"].cities));
//       setSelectedCity("Casablanca");
//     } finally {
//       setLoadingLocation(false);
//     }
//   };

//   const calculatePrayerTimes = (lat, lng, timezone, targetDate) => {
//     const date = new Date(targetDate);
//     const year = date.getFullYear();
//     const month = date.getMonth() + 1;
//     const day = date.getDate();

//     const a = Math.floor((14 - month) / 12);
//     const y = year - a;
//     const m = month + 12 * a - 3;
//     const jd =
//       day +
//       Math.floor((153 * m + 2) / 5) +
//       365 * y +
//       Math.floor(y / 4) -
//       Math.floor(y / 100) +
//       Math.floor(y / 400) +
//       1721119;

//     const n = jd - 2451545.0;
//     const L = (280.46 + 0.9856474 * n) % 360;
//     const g = dtr((357.528 + 0.9856003 * n) % 360);
//     const lambda = dtr(L + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g));

//     const alpha = rtd(
//       Math.atan2(Math.cos(dtr(23.439)) * Math.sin(lambda), Math.cos(lambda))
//     );
//     const delta = rtd(Math.asin(Math.sin(dtr(23.439)) * Math.sin(lambda)));
//     const equation = (L - alpha) / 15;

//     const fajrAngle = 18;
//     const ishaAngle = 17;
//     const asrShadow = 1;

//     const times = {};

//     const fajrTime =
//       12 -
//       (1 / 15) *
//         rtd(
//           Math.acos(
//             -Math.tan(dtr(lat)) * Math.tan(dtr(delta)) -
//               Math.sin(dtr(fajrAngle)) /
//                 (Math.cos(dtr(lat)) * Math.cos(dtr(delta)))
//           )
//         ) -
//       equation;
//     times.fajr = fajrTime;

//     const sunriseTime =
//       12 -
//       (1 / 15) * rtd(Math.acos(-Math.tan(dtr(lat)) * Math.tan(dtr(delta)))) -
//       equation;
//     times.sunrise = sunriseTime;

//     times.dhuhr = 12 - equation;

//     const asrTime =
//       12 +
//       (1 / 15) *
//         rtd(
//           Math.acos(
//             (Math.sin(
//               Math.atan(1 / (asrShadow + Math.tan(dtr(Math.abs(lat - delta)))))
//             ) -
//               Math.sin(dtr(lat)) * Math.sin(dtr(delta))) /
//               (Math.cos(dtr(lat)) * Math.cos(dtr(delta)))
//           )
//         ) -
//       equation;
//     times.asr = asrTime;

//     const maghribTime =
//       12 +
//       (1 / 15) * rtd(Math.acos(-Math.tan(dtr(lat)) * Math.tan(dtr(delta)))) -
//       equation;
//     times.maghrib = maghribTime;

//     const ishaTime =
//       12 +
//       (1 / 15) *
//         rtd(
//           Math.acos(
//             -Math.tan(dtr(lat)) * Math.tan(dtr(delta)) -
//               Math.sin(dtr(ishaAngle)) /
//                 (Math.cos(dtr(lat)) * Math.cos(dtr(delta)))
//           )
//         ) -
//       equation;
//     times.isha = ishaTime;

//     const formatTime = (timeFloat) => {
//       const adjustedTime = timeFloat + timezone;
//       const hours = Math.floor(adjustedTime);
//       const minutes = Math.floor((adjustedTime - hours) * 60);
//       return `${hours.toString().padStart(2, "0")}:${minutes
//         .toString()
//         .padStart(2, "0")}`;
//     };

//     return {
//       Fajr: formatTime(times.fajr),
//       Sunrise: formatTime(times.sunrise),
//       Dhuhr: formatTime(times.dhuhr),
//       Asr: formatTime(times.asr),
//       Maghrib: formatTime(times.maghrib),
//       Isha: formatTime(times.isha),
//     };
//   };

//   const getHijriDate = (gregorianDate) => {
//     const hijriMonthNames = [
//       { en: "Muharram", ar: "محرم" },
//       { en: "Safar", ar: "صفر" },
//       { en: "Rabi al-awwal", ar: "ربيع الأول" },
//       { en: "Rabi al-thani", ar: "ربيع الثاني" },
//       { en: "Jumada al-awwal", ar: "جمادى الأولى" },
//       { en: "Jumada al-thani", ar: "جمادى الثانية" },
//       { en: "Rajab", ar: "رجب" },
//       { en: "Shaban", ar: "شعبان" },
//       { en: "Ramadan", ar: "رمضان" },
//       { en: "Shawwal", ar: "شوال" },
//       { en: "Dhu al-Qidah", ar: "ذو القعدة" },
//       { en: "Dhu al-Hijjah", ar: "ذو الحجة" },
//     ];

//     const hijriEpoch = new Date("622-07-16");
//     const daysSinceEpoch = Math.floor(
//       (gregorianDate - hijriEpoch) / (1000 * 60 * 60 * 24)
//     );
//     const hijriYear = Math.floor(daysSinceEpoch / 354.37) + 1;
//     const dayInYear = daysSinceEpoch % 354;
//     const hijriMonth = Math.floor(dayInYear / 29.5) + 1;
//     const hijriDay = Math.floor(dayInYear % 29.5) + 1;

//     return {
//       date: hijriDay.toString(),
//       month:
//         hijriMonthNames[Math.min(hijriMonth - 1, 11)] || hijriMonthNames[0],
//       year: hijriYear.toString(),
//     };
//   };

//   const calculateQiblaDirection = (lat, lng) => {
//     const meccaLat = 21.3891;
//     const meccaLng = 39.8579;

//     const dLng = dtr(meccaLng - lng);
//     const y = Math.sin(dLng) * Math.cos(dtr(meccaLat));
//     const x =
//       Math.cos(dtr(lat)) * Math.sin(dtr(meccaLat)) -
//       Math.sin(dtr(lat)) * Math.cos(dtr(meccaLat)) * Math.cos(dLng);

//     let bearing = rtd(Math.atan2(y, x));
//     bearing = (bearing + 360) % 360;

//     return Math.round(bearing);
//   };

//   const getCurrentPrayer = (times) => {
//     const now = new Date();
//     const currentTime = now.getHours() * 60 + now.getMinutes();

//     const prayerMinutes = Object.entries(times).map(([name, time]) => {
//       const [hours, minutes] = time.split(":").map(Number);
//       return { name, minutes: hours * 60 + minutes };
//     });

//     for (let i = 0; i < prayerMinutes.length; i++) {
//       if (currentTime < prayerMinutes[i].minutes) {
//         return i === 0
//           ? prayerMinutes[prayerMinutes.length - 1].name
//           : prayerMinutes[i - 1].name;
//       }
//     }

//     return prayerMinutes[prayerMinutes.length - 1].name;
//   };

//   const calculatePrayerTimesForLocation = () => {
//     if (!selectedCity || !selectedCountry) return;

//     setLoading(true);

//     setTimeout(() => {
//       try {
//         const cityData = locationData[selectedCountry].cities[selectedCity];
//         if (!cityData) {
//           throw new Error("City coordinates not found");
//         }

//         const times = calculatePrayerTimes(
//           cityData.lat,
//           cityData.lng,
//           cityData.timezone,
//           date
//         );
//         const targetDate = new Date(date);
//         const hijriDate = getHijriDate(targetDate);

//         const prayerData = {
//           timings: times,
//           date: {
//             readable: targetDate.toLocaleDateString("en-US", {
//               weekday: "long",
//               year: "numeric",
//               month: "long",
//               day: "numeric",
//             }),
//             hijri: hijriDate,
//           },
//           meta: {
//             latitude: cityData.lat,
//             longitude: cityData.lng,
//             timezone: `UTC${cityData.timezone >= 0 ? "+" : ""}${
//               cityData.timezone
//             }`,
//             method: "Mathematical Calculation",
//             qibla_direction: calculateQiblaDirection(
//               cityData.lat,
//               cityData.lng
//             ),
//           },
//         };

//         setPrayerTimes(prayerData);
//         setCurrentPrayer(getCurrentPrayer(times));
//       } catch (err) {
//         console.error("Prayer times calculation error:", err);
//       } finally {
//         setLoading(false);
//       }
//     }, 500);
//   };

//   useEffect(() => {
//     fetchCountries();
//   }, []);

//   useEffect(() => {
//     if (selectedCountry && selectedCity) {
//       calculatePrayerTimesForLocation();
//     }
//   }, [selectedCountry, selectedCity, date]);

//   const handleCountryChange = (e) => {
//     const newCountry = e.target.value;
//     setSelectedCountry(newCountry);
//     const countryCities = Object.keys(locationData[newCountry].cities);
//     setCities(countryCities);
//     setSelectedCity(countryCities[0] || "");
//   };

//   const prayerIcons = {
//     Fajr: Star,
//     Sunrise: Sun,
//     Dhuhr: Sun,
//     Asr: Sun,
//     Maghrib: Sun,
//     Isha: Moon,
//   };

//   const prayerColors = {
//     Fajr: "from-indigo-600 to-purple-700",
//     Sunrise: "from-amber-500 to-orange-600",
//     Dhuhr: "from-yellow-400 to-amber-500",
//     Asr: "from-orange-400 to-red-500",
//     Maghrib: "from-red-500 to-pink-600",
//     Isha: "from-blue-800 to-indigo-900",
//   };

//   if (loadingLocation) {
//     return (
//       <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-900 to-slate-900 flex items-center justify-center">
//         <div className="text-center space-y-6 w-full flex flex-col justify-center items-center">
//           <div className="relative mx-auto">
//             <div className="w-20 h-20 rounded-full border-4 border-blue-200 border-t-blue-500 animate-spin"></div>
//             <div className="absolute inset-0 w-20 h-20 rounded-full border-4 border-transparent border-r-blue-700 animate-spin"></div>
//           </div>
//           <div className="space-y-2">
//             <h3 className="text-2xl font-bold text-white">تحديد موقعك</h3>
//             <p className="text-slate-300">إعداد أوقات الصلاة لمنطقتك...</p>
//           </div>
//         </div>
//       </div>
//     );
//   }

//   return (
//     <div className="min-h-screen bg-gradient-to-br bg-[#1f2125]">
//       {/* Floating orbs background */}
//       {/* <div className="fixed inset-0 overflow-hidden pointer-events-none">
//         <div className="absolute top-1/4 left-1/4 w-64 h-64 bg-blue-500/10 rounded-full blur-3xl animate-pulse"></div>
//         <div className="absolute top-3/4 right-1/4 w-96 h-96 bg-amber-500/10 rounded-full blur-3xl animate-pulse"></div>
//         <div className="absolute top-1/2 right-1/3 w-48 h-48 bg-purple-500/10 rounded-full blur-2xl animate-pulse"></div>
//       </div> */}

//       <div className="relative  z-10 max-w-7xl mx-auto px-4 py-8">
//         {/* Header */}
//         <div className="text-center mb-12 mt-28">
//           <div className="relative inline-block">
//             <h1 className="md:text-6xl text-4xl font-bold text-white bg-clip-text mb-4">
//               أوقات الصلاة
//             </h1>
//             {/* <div className="absolute -inset-1 bg-gradient-to-r from-blue-600 via-amber-600 to-purple-600 rounded-lg blur opacity-20"></div> */}
//           </div>
//           {/* <p className="text-xl text-slate-300 mb-6">
//             Precise Islamic prayer times with intelligent location detection
//           </p> */}
//           <br />
//           {userLocation && (
//             <div className="inline-flex items-center gap-2 px-4 py-2 bg-blue-500/20 rounded-full backdrop-blur-sm border border-blue-500/30">
//               <div className="w-2 h-2 bg-blue-400 rounded-full animate-pulse"></div>
//               <span className="text-white text-sm font-medium">
//                 تم اكتشاف الموقع تلقائيًا
//               </span>
//             </div>
//           )}
//         </div>

//         {/* Controls */}
//         <div className="mb-12">
//           <div className="backdrop-blur-xl bg-white/5 rounded-3xl border border-white/10 shadow-2xl p-8">
//             <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
//               {/* Country Selection */}
//               <div className="space-y-3">
//                 <label className="flex items-center gap-2 text-white font-semibold text-lg">
//                   <Globe className="w-5 h-5 text-blue-400" />
//                   الدولة
//                 </label>
//                 <div className="relative">
//                   <select
//                     value={selectedCountry}
//                     onChange={handleCountryChange}
//                     className="w-full p-4 rounded-2xl bg-slate-800/50 border border-slate-600/30 text-white backdrop-blur-sm focus:ring-2 focus:ring-blue-400 focus:border-blue-400 transition-all appearance-none cursor-pointer hover:bg-slate-800/70"
//                   >
//                     <option value="" className="bg-slate-800">
//                       إختر الدولة
//                     </option>
//                     {countries.map((country) => (
//                       <option
//                         key={country.code}
//                         value={country.code}
//                         className="bg-slate-800"
//                       >
//                         {country.name}
//                       </option>
//                     ))}
//                   </select>
//                   <ChevronDown className="absolute right-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-slate-400 pointer-events-none" />
//                 </div>
//               </div>

//               {/* City Selection */}
//               <div className="space-y-3">
//                 <label className="flex items-center gap-2 text-white font-semibold text-lg">
//                   <MapPin className="w-5 h-5 text-blue-400" />
//                   المدينة
//                 </label>
//                 <div className="relative">
//                   <select
//                     value={selectedCity}
//                     onChange={(e) => setSelectedCity(e.target.value)}
//                     disabled={!selectedCountry}
//                     className="w-full p-4 rounded-2xl bg-slate-800/50 border border-slate-600/30 text-white backdrop-blur-sm focus:ring-2 focus:ring-blue-400 focus:border-blue-400 transition-all appearance-none cursor-pointer hover:bg-slate-800/70 disabled:opacity-50 disabled:cursor-not-allowed"
//                   >
//                     <option value="" className="bg-slate-800">
//                       إختر المدينة
//                     </option>
//                     {cities.map((city) => (
//                       <option key={city} value={city} className="bg-slate-800">
//                         {city}
//                       </option>
//                     ))}
//                   </select>
//                   <ChevronDown className="absolute right-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-slate-400 pointer-events-none" />
//                 </div>
//               </div>

//               {/* Date Selection */}
//               <div className="space-y-3">
//                 <label className="flex items-center gap-2 text-white font-semibold text-lg">
//                   <Calendar className="w-5 h-5 text-blue-400" />
//                   التاريخ
//                 </label>
//                 <input
//                   type="date"
//                   value={date}
//                   onChange={(e) => setDate(e.target.value)}
//                   className="w-full p-4 rounded-2xl bg-slate-800/50 border border-slate-600/30 text-white backdrop-blur-sm focus:ring-2 focus:ring-blue-400 focus:border-blue-400 transition-all hover:bg-slate-800/70"
//                 />
//               </div>
//             </div>
//           </div>
//         </div>

//         {/* Loading State */}
//         {loading && (
//           <div className="text-center py-16">
//             <div className="relative inline-block">
//               <div className="w-16 h-16 rounded-full border-4 border-blue-200 border-t-blue-500 animate-spin"></div>
//               <div className="absolute inset-0 w-16 h-16 rounded-full border-4 border-transparent border-r-blue-400 animate-spin"></div>
//             </div>
//             <p className="text-slate-300 mt-4 text-lg">
//               حساب أوقات الصلاة بدقة...
//             </p>
//           </div>
//         )}

//         {/* Prayer Times Display */}
//         {prayerTimes && !loading && (
//           <div className="space-y-8">
//             {/* Location and Date Info */}
//             <div className="backdrop-blur-xl bg-gradient-to-r from-slate-800/30 to-slate-700/30 rounded-3xl border border-white/10 shadow-2xl p-8 text-center">
//               <div className="space-y-4">
//                 <h2 className="text-4xl font-bold text-white">
//                   {selectedCity}, {locationData[selectedCountry].name}
//                 </h2>
//                 <div className="flex flex-col md:flex-row items-center justify-center gap-4 text-slate-300">
//                   <div className="flex items-center gap-2">
//                     <Calendar className="w-5 h-5 text-blue-400" />
//                     <span className="text-lg">{prayerTimes.date.readable}</span>
//                   </div>
//                   <div className="hidden md:block w-1 h-1 bg-slate-500 rounded-full"></div>
//                   <div className="flex items-center gap-2">
//                     <span className="text-lg">
//                       {prayerTimes.date.hijri.date}{" "}
//                       {prayerTimes.date.hijri.month.en}{" "}
//                       {prayerTimes.date.hijri.year}H
//                     </span>
//                   </div>
//                 </div>
//                 <div className="flex flex-col md:flex-row items-center justify-center gap-4 text-sm text-slate-400">
//                   <span>
//                     📍{" "}
//                     {locationData[selectedCountry].cities[
//                       selectedCity
//                     ].lat.toFixed(4)}
//                     °,{" "}
//                     {locationData[selectedCountry].cities[
//                       selectedCity
//                     ].lng.toFixed(4)}
//                     °
//                   </span>
//                   {userLocation && (
//                     <>
//                       <div className="hidden md:block w-1 h-1 bg-slate-500 rounded-full"></div>
//                       <span className="text-blue-400">
//                         ✨ الموقع المُكتشف تلقائيًا
//                       </span>
//                     </>
//                   )}
//                 </div>
//               </div>
//             </div>

//             {/* Prayer Times Grid */}
//             <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
//               {Object.entries(prayerTimes.timings).map(([key, time]) => {
//                 const IconComponent = prayerIcons[key];
//                 const isCurrentPrayer = currentPrayer === key;

//                 return (
//                   <div
//                     key={key}
//                     className={`relative overflow-hidden rounded-3xl backdrop-blur-xl border shadow-2xl transition-all duration-500 hover:scale-105 hover:shadow-3xl ${
//                       isCurrentPrayer
//                         ? "bg-gradient-to-br from-blue-500/20 to-white/20 border-blue-400/40 shadow-blue-500/20"
//                         : "bg-white/5 border-white/10 hover:bg-white/10"
//                     }`}
//                   >
//                     {isCurrentPrayer && (
//                       <div className="absolute top-0 right-0 px-3 py-1 bg-blue-500 text-white text-xs font-semibold rounded-bl-xl">
//                         CURRENT
//                       </div>
//                     )}

//                     <div
//                       className={`absolute inset-0 bg-gradient-to-br ${prayerColors[key]} opacity-5`}
//                     ></div>

//                     <div className="relative p-8 text-center space-y-4">
//                       <div
//                         className={`inline-flex p-4 rounded-2xl bg-gradient-to-br ${prayerColors[key]} shadow-lg`}
//                       >
//                         <IconComponent className="w-8 h-8 text-white" />
//                       </div>

//                       <div className="space-y-2">
//                         <h3 className="text-2xl font-bold text-white">
//                           {key === "Fajr"
//                             ? "الفجر"
//                             : key === "Sunrise"
//                             ? "الشروق"
//                             : key === "Dhuhr"
//                             ? "الظهر"
//                             : key === "Asr"
//                             ? "العصر"
//                             : key === "Maghrib"
//                             ? "المغرب"
//                             : key === "Isha"
//                             ? "العشاء"
//                             : ""}
//                         </h3>
//                         <p className="text-4xl font-bold bg-gradient-to-r from-white to-slate-300 bg-clip-text text-transparent">
//                           {time}
//                         </p>
//                       </div>
//                     </div>
//                   </div>
//                 );
//               })}
//             </div>

//             {/* Additional Info */}
//             <div className="backdrop-blur-xl bg-slate-800/20 rounded-3xl border border-white/10 shadow-2xl p-8">
//               <div dir="rtl" className="flex items-center gap-3 mb-6">
//                 <Compass className="w-6 h-6 text-blue-400" />
//                 <h3 className="text-2xl font-bold text-white">تفاصيل الصلاة</h3>
//               </div>

//               <div dir="rtl" className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
//                 <div className="space-y-2">
//                   <p className="text-slate-400 text-sm uppercase tracking-wide">
//                     اتجاه القبلة
//                   </p>
//                   <p className="text-2xl font-bold text-blue-400">
//                     {prayerTimes.meta.qibla_direction}°
//                   </p>
//                 </div>
//                 {/* <div className="space-y-2">
//                   <p className="text-slate-400 text-sm uppercase tracking-wide">
//                     طريقة الحساب
//                   </p>
//                   <p className="text-white font-semibold">
//                     {prayerTimes.meta.method}
//                   </p>
//                 </div> */}
//                 <div className="space-y-2">
//                   <p className="text-slate-400 text-sm uppercase tracking-wide">
//                     المنطقة الزمنية
//                   </p>
//                   <p className="text-white font-semibold">
//                     {prayerTimes.meta.timezone}
//                   </p>
//                 </div>
//                 <div className="space-y-2">
//                   <p className="text-slate-400 text-sm uppercase tracking-wide">
//                     زاوية الفجر
//                   </p>
//                   <p className="text-white font-semibold">18°</p>
//                 </div>
//               </div>

//               <div
//                 dir="rtl"
//                 className="mt-8 p-6 bg-gradient-to-r from-blue-500/10 to-amber-500/10 rounded-2xl border border-blue-500/20"
//               >
//                 <div className="flex items-start gap-3">
//                   <div className="flex-shrink-0 w-2 h-2 bg-blue-400 rounded-full mt-2"></div>
//                   <p className="text-slate-300 leading-relaxed">
//                     {/* Prayer times calculated using precise astronomical
//                     algorithms with automatic location detection. Supports
//                     Morocco and 15+ countries with major cities, ensuring
//                     accurate Islamic prayer schedules worldwide. */}
//                     أوقات الصلاة محسوبة باستخدام خوارزميات فلكية دقيقة مع تحديد
//                     تلقائي للموقع. يدعم التطبيق المغرب وأكثر من 15 دولة ذات مدن
//                     رئيسية، مما يضمن دقة مواعيد الصلاة الإسلامية حول العالم.
//                   </p>
//                 </div>
//               </div>
//             </div>
//           </div>
//         )}

//         {/* Welcome Screen for new users */}
//         {/* {!prayerTimes && !loading && (
//           <div className="backdrop-blur-xl bg-slate-800/20 rounded-3xl border border-white/10 shadow-2xl p-12 text-center">
//             <div className="space-y-8">
//               <div className="relative inline-block">
//                 <div className="w-24 h-24 rounded-3xl bg-gradient-to-br from-blue-500 to-blue-500 flex items-center justify-center shadow-2xl">
//                   <Globe className="w-12 h-12 text-white" />
//                 </div>
//                 <div className="absolute -inset-1 bg-gradient-to-r from-blue-600 to-blue-600 rounded-3xl blur opacity-20"></div>
//               </div>

//               <div className="space-y-4">
//                 <h3 className="text-3xl font-bold text-white">
//                   Welcome to Prayer Times Calculator
//                 </h3>
//                 <p className="text-xl text-slate-300 max-w-2xl mx-auto">
//                   Experience precision Islamic prayer times with intelligent
//                   location detection across {countries.length} countries and
//                   hundreds of cities worldwide.
//                 </p>
//               </div>

//               <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-4xl mx-auto">
//                 <div className="backdrop-blur-sm bg-blue-500/10 p-6 rounded-2xl border border-blue-500/20">
//                   <div className="text-4xl mb-3">🇲🇦</div>
//                   <h4 className="text-white font-bold text-lg mb-2">
//                     Morocco Featured
//                   </h4>
//                   <p className="text-slate-300 text-sm">
//                     Casablanca, Rabat, Marrakech, Fes, and all major Moroccan
//                     cities
//                   </p>
//                 </div>
//                 <div className="backdrop-blur-sm bg-amber-500/10 p-6 rounded-2xl border border-amber-500/20">
//                   <div className="text-4xl mb-3">📍</div>
//                   <h4 className="text-white font-bold text-lg mb-2">
//                     Smart Detection
//                   </h4>
//                   <p className="text-slate-300 text-sm">
//                     Automatic location detection finds your closest city
//                     instantly
//                   </p>
//                 </div>
//                 <div className="backdrop-blur-sm bg-purple-500/10 p-6 rounded-2xl border border-purple-500/20">
//                   <div className="text-4xl mb-3">🌍</div>
//                   <h4 className="text-white font-bold text-lg mb-2">
//                     Global Coverage
//                   </h4>
//                   <p className="text-slate-300 text-sm">
//                     15+ countries including Islamic nations and Western cities
//                   </p>
//                 </div>
//               </div>
//             </div>
//           </div>
//         )} */}
//       </div>
//     </div>
//   );
// };

// export default PrayerTimesApp;

import React, { useState, useEffect } from "react";
import axios from "axios";
import PrayerTimesDisplay from "./PrayerTimesDisplay";
import LocationForm from "./LocationForm";
import MethodSelector from "./MethodSelector";
// import './App.css';

function App() {
  const [prayerTimes, setPrayerTimes] = useState(null);
  const [location, setLocation] = useState({ city: "", country: "" });
  const [coordinates, setCoordinates] = useState({ lat: null, lng: null });
  const [timezone, setTimezone] = useState("");
  const [method, setMethod] = useState(3); // Default to MWL method
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [currentTime, setCurrentTime] = useState("");
  const [nextPrayer, setNextPrayer] = useState({
    name: "",
    time: "",
    remaining: "",
  });
  const [lastPrayer, setLastPrayer] = useState({
    name: "",
    time: "",
    timePassed: "",
  });
  const [prayerCalculating, setPrayerCalculating] = useState(false);

  // Initialize location detection
  useEffect(() => {
    detectLocation();
    const timer = setInterval(() => {
      updateCurrentTime();
      calculateNextPrayer();
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  // Update prayer times when location or method changes
  useEffect(() => {
    if (coordinates.lat && coordinates.lng) {
      fetchPrayerTimes();
    }
  }, [coordinates, method]);

  // Update next prayer when prayer times or calculation method changes
  useEffect(() => {
    if (prayerTimes) {
      calculateNextPrayer();
    }
  }, [prayerTimes, currentTime, method]);

  // Set Morocco-specific calculation method
  useEffect(() => {
    if (location.country === "Morocco") {
      setMethod(5); // Moroccan Ministry of Awqaf method
    }
  }, [location.country]);

  // Detect user location automatically
  const detectLocation = () => {
    setLoading(true);
    setError("");

    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        async (position) => {
          const { latitude, longitude } = position.coords;
          setCoordinates({ lat: latitude, lng: longitude });

          try {
            // Reverse geocode to get city and country
            const response = await axios.get(
              `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}`
            );

            const { address } = response.data;
            setLocation({
              city: address.city || address.town || address.village || "",
              country: address.country || "",
            });
          } catch (error) {
            console.error("Reverse geocoding error:", error);
          }
        },
        (error) => {
          setError("فشل اكتشاف الموقع. يُرجى إدخال موقعك يدويًا.");
          setLoading(false);
        }
      );
    } else {
      setError(
        "Geolocation is not supported by your browser. Please enter your location manually."
      );
      setLoading(false);
    }
  };

  // Fetch prayer times from API
  const fetchPrayerTimes = async () => {
    setLoading(true);
    setError("");

    try {
      const today = new Date();
      const formattedDate = `${today.getDate()}-${
        today.getMonth() + 1
      }-${today.getFullYear()}`;

      // Morocco uses specific method (5) with special adjustments
      const params = {
        latitude: coordinates.lat,
        longitude: coordinates.lng,
        method: location.country === "Morocco" ? 5 : method,
        timezonestring:
          timezone || Intl.DateTimeFormat().resolvedOptions().timeZone,
      };

      // Morocco requires special adjustments
      if (location.country === "Morocco") {
        params.tune = "0,0,0,0,0,0,0,0,0"; // Tuning values for Morocco
      }

      const response = await axios.get(
        "https://api.aladhan.com/v1/timings/" + formattedDate,
        { params }
      );

      const { timings, date, meta } = response.data.data;
      setPrayerTimes(timings);
      setTimezone(meta.timezone);
      setLoading(false);

      // Update location if we have more specific info
      if (!location.city && meta.timezone) {
        const city = meta.timezone.split("/")[1]?.replace("_", " ");
        setLocation((prev) => ({ ...prev, city: city || prev.city }));
      }
    } catch (error) {
      setError("فشل في جلب أوقات الصلاة. يُرجى المحاولة مرة أخرى لاحقًا.");
      setLoading(false);
    }
  };

  // Update current time
  const updateCurrentTime = () => {
    const now = new Date();
    setCurrentTime(
      now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
    );
  };

  // Calculate next prayer and last prayer - fixed to work with method changes
  const calculateNextPrayer = () => {
    if (!prayerTimes || !currentTime) return;

    setPrayerCalculating(true);

    // Add small delay to show loading state
    setTimeout(() => {
      const prayerOrder = ["Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"];

      const now = new Date();
      const today = now.toLocaleDateString("en-CA");
      let nextPrayerFound = false;
      let lastPrayerFound = false;

      // Find next prayer
      for (let i = 0; i < prayerOrder.length; i++) {
        const prayer = prayerOrder[i];
        const prayerTime = new Date(`${today} ${prayerTimes[prayer]}`);

        if (prayerTime > now) {
          // Calculate remaining time for next prayer
          const diffMs = prayerTime - now;
          const diffMins = Math.floor(diffMs / 60000);
          const diffHours = Math.floor(diffMins / 60);
          const remainingMins = diffMins % 60;

          setNextPrayer({
            name: prayer,
            time: prayerTimes[prayer],
            remaining: `${diffHours}h ${remainingMins}m`,
          });
          nextPrayerFound = true;

          // Find last prayer (previous one)
          if (i > 0) {
            const lastPrayerName = prayerOrder[i - 1];
            const lastPrayerTime = new Date(
              `${today} ${prayerTimes[lastPrayerName]}`
            );

            // Calculate time passed since last prayer
            const passedMs = now - lastPrayerTime;
            const passedMins = Math.floor(passedMs / 60000);
            const passedHours = Math.floor(passedMins / 60);
            const remainingPassedMins = passedMins % 60;

            setLastPrayer({
              name: lastPrayerName,
              time: prayerTimes[lastPrayerName],
              timePassed: `${passedHours}h ${remainingPassedMins}m`,
            });
            lastPrayerFound = true;
          } else {
            // If current prayer is Fajr, last prayer was Isha from yesterday
            const yesterday = new Date(now);
            yesterday.setDate(yesterday.getDate() - 1);
            const yesterdayDate = yesterday.toLocaleDateString("en-CA");
            const lastPrayerTime = new Date(
              `${yesterdayDate} ${prayerTimes.Isha}`
            );

            const passedMs = now - lastPrayerTime;
            const passedMins = Math.floor(passedMs / 60000);
            const passedHours = Math.floor(passedMins / 60);
            const remainingPassedMins = passedMins % 60;

            setLastPrayer({
              name: "Isha",
              time: prayerTimes.Isha,
              timePassed: `${passedHours}h ${remainingPassedMins}m`,
            });
            lastPrayerFound = true;
          }
          break;
        }
      }

      // If all prayers passed, next is Fajr of next day and last is Isha of today
      if (!nextPrayerFound) {
        const tomorrow = new Date(now);
        tomorrow.setDate(tomorrow.getDate() + 1);

        setNextPrayer({
          name: "Fajr",
          time: prayerTimes.Fajr,
          remaining: "Until tomorrow",
          isTomorrow: true,
        });

        // Last prayer is Isha of today
        const lastPrayerTime = new Date(`${today} ${prayerTimes.Isha}`);
        const passedMs = now - lastPrayerTime;
        const passedMins = Math.floor(passedMs / 60000);
        const passedHours = Math.floor(passedMins / 60);
        const remainingPassedMins = passedMins % 60;

        setLastPrayer({
          name: "Isha",
          time: prayerTimes.Isha,
          timePassed: `${passedHours}h ${remainingPassedMins}m`,
        });
      }

      setPrayerCalculating(false);
    }, 300); // 300ms delay to show loading
  };

  // Handle manual location change
  const handleLocationChange = (newLocation) => {
    setLocation(newLocation);
    if (newLocation.city && newLocation.country) {
      geocodeLocation(newLocation);
    }
  };

  // Convert city/country to coordinates
  const geocodeLocation = async (loc) => {
    setLoading(true);
    try {
      const response = await axios.get(
        `https://nominatim.openstreetmap.org/search?format=json&q=${loc.city},${loc.country}&limit=1`
      );

      if (response.data && response.data.length > 0) {
        const { lat, lon } = response.data[0];
        setCoordinates({ lat: parseFloat(lat), lng: parseFloat(lon) });
      } else {
        setError("Location not found. Please try again.");
      }
    } catch (error) {
      setError("Failed to convert location to coordinates. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  // Handle manual method change
  const handleMethodChange = (newMethod) => {
    setMethod(newMethod);
  };

  return (
    <div className="min-h-screen bg-[#1f2125]  py-8 px-4 sm:px-6">
      <div className="max-w-4xl mt-24 mx-auto">
        <header className="text-center mb-10">
          <h1 className="text-4xl font-bold text-white mb-2">أوقات الصلاة</h1>
          <p className="text-lg text-white">أوقات الصلاة بناءً على موقعك</p>
          <div
            className="
            relative border  border-red-300  
             flex justify-center items-center gap-2  bg-red-100/90 text-red-700 text-sm p-1 rounded-md mt-4 mx-auto max-w-md shadow-lg 
          "
          >
            قد يوجد فرق يُقارب 5 دقائق بين وقت الصلاة والوقت الظاهر في الموقع
            <span className="dot absolute -top-1 -right-3 w-2 h-2 bg-red-500 rounded-full inline-block mr-2"></span>
          </div>
          {/* <div className="mt-4 flex items-center justify-center">
            <div className="bg-gray-200 border-2 border-dashed rounded-xl w-16 h-16" />
            <div className="ml-4 text-left">
              <p className="font-medium">{currentTime}</p>
              {location.city && (
                <p className="text-sm text-gray-600">
                  {location.city}, {location.country}
                </p>
              )}
            </div>
          </div> */}
        </header>

        <div className="bg- rounded-xl shadow-lg overflow-hidden">
          <div className="mb-3">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="md:col-span-2">
                <PrayerTimesDisplay
                  prayerTimes={prayerTimes}
                  loading={loading}
                  error={error}
                  method={method}
                  country={location.country}
                />
              </div>

              <div className="space-y-6">
                <LocationForm
                  location={location}
                  onLocationChange={handleLocationChange}
                  onDetectLocation={detectLocation}
                />

                {/* <MethodSelector
                  method={method}
                  onMethodChange={handleMethodChange}
                  country={location.country}
                /> */}
              </div>
            </div>
          </div>
          {/* Next Prayer Card */}
          {prayerCalculating || !nextPrayer.name ? (
            <div
              dir="rtl"
              className="mb-6 p-4 rounded-lg border-white border-2"
            >
              <h3 className="text-lg font-medium text-white mb-1">
                الصلاة القادمة
              </h3>
              <div className="flex justify-between items-center">
                <div className="flex items-center gap-3">
                  <div className="animate-pulse">
                    <div className="h-6 bg-gray-300 rounded w-20"></div>
                  </div>
                  <div className="w-1 h-1 bg-white rounded-full"></div>
                  <div className="animate-pulse">
                    <div className="h-6 bg-gray-300 rounded w-16"></div>
                  </div>
                </div>
                <div className="animate-pulse">
                  <div className="h-8 bg-blue-200 rounded-full w-20"></div>
                </div>
              </div>
            </div>
          ) : (
            nextPrayer.name && (
              <div
                dir="rtl"
                className="mb-6 p-4 rounded-lg border-white border-2"
              >
                <h3 className="text-lg font-medium text-white mb-1">
                  الصلاة القادمة
                </h3>
                <div className="flex justify-between items-center">
                  <span className="text-xl flex gap-2 font-bold text-white">
                    {nextPrayer.name === "Fajr"
                      ? "الفجر"
                      : nextPrayer.name === "Sunrise"
                      ? "الشروق"
                      : nextPrayer.name === "Dhuhr"
                      ? "الظهر"
                      : nextPrayer.name === "Asr"
                      ? "العصر"
                      : nextPrayer.name === "Maghrib"
                      ? "المغرب"
                      : nextPrayer.name === "Isha"
                      ? "العشاء"
                      : ""}
                    : <span>{nextPrayer.time}</span>
                  </span>
                  <span className="px-3 py-1 bg-blue-100 text-blue-800 rounded-full">
                    {nextPrayer.remaining}
                  </span>
                </div>
              </div>
            )
          )}

          {/* Last Prayer Card */}
          {prayerCalculating || !lastPrayer.name ? (
            <div
              dir="rtl"
              className="mb-6 p-4 rounded-lg border-white border-2"
            >
              <h3 className="text-lg font-medium text-white mb-1">آخر صلاة</h3>
              <div className="flex justify-between items-center">
                <div className="flex items-center gap-3">
                  <div className="animate-pulse">
                    <div className="h-6 bg-gray-300 rounded w-20"></div>
                  </div>
                  <div className="w-1 h-1 bg-white rounded-full"></div>
                  <div className="animate-pulse">
                    <div className="h-6 bg-gray-300 rounded w-16"></div>
                  </div>
                </div>
                <div className="animate-pulse">
                  <div className="h-8 bg-green-200 rounded-full w-24"></div>
                </div>
              </div>
            </div>
          ) : (
            lastPrayer.name && (
              <div
                dir="rtl"
                className="mb-6 p-4 rounded-lg border-white border-2"
              >
                <h3 className="text-lg font-medium text-white mb-1">آخر صلاة</h3>
                <div className="flex justify-between items-center">
                  <span className="text-xl flex gap-2 font-bold text-white">
                    {lastPrayer.name === "Fajr"
                      ? "الفجر"
                      : lastPrayer.name === "Sunrise"
                      ? "الشروق"
                      : lastPrayer.name === "Dhuhr"
                      ? "الظهر"
                      : lastPrayer.name === "Asr"
                      ? "العصر"
                      : lastPrayer.name === "Maghrib"
                      ? "المغرب"
                      : lastPrayer.name === "Isha"
                      ? "العشاء"
                      : ""}
                    : <span>{lastPrayer.time}</span>
                  </span>
                  <span className="px-3 py-1 bg-green-100 text-green-800 rounded-full">
                    مضى {lastPrayer.timePassed}
                  </span>
                </div>
              </div>
            )
          )}
          {error && (
            <div className="px-6 py-4 bg-red-50 text-red-700 border-t border-red-200">
              {error}
            </div>
          )}
        </div>

        {/* <footer className="mt-10 text-center text-gray-600 text-sm">
          <p>
            Prayer times calculated using the Aladhan API with precision
            algorithms
          </p>
          <p className="mt-2">© {new Date().getFullYear()} Prayer Times App</p>
        </footer> */}
      </div>
    </div>
  );
}

export default App;
