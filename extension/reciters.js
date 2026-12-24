/** One file per ayah (everyayah.com) and one per surah (mp3quran.net), Hafs, only fetched when the user presses play.
 * Only those with all 6,236 ayahs and all 114 surahs: the two buttons must give the same voice. */
export const RECITERS = [
  ["minshawi", "محمد صديق المنشاوي", "Muhammad Siddiq Al-Minshawi", "Minshawy_Murattal_128kbps", "muhammad-minshawi/r1"],
  ["husary", "محمود خليل الحصري", "Mahmoud Khalil Al-Husary", "Husary_128kbps", "mahmoud-husary/r1"],
  ["basit", "عبد الباسط عبد الصمد", "Abdul Basit Abdul Samad", "Abdul_Basit_Murattal_192kbps", "abdulbasit-abdulsamad/r3"],
  ["sudais", "عبد الرحمن السديس", "Abdur-Rahman As-Sudais", "Abdurrahmaan_As-Sudais_192kbps", "abdulrahman-sudais/r1"],
  ["shuraim", "سعود الشريم", "Saud Ash-Shuraim", "Saood_ash-Shuraym_128kbps", "saud-shuraim/r1"],
  ["maher", "ماهر المعيقلي", "Maher Al-Muaiqly", "MaherAlMuaiqly128kbps", "maher-muaiqly/r1"],
  ["dosari", "ياسر الدوسري", "Yasser Ad-Dossary", "Yasser_Ad-Dussary_128kbps", "yasser-dosari/r1"],
  ["ghamdi", "سعد الغامدي", "Saad Al-Ghamdi", "Ghamadi_40kbps", "saad-ghamdi/r1"],
  ["ajmi", "أحمد بن علي العجمي", "Ahmad Al-Ajmi", "Ahmed_ibn_Ali_al-Ajamy_128kbps_ketaballah.net", "ahmad-ajmi/r1"],
  ["shatri", "أبو بكر الشاطري", "Abu Bakr Ash-Shatri", "Abu_Bakr_Ash-Shaatree_128kbps", "abubakr-shatri/r1"],
  ["qatami", "ناصر القطامي", "Nasser Al-Qatami", "Nasser_Alqatami_128kbps", "nasser-qatami/r1"],
  ["abbad", "فارس عباد", "Fares Abbad", "Fares_Abbad_64kbps", "fares-abbad/r1"],
  ["rifai", "هاني الرفاعي", "Hani Ar-Rifai", "Hani_Rifai_192kbps", "hani-rifai/r1"],
  ["hudhaifi", "علي بن عبد الرحمن الحذيفي", "Ali Al-Hudhaifi", "Hudhaify_128kbps", "ali-hudhaifi/r1"],
  ["jaber", "علي جابر", "Ali Jaber", "Ali_Jaber_64kbps", "ali-jaber/r1"],
  ["ayyub", "محمد أيوب", "Muhammad Ayyub", "Muhammad_Ayyoub_128kbps", "muhammad-ayyub/r1"],
  ["jibreel", "محمد جبريل", "Muhammad Jibreel", "Muhammad_Jibreel_128kbps", "muhammad-jibreel/r1"],
  ["juhani", "عبد الله عواد الجهني", "Abdullah Al-Juhani", "Abdullaah_3awwaad_Al-Juhaynee_128kbps", "abdullah-juhani/r1"],
  ["budair", "صلاح البدير", "Salah Al-Budair", "Salah_Al_Budair_128kbps", "salah-budair/r1"],
  ["qasim", "عبد المحسن القاسم", "Abdul Muhsin Al-Qasim", "Muhsin_Al_Qasim_192kbps", "abdulmohsen-qasim/r1"],
  ["basfar", "عبد الله بصفر", "Abdullah Basfar", "Abdullah_Basfar_192kbps", "abdullah-basfar/r1"],
  ["matrood", "عبد الله المطرود", "Abdullah Al-Matrood", "Abdullah_Matroud_128kbps", "abdullah-matrood/r1"],
  ["bukhatir", "صلاح بو خاطر", "Salah Bukhatir", "Salaah_AbdulRahman_Bukhatir_128kbps", "salah-bukhatir/r1"],
  ["qahtani", "خالد القحطاني", "Khalid Al-Qahtani", "Khaalid_Abdullaah_al-Qahtaanee_192kbps", "khalid-qahtani/r1"],
  ["tunaiji", "خليفة الطنيجي", "Khalifa Al-Tunaiji", "khalefa_al_tunaiji_64kbps", "khalifa-tunaiji/r1"],
  ["tablawi", "محمد الطبلاوي", "Muhammad At-Tablawi", "Mohammad_al_Tablaway_128kbps", "muhammad-tablawi/r1"],
];
export const reciterOf = (settings) => RECITERS.find(([id]) => id === settings.reciter) ?? RECITERS[0];
export const reciterName = ([, ar, latin], lang) => (lang === "ar" ? ar : latin);
