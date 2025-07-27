import React from "react";
import { FlipWords } from "./ui/flip-words";

export function FlipWordsDemo() {
    const words = ["القرآن الكريم", "أوقات الصلاة "];

    return (
        <div className="  px-4 w-full">
            <div
                className="text-2xl flex justify-center flex-row-reverse flex-wrap items-center  md:text-4xl mx-auto font-normal text-neutral-600 dark:text-neutral-400">
                هنا ستجد إن شاء الله
                <FlipWords className={"font-extrabold"} rtl={true} words={words} />

            </div>
        </div>
    );
}
