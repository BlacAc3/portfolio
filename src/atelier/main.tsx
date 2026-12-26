import { StrictMode, useCallback, useState } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import "./atelier.css";
import Intro from "./Intro";
import Nav from "./Nav";
import { About, Home, Work } from "./pages";
import Particles from "./particles";
import Sheets from "./Sheets";
import { StyleProvider } from "./style";

const App = () => {
  const [started, setStarted] = useState(false);
  const start = useCallback(() => setStarted(true), []);
  return (
    <>
      <a href="#main" className="skip-link">
        Skip to content
      </a>
      <Nav />
      <main id="main" tabIndex={-1}>
        <Sheets>
          {(location) => (
            <Routes location={location}>
              <Route path="/work" element={<Work />} />
              <Route path="/about" element={<About />} />
              <Route path="*" element={<Home started={started} />} />
            </Routes>
          )}
        </Sheets>
      </main>
      <Particles />
      <Intro onDone={start} />
    </>
  );
};

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <StyleProvider>
      <BrowserRouter basename="/atelier">
        <App />
      </BrowserRouter>
    </StyleProvider>
  </StrictMode>,
);
