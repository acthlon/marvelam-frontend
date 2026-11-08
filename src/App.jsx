import "./App.css";
import HomePage from "./pages/homepage/HomePage";
import { Routes, Route } from "react-router";
import DressesCatalog from "./pages/dress-catalog-page/DressCatalogPage";
import FabricsCatalogPage from "./pages/fabrics-page/FabricsCatalogPage";
import NewArrivalPage from "./pages/new-arrivals-page/NewArrivals";
import TrackingPage from "./pages/track-page/TrackPage";
import CartPage from "./pages/cart-page/CartPage";

function App() {
  return (
    <>
      <Routes>
        <Route index element={<HomePage />} />
        <Route path="/ready-made" element={<DressesCatalog />} />
        <Route path="/fabrics" element={<FabricsCatalogPage />} />
        <Route path="/new-arrivals" element={<NewArrivalPage />} />
        <Route path="/track" element={<TrackingPage />} />
        <Route path="/cart" element={<CartPage />} />
      </Routes>
    </>
  );
}

export default App;
