import React, { useEffect, useRef, useState } from "react";
import { useParams } from "react-router-dom";
import {
  FaPlayCircle,
  FaPauseCircle,
  FaStepBackward,
  FaStepForward,
  FaImage,
  FaBookOpen,
  FaListUl,
} from "react-icons/fa";

export default function Sorah() {
  const [isLoading, setIsLoading] = useState(true);
  const [sorahname, setsorahname] = useState("");
  const [sorah, setSorah] = useState([]);
  const [viewMode, setviewMode] = useState("List");
  const [audios, setAudios] = useState([]);
  const [durations, setDurations] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [wasEnded, setWasEnded] = useState(false); // ⬅️ track if all ayahs ended

  const audioRef = useRef(null);
  const { id } = useParams();
  const cleanSurahName = (name) => {
    const diacriticsRegex =
      /[\u064B-\u065F\u0610-\u061A\u06D6-\u06DC\u06DF-\u06E8\u06EA-\u06ED]/g;
    return (
      name
        .replace(diacriticsRegex, "") // remove harakat
        //   .replace(/^سورة\s*/, "") // remove "سورة" at beginning
        .replace(/ٱ/g, "ا") // normalize ٱ to ا
        .trim()
    );
  };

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

  const cleanayah = (ayah) =>
    ayah
      .replace(/ٱ/g, "ا")
      .replace(/ ۖ| ۗ|ۚ|ۛ/g, "")
      .trim();

  useEffect(() => {
    const fetchData = async () => {
      setIsLoading(true);
      try {
        const [resp1, resp2] = await Promise.all([
          fetch(`http://api.alquran.cloud/v1/surah/${id}/ar.asad`),
          fetch(`http://api.alquran.cloud/v1/surah/${id}/ar.alafasy`),
        ]);
        const [json1, json2] = await Promise.all([resp1.json(), resp2.json()]);
        setSorah(json1.data.ayahs);
        setAudios(json2.data.ayahs);
        setsorahname(json2.data.name);
      } catch (e) {
        console.error(e);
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
    <div className="min-h-screen text-white bg-black flex flex-col items-center pb-24">
      <div
        id="quran"
        className="mt-36 mb-10 font-bold md:text-4xl max-w-7xl mx-auto w-full text-3xl flex flex-col justify-center items-center"
      >
        {sorahname}
        <div className="flex justify-center mt-10  border-b border-white pb-4 gap-6 items-center w-full">
          <FaBookOpen
            onClick={() => {
              setviewMode("Book");
            }}
            className="cursor-pointer md:text-4xl text-white hover:text-gray-300 text-3xl"
          />
          <FaListUl
            onClick={() => {
              setviewMode("List");
            }}
            className="cursor-pointer md:text-4xl text-white hover:text-gray-300 text-3xl"
          />
        </div>
      </div>
      {isLoading ? (
        <div className="flex  gap-2 animate-bounce text-white">
          <div className="w-5 h-5 rounded-full bg-white" />
          <div className="w-5 h-5 rounded-full bg-white animation-delay-150" />
          <div className="w-5 h-5 rounded-full bg-white animation-delay-300" />
        </div>
      ) : viewMode == "List" ? (
        <div
          dir="rtl"
          className="max-w-7xl mb-36 w-full gap-12 px-4 md:text-3xl text-xl flex flex-col justify-center "
        >
          {sorah.map((ayah, i) => (
            <div
              id="quran"
              key={i}
              className="flex justify-between items-center border-b border-gray-700 py-4"
            >
              <p>
                {ayah.text} <span>{getAyahNumberSymbol(i + 1)}</span>
              </p>
              <div className="flex flex-col gap-2 justify-center items-center">
                <button
                  className="cursor-pointer mr-3"
                  onClick={() => handlePlay(i)}
                >
                  {currentIndex === i && isPlaying ? (
                    <FaPauseCircle size={36} />
                  ) : (
                    <FaPlayCircle size={36} />
                  )}
                </button>

                <a
                  className="mr-3 rounded-full"
                  href={`http://localhost:3000/download-image?id=${id}&number=${
                    i + 1
                  }`}
                >
                  <FaImage size={36} />
                </a>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div dir="rtl" className="max-w-7xl md:text-3xl text-xl leading-[4rem] mx-auto text-right p-4">
          {sorah.map((ayah, i) => (
            <span id="quran" key={i} className="">
              {ayah.text} <span>{getAyahNumberSymbol(i + 1)}</span> {" "}
            </span>
          ))}
        </div>
      )}

      {/* Bottom fixed player with timeline */}
      <div className="fixed max-w-7xl mx-auto rounded-lg bg-white bottom-0 left-0 right-0 text-black py-2 px-4 z-50">
        <div id="quran" dir="rtl" className="w-full text-center mb-2 ">
          {currentIndex !== null ? sorah[currentIndex]?.text : "-"}
        </div>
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
              <FaStepBackward size={22} />
            </button>
            <button className="cursor-pointer" onClick={handleGlobalPlayPause}>
              {isPlaying ? (
                <FaPauseCircle size={38} />
              ) : (
                <FaPlayCircle size={38} />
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
              <FaStepForward size={22} />
            </button>
          </div>
        </div>
      </div>

      <audio ref={audioRef} onEnded={handleEnded} />
    </div>
  );
}
