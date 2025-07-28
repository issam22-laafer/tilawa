// Navbar.jsx
import { useState } from "react";
import { Link } from "react-router-dom";

export default function Navbar() {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <nav className="fixed top-0  z-50 w-full   backdrop-blur-2xl text-white px-4 py-3">
      <div className="max-w-7xl mx-auto z-[9999]  flex justify-between items-center">
        {/* Logo */}
        <Link to="/" className="text-3xl font-bold">تلاوة</Link>

        {/* Desktop Nav */}
        <div className="hidden md:flex space-x-6 font-bold">
          <Link
            to="/PrayerTimes"
            className="hover:text-gray-100 hover:no-underline underline"
          >
            أوقات الصلاة
          </Link>
          <Link
            to="/quran"
            className="hover:text-gray-100 hover:no-underline underline"
          >
            القرآن الكريم
          </Link>
          <Link
            to="/"
            className="hover:text-gray-100 hover:no-underline underline"
          >
            الرئسية
          </Link>
        </div>

        {/* Hamburger Icon */}
        <button
          className="md:hidden focus:outline-none"
          onClick={() => setIsOpen(!isOpen)}
        >
          <svg
            className="w-6 h-6"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            {isOpen ? (
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                d="M6 18L18 6M6 6l12 12"
              />
            ) : (
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                d="M4 6h16M4 12h16M4 18h16"
              />
            )}
          </svg>
        </button>
      </div>

      {/* Mobile Menu */}
      {isOpen && (
        <div className="md:hidden p-2 z-[9999] py-4 transition duration-150 ease-in-out flex flex-col justify-center items-center gap-3 text-white font-bold mt-2 space-y-2 bg-[#1f2125]/80 backdrop-blur-xl border border-gray-100 rounded-md">
          <Link
            onClick={() => setIsOpen(false)}
            to="/"
            className="hover:text-gray-100 hover:no-underline underline"
          >
            الرئسية
          </Link>
          <Link
            onClick={() => setIsOpen(false)}
            to="/quran"
            className="block hover:text-gray-100 hover:no-underline underline"
          >
            القرآن الكريم
          </Link>
          <Link
            onClick={() => setIsOpen(false)}
            to="/PrayerTimes"
            className="block hover:text-gray-100 hover:no-underline underline"
          >
            أوقات الصلاة
          </Link>
        </div>
      )}
    </nav>
  );
}
