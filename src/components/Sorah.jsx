import React, { useEffect, useRef, useState } from "react";
import { useParams } from "react-router-dom";
import { API_BASE_URL } from "../config/api";

import { IoCloseCircleSharp } from "react-icons/io5";

import { CiPlay1, CiPause1, CiImageOn, CiBoxList } from "react-icons/ci";
import {
  PiSkipBackLight,
  PiSkipForwardLight,
  PiTranslateLight,
  PiNotebookLight,
  PiBookOpen,
} from "react-icons/pi";

export default function Sorah() {
  const [isLoading, setIsLoading] = useState(true);
  const [sorahname, setsorahname] = useState("");
  const [sorahenglishname, setsorahenglishname] = useState("");

  const [sorah, setSorah] = useState([]);
  const [viewMode, setviewMode] = useState("List");
  const [audios, setAudios] = useState([]);

  const [translationopen, settranslationopen] = useState(false);
  const [translationoriginaltext, settranslationoriginaltext] = useState(false);
  const [translationtext, settranslationtext] = useState("");

  const [tafssiropen, settafssiropen] = useState(false);
  const [tafasir, settafasir] = useState([]);
  const [tafasirlanguage, settafasirlanguage] = useState("ar");
  const [tafasirid, settafasirid] = useState(1);
  const [tafsirisloading, settafsirisloading] = useState(true);
  const [tafsiraya, settafsiraya] = useState("");
  const [tafsir, settafsir] = useState("");
  const [tafsirsorahid, settafsirsorahid] = useState();
  const [tafsirayahid, settafsirayahid] = useState("");

  const [readers, setreaders] = useState([]);
  const [reader, setreader] = useState("ar.alafasy");
  const [additionalReaders, setAdditionalReaders] = useState([]);

  const [durations, setDurations] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [wasEnded, setWasEnded] = useState(false); // ⬅️ track if all ayahs ended

  const audioRef = useRef(null);
  const { id } = useParams();

  function getAyahNumberSymbol(number) {
    const symbols = {};
    for (let i = 1; i <= 286; i++) {
      const arabicNumber = i
        .toString()
        .split("")
        .map((digit) => String.fromCharCode(0x0660 + parseInt(digit)))
        .join("");
      symbols[i] = `﴿${arabicNumber}﴾`;
    }
    if (number in symbols) return symbols[number];

    // For larger numbers (auto build)
    const arabicDigits = number
      .toString()
      .split("")
      .map((digit) => String.fromCharCode(0x0660 + parseInt(digit)))
      .join("");

    return `﴿${arabicDigits}﴾`;
  }

  const opentranslation = (id, number, originaltext) => {
    const fetchData = async () => {
      // setIsLoading(true);
      try {
        const response = await fetch(
          `https://api.alquran.cloud/v1/ayah/${id}:${number}/en.asad`
        );
        const result = await response.json();
        settranslationoriginaltext(originaltext);
        settranslationtext(result.data.text);
        settranslationopen(true);

        setSowar(cleanedSurahs);
      } catch (error) {
        console.log("Error while fetching data from API:", error);
      } finally {
        // setIsLoading(false);
      }
    };

    fetchData();
  };

  const fetchtafsir = (sorahid, ayah, tafsirid) => {
    const fetchData = async () => {
      settafsirisloading(true);

      try {
        const tafsirResponse = await fetch(
          `${API_BASE_URL}/api/tafseer/${tafsirid}/${sorahid}/${ayah}`
        );
        const response = await fetch(
          `https://api.alquran.cloud/v1/ayah/${id}:${ayah}/en.asad`
        );
        const result = await response.json();
        settranslationtext(result.data.text);

        const tafsirJson = await tafsirResponse.json();
        settafsir(tafsirJson.text);
      } catch (error) {
        console.log("Error while fetching data from API:", error);
      } finally {
        settafsirisloading(false);
      }
    };

    fetchData();
  };

  const opentafsir = (id, number, originaltext) => {
    settafssiropen(true);
    settafsirayahid(number);
    settafsirsorahid(id);
    settafsiraya(originaltext);
    fetchtafsir(id, number, tafasirid);
  };

  // const changereader = () => {
  //   const fetchData = async () => {
  //     setIsLoading(true);

  //     try {
  //       const response = await fetch(
  //         `http://api.alquran.cloud/v1/surah/${id}/${reader}`
  //       );
  //       const result = await response.json();
  //       console.log(result.data.ayahs)
  //       setAudios(result.data.ayahs);

  //     } catch (error) {
  //       console.log("Error while fetching data from API:", error);
  //     } finally {
  //       setIsLoading(false);
  //     }
  //   };

  //   fetchData();
  // };
  // ✅ fetch surah & audio using current reader or EveryAyah API
  const changereader = (reader__) => {
    const fetchData = async () => {
      setIsLoading(true);

      try {
        let response;
        let newAudios = [];

        // Check if it's an EveryAyah reader (starts with 'everyayah-')
        if (reader__.startsWith("everyayah-")) {
          const readerId = reader__.replace("everyayah-", "");
          // Get reader info
          const readerInfo = additionalReaders.find(
            (r) => r.identifier === reader__
          );

          if (readerInfo) {
            // Fetch from EveryAyah API
            const ayahPromises = [];
            for (let i = 1; i <= sorah.length; i++) {
              const ayahNumber = String(i).padStart(3, "0");
              const audioUrl = `https://everyayah.com/data/${
                readerInfo.subfolder
              }/${String(id).padStart(3, "0")}${ayahNumber}.mp3`;
              ayahPromises.push({
                number: i,
                audio: audioUrl,
                text: sorah[i - 1]?.text || "",
              });
            }
            newAudios = ayahPromises;
          }
        } else {
          // Use AlQuran.cloud API
          response = await fetch(
            `https://api.alquran.cloud/v1/surah/${id}/${reader__}`
          );
          const result = await response.json();
          newAudios = result.data.ayahs;
        }

        setAudios(newAudios);

        // Pause and reset current audio
        if (audioRef.current) {
          audioRef.current.pause();
          audioRef.current.currentTime = 0;

          // If a verse was playing, re-set the src to the new reader's version
          if (currentIndex !== null && newAudios[currentIndex]) {
            audioRef.current.src = newAudios[currentIndex].audio;

            // Optional: autoplay after switching reader
            // audioRef.current.play();
            setIsPlaying(false);
          } else {
            audioRef.current.src = "";
            setIsPlaying(false);
          }
        }

        setWasEnded(false);
      } catch (error) {
        console.log("Error while fetching data from API:", error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
  };

  useEffect(() => {
    const fetchData = async () => {
      setIsLoading(true);
      try {
        // fetch surah & audio
        const [resp1, resp2, resp3] = await Promise.all([
          fetch(`https://api.alquran.cloud/v1/surah/${id}/ar.asad`),
          fetch(`https://api.alquran.cloud/v1/surah/${id}/${reader}`), //=================================================================
          fetch(`https://api.alquran.cloud/v1/edition/format/audio`),
        ]);
        const [json1, json2, json3] = await Promise.all([
          resp1.json(),
          resp2.json(),
          resp3.json(),
        ]);
        setSorah(json1.data.ayahs);
        setAudios(json2.data.ayahs);
        setsorahname(json2.data.name);
        setsorahenglishname(json2.data.englishName);
        console.log(json3.data);
        setreaders(json3.data);

        // ✅ Add popular EveryAyah readers
        const everyAyahReaders = [
          {
            identifier: "everyayah-67",
            language: "ar",
            name: "ياسر الدوسري",
            englishName: "Yasser Al-Dosari",
            subfolder: "Yasser_Ad-Dussary_128kbps",
            format: "audio",
            type: "versebyverse",
          },
          {
            identifier: "everyayah-68",
            language: "ar",
            name: "ناصر القطامي",
            englishName: "Nasser Al-Qatami",
            subfolder: "Nasser_Alqatami_128kbps",
            format: "audio",
            type: "versebyverse",
          },
          {
            identifier: "everyayah-51",
            language: "ar",
            name: "صلاح البخيتري",
            englishName: "Salaah Bukhatir",
            subfolder: "Salaah_AbdulRahman_Bukhatir_128kbps",
            format: "audio",
            type: "versebyverse",
          },
          {
            identifier: "everyayah-54",
            language: "ar",
            name: "صلاح البدير",
            englishName: "Salah Al-Budair",
            subfolder: "Salah_Al_Budair_128kbps",
            format: "audio",
            type: "versebyverse",
          },
          {
            identifier: "everyayah-52",
            language: "ar",
            name: "محسن القاسمي",
            englishName: "Muhsin Al-Qasim",
            subfolder: "Muhsin_Al_Qasim_192kbps",
            format: "audio",
            type: "versebyverse",
          },
          {
            identifier: "everyayah-55",
            language: "ar",
            name: "عبد الله معطرود",
            englishName: "Abdullah Matroud",
            subfolder: "Abdullah_Matroud_128kbps",
            format: "audio",
            type: "versebyverse",
          },
          {
            identifier: "everyayah-66",
            language: "ar",
            name: "خالد القحطاني",
            englishName: "Khalid Al-Qahtanee",
            subfolder: "Khaalid_Abdullaah_al-Qahtaanee_192kbps",
            format: "audio",
            type: "versebyverse",
          },
          {
            identifier: "everyayah-76",
            language: "ar",
            name: "علي جابر",
            englishName: "Ali Jaber",
            subfolder: "Ali_Jaber_64kbps",
            format: "audio",
            type: "versebyverse",
          },
          {
            identifier: "everyayah-74",
            language: "ar",
            name: "ياسر سلامة",
            englishName: "Yaser Salamah",
            subfolder: "Yaser_Salamah_128kbps",
            format: "audio",
            type: "versebyverse",
          },
          {
            identifier: "everyayah-75",
            language: "ar",
            name: "أكرم العلقمي",
            englishName: "Akram Al-Alaqimy",
            subfolder: "Akram_AlAlaqimy_128kbps",
            format: "audio",
            type: "versebyverse",
          },
          {
            identifier: "everyayah-73",
            language: "ar",
            name: "عزيز عليلي",
            englishName: "Aziz Alili",
            subfolder: "aziz_alili_128kbps",
            format: "audio",
            type: "versebyverse",
          },
          {
            identifier: "everyayah-42",
            language: "ar",
            name: "مصطفى إسماعيل",
            englishName: "Mustafa Ismail",
            subfolder: "Mustafa_Ismail_48kbps",
            format: "audio",
            type: "versebyverse",
          },
          {
            identifier: "everyayah-69",
            language: "ar",
            name: "علي حجاج السويسي",
            englishName: "Ali Hajjaj Al-Suesy",
            subfolder: "Ali_Hajjaj_AlSuesy_128kbps",
            format: "audio",
            type: "versebyverse",
          },
          {
            identifier: "everyayah-77",
            language: "ar",
            name: "فارس عباد",
            englishName: "Fares Abbad",
            subfolder: "Fares_Abbad_64kbps",
            format: "audio",
            type: "versebyverse",
          },
        ];

        setAdditionalReaders(everyAyahReaders);

        // ✅ fetch tafasir from proxy server
        const tafsirResponse = await fetch(`${API_BASE_URL}/api/tafasir`);
        const tafsirJson = await tafsirResponse.json();
        settafasir(tafsirJson);
      } catch (error) {
        console.log("Error while fetching data from API:", error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
  }, [id]);

  // Load durations
  useEffect(() => {
    if (audios.length < 1) return;
    const temp = [];
    let loaded = 0;
    audios.forEach((a, i) => {
      const aEl = new Audio(a.audio);
      aEl.addEventListener("loadedmetadata", () => {
        temp[i] = aEl.duration;
        loaded += 1;
        if (loaded === audios.length) setDurations(temp);
      });
    });
  }, [audios]);

  // Handle play/pause logic
  const handlePlay = (idx) => {
    // If we're clicking the already selected ayah
    if (idx === currentIndex) {
      if (audioRef.current.paused) {
        audioRef.current.play();
        setIsPlaying(true);
      } else {
        audioRef.current.pause();
        setIsPlaying(false);
      }
    } else {
      // New ayah: load its src, reset time, play
      audioRef.current.src = audios[idx].audio;
      audioRef.current.currentTime = 0;
      audioRef.current.play();
      setCurrentIndex(idx);
      setIsPlaying(true);
      setWasEnded(false);
    }
  };

  const handleGlobalPlayPause = () => {
    // Replay from start if all finished
    if (wasEnded) {
      const firstAudio = audios[0];
      if (firstAudio) {
        audioRef.current.src = firstAudio.audio;
        audioRef.current.currentTime = 0;
        audioRef.current.play();
        setCurrentIndex(0);
        setIsPlaying(true);
        setWasEnded(false);
      }
      return;
    }

    if (currentIndex === null) {
      // First time play
      audioRef.current.src = audios[0].audio;
      audioRef.current.play();
      setCurrentIndex(0);
      setIsPlaying(true);
    } else {
      if (audioRef.current.paused) {
        audioRef.current.play();
        setIsPlaying(true);
      } else {
        audioRef.current.pause();
        setIsPlaying(false);
      }
    }
  };

  const handlePrevious = () => {
    if (currentIndex === null || currentIndex === 0) return;

    const prevIndex = currentIndex - 1;
    audioRef.current.src = audios[prevIndex].audio;
    audioRef.current.currentTime = 0;
    audioRef.current.play();
    setCurrentIndex(prevIndex);
    setIsPlaying(true);
    setWasEnded(false);
  };

  const handleNext = () => {
    if (currentIndex === null || currentIndex >= audios.length - 1) return;

    const nextIndex = currentIndex + 1;
    audioRef.current.src = audios[nextIndex].audio;
    audioRef.current.currentTime = 0;
    audioRef.current.play();
    setCurrentIndex(nextIndex);
    setIsPlaying(true);
    setWasEnded(false);
  };

  const handleEnded = () => {
    if (currentIndex < audios.length - 1) {
      const next = currentIndex + 1;
      audioRef.current.src = audios[next].audio;
      audioRef.current.play();
      setCurrentIndex(next);
    } else {
      // Ended last ayah
      setIsPlaying(false);
      setWasEnded(true);
      setCurrentIndex(null);
    }
  };

  const totalTime = durations.reduce((a, b) => a + b, 0);
  const timelineSegments = durations.map((d, i) => ({
    widthPercent: (d / totalTime) * 100,
    isActive: i === currentIndex,
  }));

  return (
    <div className="min-h-screen relative text-white  bg-[#1f2125] flex flex-col items-center pb-">
      {/* translation popup */}
      {translationopen && (
        <div className="fixed flex justify-center items-center top-0 left-0 w-screen h-screen p-6 bg-black/70 z-[9999]">
          <div className="relative w-full  max-w-7xl max-h-[calc(100vh-3rem)] bg-[#1f2125] p-4 rounded-lg text-center ">
            <IoCloseCircleSharp
              onClick={() => settranslationopen(false)}
              className="absolute -top-3  -right-3 cursor-pointer z-[9999] hover:text-red-400 md:text-3xl text-2xl"
            />
            <div className="overflow-y-auto custom-scrollbar   max-h-[calc(100vh-6rem)] px-4 py-2 flex flex-col gap-10 items-center">
              <span id="quran" className="md:text-xl text-md">
                {translationoriginaltext}
              </span>
              <span className="md:text-xl text-md">{translationtext}</span>
              <span className="text-blue-400 text-md">
                Muhammad Asad's translation
              </span>
            </div>
          </div>
        </div>
      )}
      {/* tafsir popup */}
      {tafssiropen && (
        <div className="fixed flex justify-center items-center top-0 left-0 w-screen h-screen p-6 bg-black/70 z-[9999]">
          <div className="relative w-full  max-w-7xl max-h-[calc(100vh-3rem)] bg-[#1f2125] p-4 rounded-lg text-center ">
            <IoCloseCircleSharp
              onClick={() => settafssiropen(false)}
              className="absolute -top-3  -right-3 cursor-pointer z-[9999] hover:text-red-400 md:text-3xl text-2xl"
            />
            <div className="overflow-y-auto custom-scrollbar   max-h-[calc(100vh-6rem)] px-4 py-2 flex flex-col gap-10 items-center">
              <span
                id="quran"
                className="md:text-xl gap-4 flex justify-center items-center text-md"
              >
                <select
                  dir="rlt"
                  className=" border border-gray-300 bg-[#1f2125] text-md rounded-lg focus:ring-blue-500 focus:border-blue-500 block w-full px-2.5 text-center"
                  onChange={(e) => {
                    console.log(e.target.value);
                    e.target.value == "ar"
                      ? fetchtafsir(tafsirsorahid, tafsirayahid, 1)
                      : fetchtafsir(tafsirsorahid, tafsirayahid, 9);
                    settafasirlanguage(e.target.value);
                  }}
                  name=""
                  id=""
                >
                  <option
                    className="bg-[#1f2125] w-full text-center flex justify-center items-center"
                    value="ar"
                  >
                    العربية
                  </option>
                  <option
                    className="bg-[#1f2125] w-full text-center flex justify-center items-center"
                    value="en"
                  >
                    English
                  </option>
                </select>
                <select
                  onChange={(e) => {
                    settafasirid(e.target.value);

                    fetchtafsir(tafsirsorahid, tafsirayahid, e.target.value);
                  }}
                  dir="rlt"
                  className=" border border-gray-300 bg-[#1f2125] text-md rounded-lg focus:ring-blue-500 focus:border-blue-500 block w-full px-2.5 text-center"
                  name=""
                  id=""
                >
                  {tafasir
                    .filter((item) => item.language === tafasirlanguage)
                    .map((item) => (
                      <option
                        className="bg-[#1f2125] text-center flex justify-center items-center"
                        value={item.id}
                        key={item.id}
                      >
                        {item.name}
                      </option>
                    ))}
                </select>
              </span>
              <div
                id="quran"
                className="md:text-xl flex flex-col justify-center items-center gap-2 text-md"
              >
                <span> {tafsiraya}</span>
                <span> {tafasirlanguage == "ar" ? "" : translationtext}</span>
              </div>
              <span className="md:text-xl text-md">{tafsir}</span>
              {tafsirisloading ? (
                <div className="flex gap-2 mt-8">
                  <div className="w-5 h-5 rounded-full animate-bounce bg-white"></div>
                  <div className="w-5 h-5 rounded-full animate-bounce [animation-delay:-0.3s] bg-white"></div>
                  <div className="w-5 h-5 rounded-full animate-bounce [animation-delay:-0.6s] bg-white"></div>
                </div>
              ) : (
                <div></div>
              )}
              {/* <span className="text-blue-400 text-md">
                Muhammad Asad's translation
              </span> */}
            </div>
          </div>
        </div>
      )}
      {/* sorah name and change mode  */}
      <div
        id="quran"
        className="md:mt-32  mt-24 mb-10 font-bold md:text-3xl max-w-7xl p-4 mx-auto  w-full text-2xl flex  border-b border-white  justify-between items-center"
      >
        <div className="flex flex-col h-full justify-center gap-2 items-end">
          <span> {sorahname}</span>
          <span className="text-xl"> {sorahenglishname}</span>
        </div>
        <div className="flex justify-center gap-6 items-center ">
          <PiBookOpen
            className={`${
              viewMode == "Book" ? "text-blue-400" : "text-white"
            } cursor-pointer md:text-2xl  hover:text-blue-200  text-xl`}
            onClick={() => {
              setviewMode("Book");
            }}
          />
          <CiBoxList
            className={`${
              viewMode == "List" ? "text-blue-400" : "text-white"
            } cursor-pointer font-extrabold md:text-2xl hover:text-blue-200 text-xl   `}
            onClick={() => {
              setviewMode("List");
            }}
          />
        </div>
      </div>
      {/* Quran section */}

      {/* ================================================== */}
      <div className="w-full  max-w-7xl mx-auto flex justify-end items-start">
        <div
          dir="rtl"
          className="flex gap-2 w-full px-4 justify-center items-start flex-col"
        >
          <span className="text-xl text-blue-400 md:text-2xl">
            اختر قارئك المفضل
          </span>

          <select
            onChange={(e) => {
              setreader(e.target.value);
              changereader(e.target.value);
            }}
            className="border-transparent border-b-2 w-64 border-b-blue-300 py-2  outline-0 bg-[#1f2125] text-md rounded-lg  block  px-2.5 text-center"
            name=""
            id=""
          >
            {/* AlQuran.cloud readers */}
            {readers
              .filter((reader) => reader.language == "ar")
              .map((reader) =>
                reader.identifier == "ar.alafasy" ? (
                  <option
                    key={reader.identifier}
                    selected={true}
                    value={reader.identifier}
                  >
                    {reader.name}
                  </option>
                ) : (
                  <option key={reader.identifier} value={reader.identifier}>
                    {reader.name}
                  </option>
                )
              )}

            {/* Separator */}
            {/* {additionalReaders.length > 0 && (
              <option
                disabled
                style={{ backgroundColor: "#2d3748", color: "#a0aec0" }}
              >
                ─── قراء إضافيون ───
              </option>
            )} */}

            {/* EveryAyah readers */}
            {additionalReaders.map((reader) => (
              <option key={reader.identifier} value={reader.identifier}>
                {reader.name}
              </option>
            ))}
          </select>
        </div>
      </div>
      {isLoading ? (
        <div className="flex gap-2 mt-8">
          <div className="w-5 h-5 rounded-full animate-bounce bg-white"></div>
          <div className="w-5 h-5 rounded-full animate-bounce [animation-delay:-0.3s] bg-white"></div>
          <div className="w-5 h-5 rounded-full animate-bounce [animation-delay:-0.6s] bg-white"></div>
        </div>
      ) : viewMode == "List" ? (
        <div
          dir="rtl"
          className="max-w-7xl relative mb-36 w-full gap-12 px-4 md:text-3xl text-xl flex flex-col justify-center "
        >
          {sorah.map((ayah, i) => (
            <div
              id="quran"
              key={i}
              className="flex justify-between items-center border-b border-gray-700 py-4"
            >
              <p
                onClick={() => handlePlay(i)}
                className={`${
                  currentIndex === i && isPlaying
                    ? "text-blue-400"
                    : "text-white"
                } cursor-pointer`}
              >
                {ayah.text} <span>{getAyahNumberSymbol(i + 1)}</span>
              </p>
              <div className="flex flex-col gap-2 justify-center items-center">
                <button
                  className="cursor-pointer mr-3"
                  onClick={() => handlePlay(i)}
                >
                  {currentIndex === i && isPlaying ? (
                    <CiPause1 className="md:text-2xl text-xl text-blue-400" />
                  ) : (
                    <CiPlay1 className="md:text-2xl text-xl" />
                  )}
                </button>
                <a
                  className="mr-3 rounded-full "
                  href={`${API_BASE_URL}/download-image?id=${id}&number=${
                    i + 1
                  }`}
                >
                  <CiImageOn className="md:text-2xl text-xl" />
                </a>
                <PiTranslateLight
                  onClick={() => {
                    opentranslation(id, i + 1, ayah.text);
                  }}
                  className="mr-3 cursor-pointer  rounded-full md:text-2xl text-xl"
                />
                <PiNotebookLight
                  onClick={() => {
                    opentafsir(id, i + 1, ayah.text);
                  }}
                  className="mr-3 cursor-pointer  rounded-full md:text-2xl text-xl"
                />
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div
          dir="rtl"
          className="max-w-7xl md:text-3xl text-xl leading-[4rem] mx-auto text-right p-4"
        >
          {sorah.map((ayah, i) => (
            <span
              id="quran"
              key={i}
              onClick={() => handlePlay(i)}
              className={`${
                currentIndex === i && isPlaying ? "text-blue-400" : "text-white"
              } cursor-pointer`}
            >
              {ayah.text} <span>{getAyahNumberSymbol(i + 1)}</span>{" "}
            </span>
          ))}
        </div>
      )}

      {/* Bottom fixed player with timeline */}
      {isLoading ? (
        ""
      ) : (
        <div className="fixed w-full max-w-7xl mx-auto rounded-lg bg-white bottom-0 left-0 right-0 text-black py-2 px-4  z-50">
          {/* <div id="quran" dir="rtl" className="w-full text-center mb-2 ">
          {currentIndex !== null ? sorah[currentIndex]?.text : "-"}
        </div> */}
          <div className="relative h-2 mb-2 mt-3 rounded-md bg-gray-800 ">
            <div className="absolute inset-0  flex">
              {timelineSegments.map((seg, i) => (
                <div
                  key={i}
                  className={`h-full  ${
                    seg.isActive ? "bg-black/90" : "bg-gray-200"
                  }`}
                  style={{ width: `${seg.widthPercent}%` }}
                />
              ))}
            </div>
          </div>
          <div className="flex justify-center items-center flex-col">
            <div className="flex items-center gap-2 ml-2">
              <button
                onClick={handlePrevious}
                disabled={currentIndex === null || currentIndex === 0}
                className={`${
                  currentIndex === null || currentIndex === 0
                    ? "text-gray-400"
                    : "text-black hover:text-gray-600"
                } cursor-pointer`}
              >
                <PiSkipBackLight className="md:text-2xl text-xl" />
              </button>
              <button
                className="cursor-pointer"
                onClick={handleGlobalPlayPause}
              >
                {isPlaying ? (
                  <CiPause1 className="md:text-3xl text-2xl" />
                ) : (
                  <CiPlay1 className="md:text-3xl text-2xl" />
                )}
              </button>
              <button
                onClick={handleNext}
                disabled={
                  currentIndex === null || currentIndex >= audios.length - 1
                }
                className={`${
                  currentIndex === null || currentIndex >= audios.length - 1
                    ? "text-gray-400"
                    : "text-black hover:text-gray-600"
                } cursor-pointer`}
              >
                <PiSkipForwardLight className="md:text-2xl text-xl" />
              </button>
            </div>
          </div>
        </div>
      )}

      <audio ref={audioRef} onEnded={handleEnded} />
    </div>
  );
}
