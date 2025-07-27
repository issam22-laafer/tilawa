import { useState } from "react";
import reactLogo from "./assets/react.svg";
import viteLogo from "/vite.svg";
import "./App.css";
import { SpotlightPreview } from "./components/SpotlightPreview";
import { Routes, Router, Route, Link, Outlet } from "react-router-dom";
import { div } from "motion/react-client";
import Navbar from "./components/Navbar";
import Quran from "./components/Quran";
import Sorah from "./components/Sorah";
import PrayerTimesApp from "./components/PrayerTime";
import NotFound from "./components/NotFound";

function App() {
  return (
    <div>
      <Navbar />
      <Routes>
        <Route path="/" element={<SpotlightPreview />} />
        <Route path="/quran" element={<Quran />} />
        <Route path="/sorah/:id" element={<Sorah />} />
        <Route path="/PrayerTimes" element={<PrayerTimesApp />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
      {/* <SpotlightPreview /> */}
    </div>
  );
}

export default App;
