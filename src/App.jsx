import "./App.css";
import HomePage from "./pages/homepage/HomePage";
import { Routes, Route } from "react-router";
import DressesCatalog from "./pages/dress-catalog-page/DressCatalogPage";
import FabricsCatalogPage from "./pages/fabrics-page/FabricsCatalogPage";
import NewArrivalPage from "./pages/new-arrivals-page/NewArrivals";
import TrackingPage from "./pages/track-page/TrackPage";
import CartPage from "./pages/cart-page/CartPage";
import FabricsCatalogDetailsPage from "./pages/fabrics-page/FabricsCatalogDetailsPage";
import AppLayout from "./components/layout/AppLayout";
import AboutPage from "./pages/about-page/About";
import DressCatalogDetailsPage from "./pages/dress-catalog-page/DressCatalogDetailsPage";
import OrderHistory from "./pages/order/OrderHistory";
import { SignUp, Login, ForgotPassword, PasswordReset } from "./pages/auth";
import ScrollToTop from "./components/common/ScrollToTop";



function App() {
  return (
    <>
      <ScrollToTop />

      <Routes>
        <Route path="/signup" element={<SignUp />} />
        <Route path="/login" element={<Login />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/password-reset" element={<PasswordReset />} />
        <Route path="/password-reset/:userId/:token" element={<PasswordReset />} />

        <Route element={<AppLayout />}>
          <Route index element={<HomePage />} />
          <Route path="/ready-made" element={<DressesCatalog />} />
          <Route path="/fabrics" element={<FabricsCatalogPage />} />
          <Route path="/new-arrivals" element={<NewArrivalPage />} />
          <Route path="/track" element={<TrackingPage />} />
          <Route path="/cart" element={<CartPage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route
            path="/fabrics/details"
            element={<FabricsCatalogDetailsPage />}
          />
          <Route path="/dress/details" element={<DressCatalogDetailsPage />} />
          <Route path="/account/orders" element={<OrderHistory />} />

        </Route>
      </Routes>
    </>

  );
}

export default App;
