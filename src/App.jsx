import "./App.css";
import HomePage from "./pages/homepage/HomePage";
import { Routes, Route } from "react-router";
import DressesCatalog from "./pages/dress-catalog-page/DressCatalogPage";
import FabricsCatalogPage from "./pages/fabrics-page/FabricsCatalogPage";

function App() {
  return (
    <>
      <Routes>
        <Route index element={<HomePage />} />
        <Route path="/ready-made" element={<DressesCatalog />} />
        <Route path="/fabrics" element={<FabricsCatalogPage />} />
      </Routes>
    </>
  );
}

export default App;
