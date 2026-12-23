/** One file per ayah (everyayah.com) and one per surah (mp3quran.net), Hafs, only fetched when the user presses play. */
export const RECITERS = [
  ["alafasy", "مشاري راشد العفاسي", "Mishary Rashid Alafasy", "Alafasy_128kbps", "mishary-alafasy/r1"],
  ["minshawi", "محمد صديق المنشاوي", "Muhammad Siddiq Al-Minshawi", "Minshawy_Murattal_128kbps", "muhammad-minshawi/r1"],
  ["husary", "محمود خليل الحصري", "Mahmoud Khalil Al-Husary", "Husary_128kbps", "mahmoud-husary/r1"],
  ["basit", "عبد الباسط عبد الصمد", "Abdul Basit Abdul Samad", "Abdul_Basit_Murattal_192kbps", "abdulbasit-abdulsamad/r3"],
  ["sudais", "عبد الرحمن السديس", "Abdur-Rahman As-Sudais", "Abdurrahmaan_As-Sudais_192kbps", "abdulrahman-sudais/r1"],
  ["shuraim", "سعود الشريم", "Saud Ash-Shuraim", "Saood_ash-Shuraym_128kbps", "saud-shuraim/r1"],
  ["maher", "ماهر المعيقلي", "Maher Al-Muaiqly", "MaherAlMuaiqly128kbps", "maher-muaiqly/r1"],
  ["dosari", "ياسر الدوسري", "Yasser Ad-Dossary", "Yasser_Ad-Dussary_128kbps", "yasser-dosari/r1"],
  ["ghamdi", "سعد الغامدي", "Saad Al-Ghamdi", "Ghamadi_40kbps", "saad-ghamdi/r1"],
];
export const reciterOf = (settings) => RECITERS.find(([id]) => id === settings.reciter) ?? RECITERS[0];
export const reciterName = ([, ar, latin], lang) => (lang === "ar" ? ar : latin);
