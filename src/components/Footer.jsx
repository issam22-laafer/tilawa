import React from "react";
import {
  FaGithub,
  FaLinkedin,
  FaInstagram,
  FaTwitter,
  FaFacebook,
  FaYoutube,
  FaEnvelope,
  FaHeart,
} from "react-icons/fa";
import { Link } from "react-router-dom";

export default function Footer() {
  return (
    <footer className="bg-gradient-to-b pb-20 from-gray-900 to-black text-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 lg:py-12">
        {/* Main Footer Content */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-8 mb-8">
          {/* Brand Section */}
          <div className="space-y-3 lg:space-y-4 text-center sm:text-right">
            <div className="flex items-center justify-center sm:justify-start space-x-2 rtl:space-x-reverse">
              <h3 className="text-xl sm:text-2xl font-bold text-blue-400">
                تلاوة
              </h3>
            </div>
            <p
              className="text-gray-300 text-xs sm:text-sm leading-relaxed"
              dir="rtl"
            >
              موقع إسلامي يهدف إلى تقديم القرآن الكريم وأوقات الصلاة لجميع
              المسلمين حول العالم
            </p>
            <p className="text-gray-400 text-xs leading-relaxed">
              Islamic website providing Quran and prayer times for Muslims
              worldwide
            </p>
          </div>

          {/* Quick Links */}
          <div className="space-y-3 lg:space-y-4 text-center sm:text-right">
            <h4
              className="text-base lg:text-lg font-semibold text-blue-400"
              dir="rtl"
            >
              روابط سريعة
            </h4>
            <ul className="space-y-2 text-sm">
              <li>
                <Link
                  to="/"
                  className="text-gray-300 hover:text-blue-400 transition duration-200 block py-1"
                  dir="rtl"
                >
                  الرئيسية
                </Link>
              </li>
              <li>
                <Link
                  to="/quran"
                  className="text-gray-300 hover:text-blue-400 transition duration-200 block py-1"
                  dir="rtl"
                >
                  القرآن الكريم
                </Link>
              </li>
              <li>
                <Link
                  to="/PrayerTimes"
                  className="text-gray-300 hover:text-blue-400 transition duration-200 block py-1"
                  dir="rtl"
                >
                  أوقات الصلاة
                </Link>
              </li>
            </ul>
          </div>

          {/* Features */}
          <div className="space-y-3 lg:space-y-4 text-center sm:text-right">
            <h4
              className="text-base lg:text-lg font-semibold text-blue-400"
              dir="rtl"
            >
              المميزات
            </h4>
            <ul className="space-y-1.5 text-sm text-gray-300">
              <li dir="rtl" className="py-0.5">
                • قراءة القرآن الكريم
              </li>
              <li dir="rtl" className="py-0.5">
                • تفسير الآيات
              </li>
              <li dir="rtl" className="py-0.5">
                • تحميل صور الآيات
              </li>
              <li dir="rtl" className="py-0.5">
                • أوقات الصلاة العالمية
              </li>
              <li dir="rtl" className="py-0.5">
                • واجهة سهلة الاستخدام
              </li>
            </ul>
          </div>

          {/* Contact & Social */}
          <div className="space-y-3 lg:space-y-4 text-center sm:text-right">
            <h4 className="text-base lg:text-lg font-semibold text-blue-400">
              تواصل معنا
            </h4>

            {/* Email */}
            <div
              dir="rtl"
              className="flex items-center flex-r justify-center sm:justify-start space-x-2 rtl:space-x"
            >
              <FaEnvelope className="text-blue-400 text-sm flex-shrink-0" />
              <a
                href="mailto:issamlaafer509@gmail.com"
                className="text-gray-300 hover:text-blue-400 transition duration-200 text-sm break-all"
              >
                issamlaafer509@gmail.com
              </a>
            </div>

            {/* Social Media Links */}
            <div dir="rtl" className="space-y-3">
              <p className="text-sm text-gray-400">تابعونا على:</p>
              <div className="flex justify-center sm:justify-start space-x-3 rtl:space-x-reverse flex-wrap gap-2">
                {/* GitHub */}
                <a
                  href="https://github.com/issam22-laafer"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-gray-400 hover:text-white transform hover:scale-110 transition duration-200 p-1"
                  aria-label="GitHub"
                >
                  <FaGithub size={18} />
                </a>

                {/* LinkedIn */}
                <a
                  href="https://www.linkedin.com/in/laafar-issam/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-gray-400 hover:text-blue-500 transform hover:scale-110 transition duration-200 p-1"
                  aria-label="LinkedIn"
                >
                  <FaLinkedin size={18} />
                </a>

                {/* Instagram */}
                <a
                  href="https://www.instagram.com/issamlaafer/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-gray-400 hover:text-pink-500 transform hover:scale-110 transition duration-200 p-1"
                  aria-label="Instagram"
                >
                  <FaInstagram size={18} />
                </a>

                {/* Twitter */}
                {/* <a
                  href="https://twitter.com/tilawa_app"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-gray-400 hover:text-blue-400 transform hover:scale-110 transition duration-200 p-1"
                  aria-label="Twitter"
                >
                  <FaTwitter size={18} />
                </a> */}

                {/* Facebook */}
                {/* <a
                  href="https://facebook.com/tilawa.app"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-gray-400 hover:text-blue-600 transform hover:scale-110 transition duration-200 p-1"
                  aria-label="Facebook"
                >
                  <FaFacebook size={18} />
                </a> */}

                {/* YouTube */}
                {/* <a
                  href="https://youtube.com/@tilawa"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-gray-400 hover:text-red-500 transform hover:scale-110 transition duration-200 p-1"
                  aria-label="YouTube"
                >
                  <FaYoutube size={18} />
                </a> */}
              </div>
            </div>
          </div>
        </div>

        {/* Divider */}
        <div className="border-t border-gray-800 pt-4 lg:pt-6">
          {/* Bottom Section */}
          <div className="flex flex-col lg:flex-row justify-between items-center space-y-4 lg:space-y-0 gap-4">
            {/* Copyright */}
            <div className="text-center lg:text-right order-2 lg:order-1">
              <p className="text-gray-400 text-xs sm:text-sm" dir="rtl">
                © 2025 موقع تلاوة الإسلامي. جميع الحقوق محفوظة
              </p>
              <p className="text-gray-500 text-xs mt-1">
                Built with React & powered by Islamic APIs
              </p>
            </div>

            {/* Developer Info */}
            <div className="flex items-center space-x-2 rtl:space-x-reverse text-xs sm:text-sm text-gray-400 order-1 lg:order-2">
              <span>Made with</span>
              <FaHeart
                className="text-red-500 animate-pulse flex-shrink-0"
                size={12}
              />
              <span>for the Muslim community</span>
            </div>

            {/* Version Info */}
            <div className="text-xs text-gray-500 order-3">
              <span>v1.0.0</span>
            </div>
          </div>

          {/* Islamic Quote */}
          <div className="mt-4 lg:mt-6 text-center px-2">
            <p
              className="text-blue-300 text-xs sm:text-sm italic leading-relaxed"
              dir="rtl"
            >
              "وَنُنَزِّلُ مِنَ الْقُرْآنِ مَا هُوَ شِفَاءٌ وَرَحْمَةٌ
              لِّلْمُؤْمِنِينَ"
              <span className="text-blue-400"> - الإسراء 17:82</span>
            </p>
            {/* <p className="text-gray-500 text-xs mt-1 px-4">
              "And We send down of the Quran that which is healing and mercy for
              the believers" - Al-Isra 17:82
            </p> */}
          </div>
        </div>
      </div>
    </footer>
  );
}
