import React, { useEffect, useState } from "react";
import { PlaceholdersAndVanishInputDemo } from "./PlaceholdersAndVanishInputDemo.jsx";
import { Link } from "react-router-dom";

// Utility to clean Surah names
const cleanSurahName = (name) => {
  const diacriticsRegex =
    /[\u064B-\u065F\u0610-\u061A\u06D6-\u06DC\u06DF-\u06E8\u06EA-\u06ED]/g;
  return name
    .replace(diacriticsRegex, "") // remove harakat
    .replace(/^سورة\s*/, "") // remove "سورة" at beginning
    .replace(/ٱ/g, "ا") // normalize ٱ to ا
    .trim();
};

// Custom hook to debounce input value
function useDebounce(value, delay) {
  const [debouncedValue, setDebouncedValue] = useState(value);

  useEffect(() => {
    const handler = setTimeout(() => setDebouncedValue(value), delay);
    return () => clearTimeout(handler);
  }, [value, delay]);

  return debouncedValue;
}

export default function Quran() {
  const [isLoading, setIsLoading] = useState(true);
  const [sowar, setSowar] = useState([]);
  const [search, setSearch] = useState("");

  const debouncedSearch = useDebounce(search, 300); // Debounced value

  useEffect(() => {
    const fetchData = async () => {
      setIsLoading(true);
      try {
        const response = await fetch(
          "https://api.alquran.cloud/v1/quran/ar.asad"
        );
        const result = await response.json();

        const cleanedSurahs = result.data.surahs.map((surah) => ({
          ...surah,
          cleanedName: cleanSurahName(surah.name),
        }));

        setSowar(cleanedSurahs);
      } catch (error) {
        console.log("Error while fetching data from API:", error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
  }, []);

  const handleChange = (e) => {
    setSearch(e.target.value);
  };

  const onSubmit = (e) => {
    e.preventDefault();
  };

  const filteredSowar = sowar.filter(
    (sorah) =>
      sorah.cleanedName.includes(debouncedSearch) ||
      sorah.englishName.toLowerCase().includes(debouncedSearch.toLowerCase()) ||
      sorah.number.toString().includes(debouncedSearch)
  );

  return (
    <div className="min-h-screen  bg-[#1f2125] flex flex-col justify-start items-center">
      <PlaceholdersAndVanishInputDemo
        onChange={handleChange}
        onSubmit={onSubmit}
      />

      {isLoading ? (
        <div className="flex gap-2 mt-8">
          <div className="w-5 h-5 rounded-full animate-bounce bg-white"></div>
          <div className="w-5 h-5 rounded-full animate-bounce [animation-delay:-0.3s] bg-white"></div>
          <div className="w-5 h-5 rounded-full animate-bounce [animation-delay:-0.6s] bg-white"></div>
        </div>
      ) : (
        <div className="w-full max-w-7xl mx-auto my-10 flex-row-reverse justify-center items-center flex flex-wrap">
          {filteredSowar.map((sorah) => (
            <Link
              to={`/sorah/${sorah.number}`}
              key={sorah.number}
              dir="rtl"
              className=" group m-3 sm:w-80 w-full border border-white p-4 rounded-md outline-1 hover:text-blue-400 text-white outline-amber-50 flex items-center justify-between"
            >
              <div
                id="quran"
                className=" text-xl flex flex-col justify-center items-start font-bold"
              >
                <span>{sorah.name}</span>
                <span className="text-sm">{sorah.englishName}</span>
              </div>
              <div className=" flex flex-col justify-center items-center ">
                {sorah.revelationType === "Meccan" ? "مكية" : "مدنية"}
                <span className="text-xs">
                  {sorah.ayahs.length}
                  <span className="mx-1">
                    {sorah.ayahs.length >= 10 ? "آية" : "آيات"}
                  </span>
                </span>
              </div>
              <div className="h-10 w-10 flex items-center justify-center group-hover:bg-blue-400  border-2 rounded-lg bg-white border-amber-50 rotate-45">
                <span className="text-black  group-hover:text-white font-bold -rotate-45">
                  {sorah.number}
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
