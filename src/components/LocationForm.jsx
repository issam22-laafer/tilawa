import React from "react";

const LocationForm = ({ location, onLocationChange, onDetectLocation }) => {
  // Comprehensive countries list targeting maximum Muslim population and global coverage
  const countries = [
    // Morocco first (main target)
    { code: "MA", name: "Morocco" },

    // Major Islamic countries
    { code: "SA", name: "Saudi Arabia" },
    { code: "AE", name: "United Arab Emirates" },
    { code: "EG", name: "Egypt" },
    { code: "DZ", name: "Algeria" },
    { code: "TN", name: "Tunisia" },
    { code: "LY", name: "Libya" },
    { code: "SD", name: "Sudan" },
    { code: "TR", name: "Turkey" },
    { code: "ID", name: "Indonesia" },
    { code: "MY", name: "Malaysia" },
    { code: "PK", name: "Pakistan" },
    { code: "BD", name: "Bangladesh" },
    { code: "IN", name: "India" },
    { code: "AF", name: "Afghanistan" },
    { code: "IQ", name: "Iraq" },
    { code: "IR", name: "Iran" },
    { code: "SY", name: "Syria" },
    { code: "JO", name: "Jordan" },
    { code: "LB", name: "Lebanon" },
    { code: "PS", name: "Palestine" },
    { code: "KW", name: "Kuwait" },
    { code: "QA", name: "Qatar" },
    { code: "BH", name: "Bahrain" },
    { code: "OM", name: "Oman" },
    { code: "YE", name: "Yemen" },

    // Major African countries with Muslim populations
    { code: "NG", name: "Nigeria" },
    { code: "SN", name: "Senegal" },
    { code: "ML", name: "Mali" },
    { code: "BF", name: "Burkina Faso" },
    { code: "NE", name: "Niger" },
    { code: "TD", name: "Chad" },
    { code: "GM", name: "Gambia" },
    { code: "GN", name: "Guinea" },
    { code: "SL", name: "Sierra Leone" },
    { code: "CI", name: "Côte d'Ivoire" },
    { code: "GH", name: "Ghana" },
    { code: "SO", name: "Somalia" },
    { code: "DJ", name: "Djibouti" },
    { code: "KM", name: "Comoros" },

    // Central Asian countries
    { code: "UZ", name: "Uzbekistan" },
    { code: "KZ", name: "Kazakhstan" },
    { code: "KG", name: "Kyrgyzstan" },
    { code: "TJ", name: "Tajikistan" },
    { code: "TM", name: "Turkmenistan" },
    { code: "AZ", name: "Azerbaijan" },

    // European countries with Muslim communities
    { code: "FR", name: "France" },
    { code: "DE", name: "Germany" },
    { code: "GB", name: "United Kingdom" },
    { code: "NL", name: "Netherlands" },
    { code: "BE", name: "Belgium" },
    { code: "SE", name: "Sweden" },
    { code: "NO", name: "Norway" },
    { code: "DK", name: "Denmark" },
    { code: "ES", name: "Spain" },
    { code: "IT", name: "Italy" },
    { code: "AT", name: "Austria" },
    { code: "CH", name: "Switzerland" },
    { code: "RU", name: "Russia" },
    { code: "BA", name: "Bosnia and Herzegovina" },
    { code: "AL", name: "Albania" },
    { code: "XK", name: "Kosovo" },
    { code: "MK", name: "North Macedonia" },

    // North American countries
    { code: "US", name: "United States" },
    { code: "CA", name: "Canada" },

    // Other major countries
    { code: "BR", name: "Brazil" },
    { code: "AU", name: "Australia" },
    { code: "NZ", name: "New Zealand" },
    { code: "ZA", name: "South Africa" },
    { code: "CN", name: "China" },
    { code: "JP", name: "Japan" },
    { code: "KR", name: "South Korea" },
    { code: "TH", name: "Thailand" },
    { code: "SG", name: "Singapore" },
    { code: "PH", name: "Philippines" },
  ];

  // Comprehensive cities database with focus on Morocco and global coverage
  const citiesByCountry = {
    // MOROCCO - Complete list of all major cities and towns (12 regions, 75 provinces)
    MA: [
      // Grand Casablanca-Settat Region
      "Casablanca",
      "Settat",
      "Berrechid",
      "El Jadida",
      "Azemmour",
      "Sidi Bennour",
      "Oualidia",
      "Zemamra",
      "Lahraouyine",
      "Mohammedia",
      "Bouskoura",
      "Nouaceur",
      "Mediouna",
      "Ben Slimane",
      "Khouribga",
      "Oued Zem",
      "Boujad",
      "Kasbat Tadla",

      // Rabat-Salé-Kénitra Region
      "Rabat",
      "Salé",
      "Kenitra",
      "Sidi Kacem",
      "Sidi Slimane",
      "Khemisset",
      "Rommani",
      "Tiflet",
      "Temara",
      "Skhirat",
      "Harhoura",
      "Ain Aouda",
      "Sidi Yahya Zaer",
      "Sidi Bouknadel",
      "Mehdia",
      "Sala Al Jadida",

      // Marrakech-Safi Region
      "Marrakech",
      "Safi",
      "Essaouira",
      "El Kelaa Des Sraghna",
      "Youssoufia",
      "Chichaoua",
      "Ben Guerir",
      "Rehamna",
      "Al Haouz",
      "Tamanar",
      "Smimou",
      "Ounagha",
      "Ait Daoud",
      "Lalla Takerkoust",
      "Oulad Teima",
      "Tafraout Sidi Ali",

      // Fès-Meknès Region
      "Fes",
      "Meknes",
      "Taza",
      "Sefrou",
      "Azrou",
      "Ifrane",
      "Imouzzer Kandar",
      "El Hajeb",
      "Khénifra",
      "Midelt",
      "Boulemane",
      "Missour",
      "Errachidia",
      "Goulmima",
      "Tinejdad",
      "Jorf",
      "Aoufous",
      "Erfoud",
      "Arfoud",
      "Rissani",

      // Tangier-Tétouan-Al Hoceima Region
      "Tangier",
      "Tetouan",
      "Al Hoceima",
      "Chefchaouen",
      "Larache",
      "Ksar El Kebir",
      "Asilah",
      "Fnideq",
      "M'diq",
      "Martil",
      "Ouazzane",
      "Bni Hadifa",
      "Imzouren",
      "Bni Ansar",
      "Selouane",
      "Zaio",
      "Nador",
      "Berkane",
      "Ahfir",
      "Saïdia",

      // Oriental Region
      "Oujda",
      "Nador",
      "Berkane",
      "Taourirt",
      "Jerada",
      "Bouarfa",
      "Figuig",
      "Ain Bni Mathar",
      "Debdou",
      "El Aioun Sidi Mellouk",
      "Guercif",
      "Tafoughalt",
      "Ahfir",
      "Saïdia",
      "Ras El Ma",
      "Tendrara",
      "Bouanane",

      // Souss-Massa Region
      "Agadir",
      "Inezgane",
      "Aït Melloul",
      "Taroudant",
      "Tiznit",
      "Tafraout",
      "Ouled Teima",
      "Igherm",
      "Taliouine",
      "Tamanar",
      "Mass",
      "Chtouka Ait Baha",
      "Biougra",
      "Oulad Berhil",
      "Lqliaa",
      "Dcheira El Jihadia",
      "Drarga",

      // Drâa-Tafilalet Region
      "Ouarzazate",
      "Tinghir",
      "Zagora",
      "Midelt",
      "Errachidia",
      "Goulmima",
      "Boumalne Dades",
      "Kelaat M'Gouna",
      "Skoura",
      "Tamegroute",
      "M'Hamid El Ghizlane",
      "Alnif",
      "Tinjdad",
      "Erfoud",
      "Merzouga",
      "Rissani",
      "Aoufous",

      // Béni Mellal-Khénifra Region
      "Beni Mellal",
      "Khenifra",
      "Azilal",
      "Fquih Ben Salah",
      "Kasba Tadla",
      "Demnate",
      "Ouaouizeght",
      "Zaouiat Cheikh",
      "Dir El Ksiba",
      "Bzou",
      "Oulad Ayad",
      "Souk Sebt Ouled Nemma",
      "Tanant",
      "Bin el Ouidane",

      // Guelmim-Oued Noun Region
      "Guelmim",
      "Tan-Tan",
      "Sidi Ifni",
      "Bouizakarne",
      "Assa",
      "Zag",
      "Akka",
      "Tata",
      "Foum El Hisn",
      "Taghjijt",
      "El Ouatia",
      "Tiznit",

      // Laâyoune-Sakia El Hamra Region
      "Laayoune",
      "Boujdour",
      "Es-Semara",
      "Tarfaya",
      "El Marsa",
      "Foum El Oued",
      "Haouza",
      "Jraifia",
      "El Aaiun",
      "Smara",

      // Dakhla-Oued Ed-Dahab Region
      "Dakhla",
      "Aousserd",
      "Lagouira",
      "Bir Lehlou",
      "Tichla",
      "Mijik",
      "Bir Anzarane",
      "Gleibat El Foula",
      "Imlili",
      "Aghouinite",

      // Casablanca-Settat (Additional)
      "Tit Mellil",
      "Dar Bouazza",
      "Ain Harrouda",
      "Sidi Moumen",
      "Lissasfa",
      "Hay Hassani",
      "Sidi Bernoussi",
      "Hay Mohammadi",
      "Mers Sultan",

      // Historical and Smaller Cities
      "Volubilis",
      "Moulay Idriss",
      "Salé El Jadida",
      "Hay Riad",
      "Souissi",
      "Agdal",
      "Hassan",
      "Yacoub El Mansour",
      "Takaddoum",
      "Hay Nahda",
      "Aviation",
      "Maâmora",
      "Akkari",
      "Ouled Oujih",
      "Sidi Taibi",
      "Mansouria",
      "Dar El Beida",
      "Lalla Mimouna",
      "Sidi Rahal",
      "Oulad Saleh",
      "Had Soualem",
      "Sidi Hajjaj",
      "El Gara",
      "Jamaat Shaim",
    ],

    // ALGERIA - Major cities and provinces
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
      "Skikda",
      "Sidi Bel Abbes",
      "Guelma",
      "Mostaganem",
      "Tizi Ouzou",
      "Bejaïa",
      "Mascara",
      "Oum El Bouaghi",
      "Laghouat",
      "Bouira",
      "Tlemcen",
      "Ouargla",
      "Bordj Bou Arreridj",
      "Medea",
      "Relizane",
      "El Oued",
      "Saïda",
      "Souk Ahras",
      "Jijel",
      "Mila",
      "Ain Defla",
      "Naama",
      "Ghardaïa",
      "Tissemsilt",
      "El Bayadh",
      "Khenchela",
      "Tipaza",
      "Boumerdes",
      "Tindouf",
      "Adrar",
      "Tamanrasset",
      "Illizi",
      "El Tarf",
      "Ain Temouchent",
    ],

    // TUNISIA - All governorates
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
      "Ben Arous",
      "Kasserine",
      "Medenine",
      "Nabeul",
      "Tataouine",
      "Beja",
      "Jendouba",
      "Mahdia",
      "Manouba",
      "Sidi Bouzid",
      "Siliana",
      "Tozeur",
      "Zaghouan",
      "Kef",
      "Kebili",
      "Djerba",
      "Hammamet",
      "Dougga",
    ],

    // EGYPT - Major cities and governorates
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
      "Zagazig",
      "Assiut",
      "Damietta",
      "Damanhur",
      "Kafr El Sheikh",
      "Qena",
      "Sohag",
      "Hurghada",
      "Sharm El Sheikh",
      "Marsa Alam",
      "Beni Suef",
      "Minya",
      "Ras Gharib",
      "Safaga",
      "El Gouna",
      "Dahab",
      "Nuweiba",
    ],

    // SAUDI ARABIA - Major cities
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
      "Khamis Mushait",
      "Hofuf",
      "Najran",
      "Yanbu",
      "Jubail",
      "Hail",
      "Sakaka",
      "Jizan",
      "Qassim",
      "Al Bahah",
      "Arar",
      "Dhahran",
    ],

    // UNITED ARAB EMIRATES
    AE: [
      "Dubai",
      "Abu Dhabi",
      "Sharjah",
      "Al Ain",
      "Ajman",
      "Ras Al Khaimah",
      "Fujairah",
      "Umm Al Quwain",
      "Kalba",
      "Dibba",
      "Khor Fakkan",
      "Madinat Zayed",
    ],

    // TURKEY - Major cities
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
      "Eskisehir",
      "Diyarbakir",
      "Samsun",
      "Denizli",
      "Malatya",
      "Kahramanmaras",
      "Erzurum",
      "Van",
      "Batman",
      "Elazig",
      "Tekirdağ",
      "Isparta",
    ],

    // INDONESIA - Major cities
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
      "Bogor",
      "Yogyakarta",
      "Malang",
      "Padang",
      "Bandar Lampung",
      "Pekanbaru",
      "Denpasar",
      "Balikpapan",
      "Samarinda",
      "Jambi",
    ],

    // PAKISTAN - Major cities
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
      "Hyderabad",
      "Sargodha",
      "Jhang",
      "Sheikhupura",
      "Larkana",
      "Chiniot",
      "Rahim Yar Khan",
      "Gujrat",
    ],

    // INDIA - Major cities with significant Muslim populations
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
      "Kanpur",
      "Lucknow",
      "Nagpur",
      "Indore",
      "Thane",
      "Bhopal",
      "Visakhapatnam",
      "Pimpri-Chinchwad",
      "Patna",
      "Vadodara",
      "Agra",
      "Ludhiana",
      "Nashik",
      "Faridabad",
      "Meerut",
      "Rajkot",
      "Kalyan-Dombivli",
    ],

    // BANGLADESH - Major cities
    BD: [
      "Dhaka",
      "Chittagong",
      "Sylhet",
      "Rajshahi",
      "Khulna",
      "Barisal",
      "Rangpur",
      "Comilla",
      "Narayanganj",
      "Gazipur",
      "Tongi",
      "Bogra",
      "Mymensingh",
      "Jessore",
    ],

    // MALAYSIA - Major cities
    MY: [
      "Kuala Lumpur",
      "George Town",
      "Ipoh",
      "Shah Alam",
      "Petaling Jaya",
      "Johor Bahru",
      "Malacca",
      "Kota Kinabalu",
      "Kuching",
      "Kota Bharu",
      "Kuantan",
      "Alor Setar",
      "Miri",
      "Sandakan",
      "Tawau",
      "Sibu",
      "Klang",
      "Seremban",
      "Taiping",
    ],

    // FRANCE - Major cities with Muslim communities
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
      "Rennes",
      "Reims",
      "Le Havre",
      "Saint-Étienne",
      "Toulon",
      "Grenoble",
      "Dijon",
      "Angers",
      "Nîmes",
      "Villeurbanne",
      "Cergy",
    ],

    // GERMANY - Major cities with Muslim communities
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
      "Bremen",
      "Dresden",
      "Hanover",
      "Nuremberg",
      "Duisburg",
      "Bochum",
      "Wuppertal",
      "Bielefeld",
      "Bonn",
      "Münster",
      "Mannheim",
    ],

    // UNITED KINGDOM - Major cities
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
      "Coventry",
      "Bradford",
      "Cardiff",
      "Belfast",
      "Nottingham",
      "Hull",
      "Newcastle",
      "Stoke-on-Trent",
      "Southampton",
      "Derby",
    ],

    // UNITED STATES - Major cities with Muslim communities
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
      "Austin",
      "Jacksonville",
      "Fort Worth",
      "Columbus",
      "Charlotte",
      "San Francisco",
      "Indianapolis",
      "Seattle",
      "Denver",
      "Washington",
      "Boston",
      "El Paso",
      "Detroit",
      "Nashville",
      "Memphis",
      "Portland",
      "Oklahoma City",
      "Las Vegas",
      "Louisville",
      "Baltimore",
      "Milwaukee",
      "Albuquerque",
      "Tucson",
      "Fresno",
      "Sacramento",
      "Mesa",
      "Kansas City",
      "Atlanta",
      "Long Beach",
      "Colorado Springs",
      "Raleigh",
      "Miami",
      "Virginia Beach",
      "Omaha",
      "Oakland",
      "Minneapolis",
      "Tulsa",
      "Arlington",
      "Tampa",
      "New Orleans",
      "Wichita",
    ],

    // CANADA - Major cities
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
      "London",
      "Kitchener",
      "St. Catharines",
      "Victoria",
      "Windsor",
      "Oshawa",
      "Saskatoon",
      "Regina",
      "Sherbrooke",
      "Barrie",
    ],

    // NIGERIA - Major cities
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
      "Ilorin",
      "Oyo",
      "Enugu",
      "Abeokuta",
      "Kaduna",
      "Warri",
      "Sokoto",
      "Bauchi",
      "Akure",
      "Calabar",
      "Uyo",
      "Gombe",
      "Yola",
      "Lokoja",
    ],

    // Add more countries as needed...
    // SPAIN, ITALY, NETHERLANDS, BELGIUM, SWEDEN, etc.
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
      "Las Palmas",
      "Córdoba",
      "Valladolid",
      "Vigo",
      "Granada",
      "Oviedo",
      "Vitoria",
      "Elche",
      "Santa Cruz",
      "Badalona",
      "Cartagena",
    ],

    IT: [
      "Rome",
      "Milan",
      "Naples",
      "Turin",
      "Palermo",
      "Genoa",
      "Bologna",
      "Florence",
      "Bari",
      "Catania",
      "Venice",
      "Verona",
      "Messina",
      "Padua",
      "Trieste",
      "Taranto",
      "Brescia",
      "Prato",
      "Parma",
      "Modena",
      "Reggio Calabria",
      "Reggio Emilia",
    ],

    NL: [
      "Amsterdam",
      "Rotterdam",
      "The Hague",
      "Utrecht",
      "Eindhoven",
      "Tilburg",
      "Groningen",
      "Almere",
      "Breda",
      "Nijmegen",
      "Enschede",
      "Haarlem",
      "Arnhem",
      "Zaanstad",
      "Amersfoort",
      "Apeldoorn",
      "s-Hertogenbosch",
      "Hoofddorp",
      "Maastricht",
    ],

    BE: [
      "Brussels",
      "Antwerp",
      "Ghent",
      "Charleroi",
      "Liège",
      "Bruges",
      "Namur",
      "Leuven",
      "Mons",
      "Aalst",
      "Mechelen",
      "La Louvière",
      "Kortrijk",
      "Hasselt",
      "Sint-Niklaas",
      "Ostend",
      "Tournai",
      "Genk",
      "Seraing",
      "Roeselare",
      "Mouscron",
      "Verviers",
    ],

    // RUSSIA - Major cities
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
      "Ufa",
      "Krasnoyarsk",
      "Perm",
      "Voronezh",
      "Volgograd",
      "Krasnodar",
      "Saratov",
      "Tyumen",
      "Tolyatti",
      "Izhevsk",
    ],

    // BRAZIL - Major cities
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
      "Goiânia",
      "Belém",
      "Guarulhos",
      "Campinas",
      "São Luís",
      "Maceió",
      "Duque de Caxias",
      "Natal",
      "Teresina",
      "Campo Grande",
    ],

    // AUSTRALIA - Major cities
    AU: [
      "Sydney",
      "Melbourne",
      "Brisbane",
      "Perth",
      "Adelaide",
      "Gold Coast",
      "Newcastle",
      "Canberra",
      "Sunshine Coast",
      "Wollongong",
      "Geelong",
      "Hobart",
      "Townsville",
      "Cairns",
      "Darwin",
      "Toowoomba",
      "Ballarat",
      "Bendigo",
      "Albury",
      "Launceston",
    ],

    // Add remaining countries...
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
      "Suzhou",
      "Harbin",
      "Qingdao",
      "Dalian",
      "Zhengzhou",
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
      "Hiroshima",
      "Sendai",
      "Kitakyushu",
      "Chiba",
      "Sakai",
    ],

    // Add more Islamic countries
    AF: [
      "Kabul",
      "Kandahar",
      "Herat",
      "Mazar-i-Sharif",
      "Jalalabad",
      "Kunduz",
      "Ghazni",
    ],
    IQ: [
      "Baghdad",
      "Basra",
      "Mosul",
      "Erbil",
      "Najaf",
      "Karbala",
      "Sulaymaniyah",
    ],
    IR: [
      "Tehran",
      "Mashhad",
      "Isfahan",
      "Karaj",
      "Shiraz",
      "Tabriz",
      "Qom",
      "Ahvaz",
    ],
    SY: [
      "Damascus",
      "Aleppo",
      "Homs",
      "Latakia",
      "Hama",
      "Deir ez-Zor",
      "Raqqa",
    ],
    JO: [
      "Amman",
      "Zarqa",
      "Irbid",
      "Russeifa",
      "Quwaysima",
      "Wadi as-Sir",
      "Aqaba",
    ],
    LB: ["Beirut", "Tripoli", "Sidon", "Tyre", "Nabatieh", "Zahlé", "Baalbek"],
    KW: [
      "Kuwait City",
      "Al Ahmadi",
      "Hawalli",
      "As Salimiyah",
      "Sabah as Salim",
    ],
    QA: [
      "Doha",
      "Al Rayyan",
      "Umm Salal",
      "Al Wakrah",
      "Al Khor",
      "Ash Shamal",
    ],
    BH: ["Manama", "Riffa", "Muharraq", "Hamad Town", "A'ali", "Isa Town"],
    OM: ["Muscat", "Seeb", "Salalah", "Bawshar", "Sohar", "As Suwayq", "Ibri"],
    YE: ["Sana'a", "Aden", "Taiz", "Al Hudaydah", "Ibb", "Dhamar", "Mukalla"],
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
            className="w-full px-3 py-2 border text-white border-white  rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 disabled:bg-white disabled:text-gray-500 disabled:cursor-not-allowed"
          >
            <option className="text-black" value="">
              اختر مدينة
            </option>
            {location.country === "Morocco" ? (
              // Comprehensive Morocco cities organized by region for better UX
              <>
                <optgroup
                  className="text-black"
                  label="🏛️ Major Cities (Population > 500K)"
                >
                  {[
                    "Casablanca",
                    "Rabat",
                    "Fes",
                    "Marrakech",
                    "Salé",
                    "Tangier",
                    "Meknes",
                    "Agadir",
                  ].map((city) => (
                    <option className="text-black" key={city} value={city}>
                      {city}
                    </option>
                  ))}
                </optgroup>

                <optgroup
                  className="text-black"
                  label="🌊 Northern Morocco (Tangier-Tétouan-Al Hoceima)"
                >
                  {[
                    "Tangier",
                    "Tetouan",
                    "Al Hoceima",
                    "Chefchaouen",
                    "Larache",
                    "Ksar El Kebir",
                    "Fnideq",
                    "M'diq",
                    "Martil",
                    "Asilah",
                    "Ouazzane",
                    "Bni Hadifa",
                    "Imzouren",
                    "Bni Ansar",
                    "Selouane",
                    "Zaio",
                  ].map((city) => (
                    <option className="text-black" key={city} value={city}>
                      {city}
                    </option>
                  ))}
                </optgroup>

                <optgroup
                  className="text-black"
                  label="🏛️ Central Morocco (Rabat-Salé-Kénitra)"
                >
                  {[
                    "Rabat",
                    "Salé",
                    "Kenitra",
                    "Sidi Kacem",
                    "Sidi Slimane",
                    "Khemisset",
                    "Rommani",
                    "Tiflet",
                    "Temara",
                    "Skhirat",
                    "Harhoura",
                    "Ain Aouda",
                    "Sidi Yahya Zaer",
                    "Sidi Bouknadel",
                    "Mehdia",
                    "Sala Al Jadida",
                  ].map((city) => (
                    <option className="text-black" key={city} value={city}>
                      {city}
                    </option>
                  ))}
                </optgroup>

                <optgroup
                  className="text-black"
                  label="🏭 Economic Capital (Casablanca-Settat)"
                >
                  {[
                    "Casablanca",
                    "Settat",
                    "Berrechid",
                    "El Jadida",
                    "Azemmour",
                    "Sidi Bennour",
                    "Oualidia",
                    "Zemamra",
                    "Lahraouyine",
                    "Mohammedia",
                    "Bouskoura",
                    "Nouaceur",
                    "Mediouna",
                    "Ben Slimane",
                    "Khouribga",
                    "Oued Zem",
                    "Boujad",
                    "Kasbat Tadla",
                    "Tit Mellil",
                    "Dar Bouazza",
                    "Ain Harrouda",
                  ].map((city) => (
                    <option className="text-black" key={city} value={city}>
                      {city}
                    </option>
                  ))}
                </optgroup>

                <optgroup
                  className="text-black"
                  label="🕌 Spiritual Cities (Fès-Meknès)"
                >
                  {[
                    "Fes",
                    "Meknes",
                    "Taza",
                    "Sefrou",
                    "Azrou",
                    "Ifrane",
                    "Imouzzer Kandar",
                    "El Hajeb",
                    "Khénifra",
                    "Midelt",
                    "Boulemane",
                    "Missour",
                    "Errachidia",
                    "Goulmima",
                    "Tinejdad",
                    "Jorf",
                    "Aoufous",
                    "Erfoud",
                    "Arfoud",
                    "Rissani",
                  ].map((city) => (
                    <option className="text-black" key={city} value={city}>
                      {city}
                    </option>
                  ))}
                </optgroup>

                <optgroup
                  className="text-black"
                  label="🏔️ Imperial City (Marrakech-Safi)"
                >
                  {[
                    "Marrakech",
                    "Safi",
                    "Essaouira",
                    "El Kelaa Des Sraghna",
                    "Youssoufia",
                    "Chichaoua",
                    "Ben Guerir",
                    "Rehamna",
                    "Al Haouz",
                    "Tamanar",
                    "Smimou",
                    "Ounagha",
                    "Ait Daoud",
                    "Lalla Takerkoust",
                    "Oulad Teima",
                    "Tafraout Sidi Ali",
                  ].map((city) => (
                    <option className="text-black" key={city} value={city}>
                      {city}
                    </option>
                  ))}
                </optgroup>

                <optgroup
                  className="text-black"
                  label="🌅 Eastern Morocco (Oriental)"
                >
                  {[
                    "Oujda",
                    "Nador",
                    "Berkane",
                    "Taourirt",
                    "Jerada",
                    "Bouarfa",
                    "Figuig",
                    "Ain Bni Mathar",
                    "Debdou",
                    "El Aioun Sidi Mellouk",
                    "Guercif",
                    "Tafoughalt",
                    "Ahfir",
                    "Saïdia",
                    "Ras El Ma",
                    "Tendrara",
                    "Bouanane",
                  ].map((city) => (
                    <option className="text-black" key={city} value={city}>
                      {city}
                    </option>
                  ))}
                </optgroup>

                <optgroup
                  className="text-black"
                  label="🏖️ Atlantic Coast (Souss-Massa)"
                >
                  {[
                    "Agadir",
                    "Inezgane",
                    "Aït Melloul",
                    "Taroudant",
                    "Tiznit",
                    "Tafraout",
                    "Ouled Teima",
                    "Igherm",
                    "Taliouine",
                    "Tamanar",
                    "Mass",
                    "Chtouka Ait Baha",
                    "Biougra",
                    "Oulad Berhil",
                    "Lqliaa",
                    "Dcheira El Jihadia",
                    "Drarga",
                  ].map((city) => (
                    <option className="text-black" key={city} value={city}>
                      {city}
                    </option>
                  ))}
                </optgroup>

                <optgroup
                  className="text-black"
                  label="🏜️ Desert Gateway (Drâa-Tafilalet)"
                >
                  {[
                    "Ouarzazate",
                    "Tinghir",
                    "Zagora",
                    "Midelt",
                    "Errachidia",
                    "Goulmima",
                    "Boumalne Dades",
                    "Kelaat M'Gouna",
                    "Skoura",
                    "Tamegroute",
                    "M'Hamid El Ghizlane",
                    "Alnif",
                    "Tinjdad",
                    "Erfoud",
                    "Merzouga",
                    "Rissani",
                    "Aoufous",
                  ].map((city) => (
                    <option className="text-black" key={city} value={city}>
                      {city}
                    </option>
                  ))}
                </optgroup>

                <optgroup
                  className="text-black"
                  label="🌿 Atlas Mountains (Béni Mellal-Khénifra)"
                >
                  {[
                    "Beni Mellal",
                    "Khenifra",
                    "Azilal",
                    "Fquih Ben Salah",
                    "Kasba Tadla",
                    "Demnate",
                    "Ouaouizeght",
                    "Zaouiat Cheikh",
                    "Dir El Ksiba",
                    "Bzou",
                    "Oulad Ayad",
                    "Souk Sebt Ouled Nemma",
                    "Tanant",
                    "Bin el Ouidane",
                  ].map((city) => (
                    <option className="text-black" key={city} value={city}>
                      {city}
                    </option>
                  ))}
                </optgroup>

                <optgroup
                  className="text-black"
                  label="🐪 Southern Desert (Guelmim-Oued Noun)"
                >
                  {[
                    "Guelmim",
                    "Tan-Tan",
                    "Sidi Ifni",
                    "Bouizakarne",
                    "Assa",
                    "Zag",
                    "Akka",
                    "Tata",
                    "Foum El Hisn",
                    "Taghjijt",
                    "El Ouatia",
                    "Tiznit",
                  ].map((city) => (
                    <option className="text-black" key={city} value={city}>
                      {city}
                    </option>
                  ))}
                </optgroup>

                <optgroup
                  className="text-black"
                  label="🌊 Western Sahara (Laâyoune-Sakia El Hamra)"
                >
                  {[
                    "Laayoune",
                    "Boujdour",
                    "Es-Semara",
                    "Tarfaya",
                    "El Marsa",
                    "Foum El Oued",
                    "Haouza",
                    "Jraifia",
                    "El Aaiun",
                    "Smara",
                  ].map((city) => (
                    <option className="text-black" key={city} value={city}>
                      {city}
                    </option>
                  ))}
                </optgroup>

                <optgroup
                  className="text-black"
                  label="🦎 Southern Coast (Dakhla-Oued Ed-Dahab)"
                >
                  {[
                    "Dakhla",
                    "Aousserd",
                    "Lagouira",
                    "Bir Lehlou",
                    "Tichla",
                    "Mijik",
                    "Bir Anzarane",
                    "Gleibat El Foula",
                    "Imlili",
                    "Aghouinite",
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
