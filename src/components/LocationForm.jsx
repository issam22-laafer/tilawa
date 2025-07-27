import React from "react";

const LocationForm = ({ location, onLocationChange, onDetectLocation }) => {
  // Updated countries list with focus on Morocco
  const countries = [
    { code: "MA", name: "Morocco" },
    { code: "DZ", name: "Algeria" },
    { code: "TN", name: "Tunisia" },
    { code: "EG", name: "Egypt" },
    { code: "SA", name: "Saudi Arabia" },
    { code: "AE", name: "United Arab Emirates" },
    { code: "TR", name: "Turkey" },
    { code: "FR", name: "France" },
    { code: "ES", name: "Spain" },
    { code: "US", name: "United States" },
    { code: "CA", name: "Canada" },
    { code: "GB", name: "United Kingdom" },
    { code: "DE", name: "Germany" },
    { code: "PK", name: "Pakistan" },
    { code: "ID", name: "Indonesia" },
    { code: "IN", name: "India" },
    { code: "MY", name: "Malaysia" },
    { code: "NG", name: "Nigeria" },
    { code: "CN", name: "China" },
    { code: "JP", name: "Japan" },
  ];

  // Comprehensive list of all Moroccan cities
  const citiesByCountry = {
    // Morocco - Comprehensive list from official sources :cite[1]:cite[3]:cite[7]
    MA: [
      // Major cities (population > 100,000)
      "Casablanca",
      "Tangier",
      "Fes",
      "Marrakesh",
      "Salé",
      "Meknes",
      "Rabat",
      "Oujda",
      "Kenitra",
      "Agadir",
      "Tetouan",
      "Temara",
      "Safi",
      "Mohammedia",
      "Khouribga",
      "El Jadida",
      "Beni Mellal",
      "Aït Melloul",
      "Nador",
      "Taza",
      "Settat",
      "Berrechid",
      "Khemisset",
      "Inezgane",
      "Ksar El Kebir",
      "Larache",
      "Guelmim",
      "Khenifra",
      "Berkane",
      "Taourirt",
      "Bouskoura",
      "Fquih Ben Salah",
      "Oued Zem",
      "El Kelaa Des Sraghna",
      "Sidi Slimane",
      "Errachidia",
      "Guercif",
      "Ben Guerir",
      "Tifelt",
      "Sefrou",
      "Fnideq",
      "Sidi Kacem",
      "Tiznit",
      "Tan-Tan",
      "Ouarzazate",
      "Youssoufia",
      "Al Hoceima",
      "Azrou",
      "Midelt",
      "Dakhla",

      // Medium cities (population 50,000-100,000)
      "Drargua",
      "Lahraouyine",
      "Martil",
      "Ain Harrouda",
      "Suq as-Sabt Awlad an-Nama",
      "Skhirat",
      "Ouazzane",
      "Benslimane",
      "Beni Ansar",
      "M'diq",
      "Sidi Bennour",
      "Chefchaouen",
      "Taroudant",
      "Essaouira",
      "Oulad Teima",
      "Jerada",
      "Souk El Arbaa",
      "Boujad",
      "Kasbat Tadla",
      "Lqliaa",
      "Azemmour",
      "Tinghir",
      "Zagora",
      "Smara",

      // Smaller towns and regional centers
      "Figuig",
      "Ifrane",
      "Mirleft",
      "Asilah",
      "Azilal",
      "Arfoud",
      "Demnate",
      "El Hajeb",
      "Goulmima",
      "Imzouren",
      "Missour",
      "Oualidia",
      "Rissani",
      "Saidia",
      "Selouane",
      "Tafraout",
      "Tahla",
      "Taounate",
      "Tata",
      "Tiddas",
      "Zaio",
      "Zaouiat Cheikh",
      "Assa",
      "Bir Lehlou",
      "Bouarfa",
      "Chichaoua",
      "Had Kourt",
      "Mechra Bel Ksiri",
      "Oulmes",
      "Sidi Rahhal",
      "Sidi Yahya El Gharb",
      "Tizguine",
      "Touissite",
      "Zeghanghane",
    ],

    // Algeria :cite[1]:cite[7]
    DZ: [
      "Algiers",
      "Oran",
      "Constantine",
      "Annaba",
      "Batna",
      "Blida",
      "Setif",
      "Chlef",
      "Djelfa",
      "Tebessa",
      "Biskra",
      "Tiaret",
    ],

    // Tunisia :cite[1]:cite[6]
    TN: [
      "Tunis",
      "Sfax",
      "Sousse",
      "Kairouan",
      "Bizerte",
      "Gabès",
      "Ariana",
      "Gafsa",
      "Monastir",
      "Djerba",
    ],

    // Egypt :cite[1]:cite[4]
    EG: [
      "Cairo",
      "Alexandria",
      "Giza",
      "Luxor",
      "Aswan",
      "Port Said",
      "Suez",
      "Mansoura",
      "Tanta",
      "Ismailia",
      "Faiyum",
    ],

    // Saudi Arabia :cite[4]:cite[8]
    SA: [
      "Riyadh",
      "Jeddah",
      "Mecca",
      "Medina",
      "Dammam",
      "Tabuk",
      "Taif",
      "Khobar",
      "Abha",
      "Buraidah",
    ],

    // United Arab Emirates :cite[4]
    AE: [
      "Dubai",
      "Abu Dhabi",
      "Sharjah",
      "Al Ain",
      "Ajman",
      "Ras Al Khaimah",
      "Fujairah",
      "Umm Al Quwain",
    ],

    // Turkey :cite[4]:cite[8]
    TR: [
      "Istanbul",
      "Ankara",
      "Izmir",
      "Bursa",
      "Adana",
      "Antalya",
      "Konya",
      "Gaziantep",
      "Kayseri",
      "Mersin",
    ],

    // Expanded countries
    FR: [
      "Paris",
      "Marseille",
      "Lyon",
      "Toulouse",
      "Nice",
      "Nantes",
      "Strasbourg",
      "Montpellier",
      "Bordeaux",
      "Lille",
    ],
    ES: [
      "Madrid",
      "Barcelona",
      "Valencia",
      "Seville",
      "Zaragoza",
      "Malaga",
      "Murcia",
      "Palma",
      "Bilbao",
      "Alicante",
    ],
    US: [
      "New York",
      "Los Angeles",
      "Chicago",
      "Houston",
      "Phoenix",
      "Philadelphia",
      "San Antonio",
      "San Diego",
      "Dallas",
      "San Jose",
    ],
    CA: [
      "Toronto",
      "Montreal",
      "Vancouver",
      "Calgary",
      "Edmonton",
      "Ottawa",
      "Winnipeg",
      "Quebec City",
      "Hamilton",
      "Halifax",
    ],
    GB: [
      "London",
      "Birmingham",
      "Manchester",
      "Glasgow",
      "Liverpool",
      "Bristol",
      "Sheffield",
      "Leeds",
      "Edinburgh",
      "Leicester",
    ],
    DE: [
      "Berlin",
      "Hamburg",
      "Munich",
      "Cologne",
      "Frankfurt",
      "Stuttgart",
      "Düsseldorf",
      "Dortmund",
      "Essen",
      "Leipzig",
    ],

    // Newly added countries
    ID: [
      "Jakarta",
      "Surabaya",
      "Bandung",
      "Medan",
      "Bekasi",
      "Makassar",
      "Semarang",
      "Palembang",
      "Depok",
      "Tangerang",
    ],
    PK: [
      "Karachi",
      "Lahore",
      "Faisalabad",
      "Rawalpindi",
      "Islamabad",
      "Multan",
      "Gujranwala",
      "Peshawar",
      "Quetta",
      "Sialkot",
    ],
    IN: [
      "Mumbai",
      "Delhi",
      "Bangalore",
      "Hyderabad",
      "Chennai",
      "Kolkata",
      "Ahmedabad",
      "Pune",
      "Jaipur",
      "Surat",
    ],
    NG: [
      "Lagos",
      "Abuja",
      "Kano",
      "Ibadan",
      "Port Harcourt",
      "Benin City",
      "Maiduguri",
      "Zaria",
      "Aba",
      "Jos",
    ],
    CN: [
      "Beijing",
      "Shanghai",
      "Guangzhou",
      "Shenzhen",
      "Chengdu",
      "Chongqing",
      "Tianjin",
      "Wuhan",
      "Xi'an",
      "Hangzhou",
    ],
    JP: [
      "Tokyo",
      "Yokohama",
      "Osaka",
      "Nagoya",
      "Sapporo",
      "Kobe",
      "Kyoto",
      "Fukuoka",
      "Kawasaki",
      "Saitama",
    ],
    BR: [
      "São Paulo",
      "Rio de Janeiro",
      "Brasília",
      "Salvador",
      "Fortaleza",
      "Belo Horizonte",
      "Manaus",
      "Curitiba",
      "Recife",
      "Porto Alegre",
    ],
    RU: [
      "Moscow",
      "Saint Petersburg",
      "Novosibirsk",
      "Yekaterinburg",
      "Kazan",
      "Nizhny Novgorod",
      "Chelyabinsk",
      "Samara",
      "Omsk",
      "Rostov-on-Don",
    ],
    ZA: [
      "Johannesburg",
      "Cape Town",
      "Durban",
      "Pretoria",
      "Port Elizabeth",
      "Bloemfontein",
      "East London",
      "Pietermaritzburg",
      "Kimberley",
      "Polokwane",
    ],
    MX: [
      "Mexico City",
      "Guadalajara",
      "Monterrey",
      "Puebla",
      "Tijuana",
      "León",
      "Ciudad Juárez",
      "Zapopan",
      "Monclova",
      "Chihuahua",
    ],
  };

  const handleCountryChange = (e) => {
    const countryCode = e.target.value;
    const country = countries.find((c) => c.code === countryCode)?.name || "";
    onLocationChange({ city: "", country });
  };

  const handleCityChange = (e) => {
    const newCity = e.target.value;
    onLocationChange({ ...location, city: newCity });
  };

  return (
    <div dir="rtl" className=" p-5 rounded-lg border-2 border-white ">
      <h3 className="text-lg font-medium text-white  mb-4">إعدادات الموقع</h3>

      <div className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-white  mb-1">
            دولة
          </label>
          <select
            value={
              countries.find((c) => c.name === location.country)?.code || ""
            }
            onChange={handleCountryChange}
            className="w-full px-3 py-2 border border-white  text-white rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
          >
            <option value="">Select a country</option>
            {countries.map((country) => (
              <option
                key={country.code}
                className="text-black"
                value={country.code}
              >
                {country.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-white  mb-1">
            مدينة
          </label>
          <select
            value={location.city}
            onChange={handleCityChange}
            disabled={!location.country}
            className="w-full px-3 py-2 border text-white border-white  rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 disabled:bg-white "
          >
            <option className="text-black" value="">
             اختر مدينة
            </option>
            {location.country === "Morocco" ? (
              // Grouped by region for better organization
              <>
                <optgroup className="text-black" label="Northern Morocco">
                  {[
                    "Tangier",
                    "Tetouan",
                    "Al Hoceima",
                    "Chefchaouen",
                    "Larache",
                    "Fnideq",
                    "M'diq",
                    "Martil",
                  ].map((city) => (
                    <option className="text-black" key={city} value={city}>
                      {city}
                    </option>
                  ))}
                </optgroup>
                <optgroup className="text-black" label="Central Morocco">
                  {[
                    "Casablanca",
                    "Rabat",
                    "Salé",
                    "Fes",
                    "Meknes",
                    "Kenitra",
                    "Temara",
                    "Mohammedia",
                    "Sidi Kacem",
                    "Sidi Slimane",
                    "Skhirat",
                  ].map((city) => (
                    <option key={city} value={city}>
                      {city}
                    </option>
                  ))}
                </optgroup>
                <optgroup className="text-black" label="Southern Morocco">
                  {[
                    "Agadir",
                    "Marrakesh",
                    "Ouarzazate",
                    "Safi",
                    "El Jadida",
                    "Taroudant",
                    "Tiznit",
                    "Tinghir",
                    "Zagora",
                    "Dakhla",
                    "Laayoune",
                  ].map((city) => (
                    <option key={city} value={city}>
                      {city}
                    </option>
                  ))}
                </optgroup>
                <optgroup className="text-black" label="Eastern Morocco">
                  {[
                    "Oujda",
                    "Nador",
                    "Berkane",
                    "Taourirt",
                    "Figuig",
                    "Jerada",
                    "Guercif",
                    "Midelt",
                    "Errachidia",
                  ].map((city) => (
                    <option className="text-black" key={city} value={city}>
                      {city}
                    </option>
                  ))}
                </optgroup>
                <optgroup className="text-black" label="Western Morocco">
                  {[
                    "Khouribga",
                    "Settat",
                    "Berrechid",
                    "Bouskoura",
                    "Ben Guerir",
                    "Youssoufia",
                    "Sidi Bennour",
                    "El Kelaa des Sraghna",
                  ].map((city) => (
                    <option className="text-black" key={city} value={city}>
                      {city}
                    </option>
                  ))}
                </optgroup>
                <optgroup className="text-black" label="Atlas Mountains">
                  {[
                    "Ifrane",
                    "Azrou",
                    "Khenifra",
                    "Beni Mellal",
                    "Midelt",
                    "Azilal",
                    "Tafraout",
                  ].map((city) => (
                    <option className="text-black" key={city} value={city}>
                      {city}
                    </option>
                  ))}
                </optgroup>
              </>
            ) : (
              location.country &&
              citiesByCountry[
                countries.find((c) => c.name === location.country)?.code || ""
              ]?.map((city) => (
                <option className="text-black" key={city} value={city}>
                  {city}
                </option>
              ))
            )}
          </select>
        </div>

        <div className="pt-2">
          <button
            onClick={onDetectLocation}
            className="w-full flex items-center justify-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="h-5 w-5 mr-2"
              viewBox="0 0 20 20"
              fill="currentColor"
            >
              <path
                fillRule="evenodd"
                d="M5.05 4.05a7 7 0 119.9 9.9L10 18.9l-4.95-4.95a7 7 0 010-9.9zM10 11a2 2 0 100-4 2 2 0 000 4z"
                clipRule="evenodd"
              />
            </svg>
اكتشاف موقعي تلقائيًا
          </button>
        </div>
      </div>
    </div>
  );
};

export default LocationForm;
