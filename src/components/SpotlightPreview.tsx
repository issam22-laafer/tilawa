import React from "react";
import { cn } from "../assets/lib/utils";
import { Spotlight } from "./ui/Spotlight";
import { FlipWordsDemo } from "./FlipWordsDemo";
import { Link } from "react-router-dom";

export function SpotlightPreview() {
  return (
    <div className="relative flex min-h-screen w-full overflow-hidden  bg-black/[0.96] antialiased items-center justify-center">
      <div
        className={cn(
          "pointer-events-none absolute inset-0 [background-size:40px_40px] select-none",
          "[background-image:linear-gradient(to_right,#171717_1px,transparent_1px),linear-gradient(to_bottom,#171717_1px,transparent_1px)]"
        )}
      />
      <Spotlight
        className="-top-40 left-0 md:-top-20 md:left-60"
        fill="white"
      />
      <div className="relative z-10 mx-auto w-full max-w-7xl p-4">
        <span className="bg-opacity-50  min-h-32  w-full tracking-tighter leading-tight z-50 bg-gradient-to-b flex text-center  justify-center items-center    from-neutral-50  to-neutral-400 bg-clip-text  text-4xl font-bold text-transparent md:text-7xl">
          <span> مرحباً بكم في موقع تلاوة الإسلامي </span>{" "}
        </span>
        <div className="md:mt-10 mt-5 w-full text-center flex flex-wrap justify-center items-center ">
          <FlipWordsDemo />
        </div>
        <div className="w-full md:mt-10 mt-5 flex flex-wrap justify-center items-center ">
          <Link  to="/PrayerTimes"className="px-8 py-0.5 mx-4 md:my-0 my-3 font-bold border-2 border-black dark:border-white uppercase bg-white cursor-pointer text-black transition duration-200 text-lg shadow-[1px_1px_rgba(0,0,0),2px_2px_rgba(0,0,0),3px_3px_rgba(0,0,0),4px_4px_rgba(0,0,0),5px_5px_0px_0px_rgba(0,0,0)] dark:shadow-[1px_1px_rgba(255,255,255),2px_2px_rgba(255,255,255),3px_3px_rgba(255,255,255),4px_4px_rgba(255,255,255),5px_5px_0px_0px_rgba(255,255,255)] ">
            أوقات الصلاة
          </Link>
          <Link  to="/quran"className="px-8 py-0.5 mx-4 md:my-0 my-3 font-bold border-2 border-white dark:border-white uppercase bg-transparent cursor-pointer text-white transition duration-200 text-lg shadow-[1px_1px_rgba(0,0,0),2px_2px_rgba(0,0,0),3px_3px_rgba(0,0,0),4px_4px_rgba(0,0,0),5px_5px_0px_0px_rgba(0,0,0)] dark:shadow-[1px_1px_rgba(255,255,255),2px_2px_rgba(255,255,255),3px_3px_rgba(255,255,255),4px_4px_rgba(255,255,255),5px_5px_0px_0px_rgba(255,255,255)] ">
            القرأن الكريم
          </Link>
        </div>
      </div>
    </div>
  );
}
