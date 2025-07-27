import React from "react";

const MethodSelector = ({ method, onMethodChange, country }) => {
  const calculationMethods = [
    { id: 0, name: "Jafari (Ithna Ashari)", juristic: "Standard" },
    {
      id: 1,
      name: "Karachi (University of Islamic Sciences)",
      juristic: "Hanafi",
    },
    {
      id: 2,
      name: "ISNA (Islamic Society of North America)",
      juristic: "Standard",
    },
    { id: 3, name: "MWL (Muslim World League)", juristic: "Standard" },
    { id: 4, name: "Umm al-Qura (Makkah)", juristic: "Standard" },
    { id: 5, name: "Egyptian General Authority", juristic: "Standard" },
    { id: 7, name: "University of Tehran", juristic: "Standard" },
    { id: 13, name: "Diyanet İşleri Başkanlığı", juristic: "Hanafi" },
  ];

  return (
    <div className="bg-white p-5 rounded-lg border border-gray-200">
      <h3 className="text-lg font-medium text-gray-800 mb-4">
        Calculation Method
      </h3>

      {country === "Morocco" ? (
        <div className="bg-yellow-50 border-l-4 border-yellow-400 p-4 mb-4">
          <div className="flex">
            <div className="flex-shrink-0">
              <svg
                className="h-5 w-5 text-yellow-400"
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 20 20"
                fill="currentColor"
              >
                <path
                  fillRule="evenodd"
                  d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z"
                  clipRule="evenodd"
                />
              </svg>
            </div>
            <div className="ml-3">
              <p className="text-sm text-yellow-700">
                Morocco uses the{" "}
                <span className="font-bold">
                  Ministry of Awqaf and Islamic Affairs
                </span>{" "}
                calculation method (Egyptian with adjustments).
              </p>
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          {calculationMethods.map((calcMethod) => (
            <div key={calcMethod.id} className="flex items-start">
              <input
                id={`method-${calcMethod.id}`}
                name="calculation-method"
                type="radio"
                checked={method === calcMethod.id}
                onChange={() => onMethodChange(calcMethod.id)}
                className="h-4 w-4 text-blue-600 focus:ring-blue-500 mt-1"
              />
              <label
                htmlFor={`method-${calcMethod.id}`}
                className="ml-3 block text-sm text-gray-700"
              >
                <span className="font-medium">{calcMethod.name}</span>
                <span className="text-xs text-gray-500 block">
                  {calcMethod.juristic} Juristic
                </span>
              </label>
            </div>
          ))}
        </div>
      )}

      <div className="mt-4 pt-4 border-t border-gray-200 text-sm text-gray-600">
        <p>
          <span className="font-medium">Current Method:</span>{" "}
          {country === "Morocco"
            ? "Moroccan Ministry (Egyptian with adjustments)"
            : calculationMethods.find((m) => m.id === method)?.name}
        </p>
        {country === "Morocco" ? (
          <p className="mt-1">Fajr angle: 19.5°, Isha angle: 17.5°</p>
        ) : (
          <p className="mt-1">
            {method === 3
              ? "Fajr angle: 18°, Isha angle: 17°"
              : method === 5
              ? "Fajr angle: 19.5°, Isha angle: 17.5°"
              : method === 4
              ? "Fajr angle: 18.5°, Isha angle: 19°"
              : "Standard angles"}
          </p>
        )}
      </div>
    </div>
  );
};

export default MethodSelector;
