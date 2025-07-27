// components/NotFound.js
import React from "react";
import { Link } from "react-router-dom";
import NotFOundImage from "../assets/notfound.png";
const NotFound = () => {
  return (
    <div className="h-screen w-screen bg-[#1f2125] flex flex-col justify-center items-center text-white gap-3">
      <img src={NotFOundImage} className="h-48" alt="" />
      <h2 className="md:text-3xl text-xl">404 - لم يتم العثور على الصفحة</h2>
      <p className="md:text-xl text-lg">الصفحة التي تبحث عنها غير موجودة.</p>
      <Link to="/" className="text-blue-400 hover:text-blue-200 underline">
        {" "}
        العودة إلى الصفحة الرئيسية
      </Link>
      {/* You can add a link to the home page or other relevant pages here */}
    </div>
  );
};

export default NotFound;
