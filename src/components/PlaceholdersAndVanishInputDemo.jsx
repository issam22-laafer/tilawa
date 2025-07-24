"use client";

import { PlaceholdersAndVanishInput } from "./ui/placeholders-and-vanish-input";

export function PlaceholdersAndVanishInputDemo({ onChange, onSubmit }) {
  const placeholders = [
    "ابحث عن السور القرآنية",
    "بإسم السورة",
    "بترتيب السورة",
  ];

  return (
    <div className="h-fit mt-40 flex flex-col justify-center items-center px-4">
      <h2 className="mb-8 text-xl text-center sm:text-5xl dark:text-white text-black">
        ابحث عن السور القرآنية
      </h2>
      <PlaceholdersAndVanishInput
        placeholders={placeholders}
        onChange={onChange}
        onSubmit={onSubmit}
      />
    </div>
  );
}
