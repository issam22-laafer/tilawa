import React from "react";

const PrayerTimesDisplay = ({
  prayerTimes,
  loading,
  error,
  method,
  country,
}) => {
  const prayerNames = {
    Fajr: "الفجر",
    Sunrise: "شروق الشمس",
    Dhuhr: "الظهر",
    Asr: "العصر",
    Maghrib: "المغرب",
    Isha: "العشاء",
  };

  // Get method name based on ID
  const getMethodName = (methodId) => {
    const methods = {
      0: "Jafari",
      1: "Karachi",
      2: "ISNA",
      3: "MWL",
      4: "Umm al-Qura",
      5: "Egyptian",
      7: "Tehran",
      13: "Diyanet",
    };
    return methods[methodId] || "Standard";
  };

  if (error) {
    return (
      <div className="bg-white p-6 rounded-lg border border-red-200">
        <div className="text-red-600 text-center py-8">{error}</div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="bg-white p-6 rounded-lg border border-gray-200">
        <div className="flex justify-center py-10">
          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
        </div>
        <p className="text-center text-gray-600 mt-4">
          Detecting location and loading prayer times...
        </p>
      </div>
    );
  }

  if (!prayerTimes) {
    return (
      <div className="bg-white p-6 rounded-lg border-2 border-white">
        <p className="text-center text-gray-600 py-8">
          Enter your location to view prayer times
        </p>
      </div>
    );
  }

  return (
    <div
      dir="rtl"
      className=" p-6 rounded-lg border-2 border-white"
    >
      <h2 className="text-xl font-bold text-white mb-4">أوقات الصلاة اليوم</h2>

      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
        {Object.entries(prayerNames).map(([key, name]) => (
          <div
            key={key}
            className="p-4 rounded-lg bg-gradient-to-r from-blue-50 to-blue-50 border border-blue-100"
          >
            <div className="font-medium text-blue-800">{name}</div>
            <div className="text-2xl font-bold mt-1 text-gray-800">
              {prayerTimes[key]}
            </div>
          </div>
        ))}
      </div>

        {/* <div className="mt-6 pt-4 border-t border-gray-100">
          <div className="flex justify-between">
            <span className="text-white">طريقة الحساب:</span>
            <span className="font-medium text-blue-200">
              {country === "Morocco"
                ? "Moroccan Ministry of Awqaf"
                : getMethodName(method)}
            </span>
          </div>
          {country === "Morocco" && (
            <div className="flex justify-between mt-2">
              <span className="text-white">Parameters:</span>
              <span className="font-medium text-blue-200">
                Fajr: 19.5°, Isha: 17.5°
              </span>
            </div>
          )}
          <div className="flex justify-between mt-2">
            <span className="text-white">Timezone:</span>
            <span className="font-medium text-blue-200">Auto-detected</span>
          </div>
        </div> */}
    </div>
  );
};

export default PrayerTimesDisplay;
