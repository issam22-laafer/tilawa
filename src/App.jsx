
import "./App.css";
import { SpotlightPreview } from "./components/SpotlightPreview";
import { Routes, Router, Route, Link, Outlet } from "react-router-dom";
import { div } from "motion/react-client";
import Navbar from "./components/Navbar";
import Quran from "./components/Quran";
import Sorah from "./components/Sorah";
import PrayerTimesApp from "./components/PrayerTime";
import NotFound from "./components/NotFound";
import Footer from "./components/Footer";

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
      <Footer />
      {/* <SpotlightPreview /> */}
    </div>
  );
}

export default App;
