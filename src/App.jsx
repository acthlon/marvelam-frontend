import "./App.css";
import HomePage from "./pages/homepage/HomePage";
import { Navigate, Routes, Route, useLocation, useParams } from "react-router";
import ReadyMadeCatalogPage from "./pages/ready-made-catalog-page/ReadyMadeCatalogPage";
import FabricsCatalogPage from "./pages/fabrics-page/FabricsCatalogPage";
import NewArrivalPage from "./pages/new-arrivals-page/NewArrivals";
import TrackingPage from "./pages/track-page/TrackPage";
import CartPage from "./pages/cart-page/CartPage";
import FabricsCatalogDetailsPage from "./pages/fabrics-page/FabricsCatalogDetailsPage";
import AppLayout from "./components/layout/AppLayout";
import AboutPage from "./pages/about-page/About";
import ReadyMadeCatalogDetailsPage from "./pages/ready-made-catalog-page/ReadyMadeCatalogDetailsPage";
import OrderHistory from "./pages/order/OrderHistory";
import OrderDetails from "./pages/order/OrderDetails";
import { SignUp, Login, ForgotPassword, PasswordReset, VerifyEmail } from "./pages/auth";
import ScrollToTop from "./components/common/ScrollToTop";
import CheckOutPage from "./pages/checkout/CheckOutPage";
import PaymentCallbackPage from "./pages/checkout/PaymentCallbackPage";
import AccountLayout from "./pages/account/AccountLayout";
import AccountProfilePage from "./pages/account/AcccountProfilePage"
import NotFoundPage from "./pages/not-found/NotFoundPage";
import LegalPage from "./pages/legal/LegalPage";
import SupportPage from "./pages/support/SupportPage";


function OrderDetailsRedirect() {
  const { orderNumber } = useParams();
  const location = useLocation();
  return (
    <Navigate
      to={`/order/details/${encodeURIComponent(orderNumber || "")}${location.search}`}
      replace
    />
  );
}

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
        <Route path="/verify-email" element={<VerifyEmail />} />



        <Route element={<AppLayout />}>
          <Route index element={<HomePage />} />
          <Route path="/ready-made" element={<ReadyMadeCatalogPage />} />
          <Route path="/fabrics" element={<FabricsCatalogPage />} />
          <Route path="/new-arrivals" element={<NewArrivalPage />} />
          <Route path="/track" element={<TrackingPage />} />
          <Route path="/cart" element={<CartPage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/fabrics/:slug/:id" element={<FabricsCatalogDetailsPage />} />
          <Route path="/ready-made/:slug/:id" element={<ReadyMadeCatalogDetailsPage />} />
          <Route path="/checkout" element={<CheckOutPage />} />
          <Route path="/payment/callback" element={<PaymentCallbackPage />} />
          <Route path="/order/details/:orderNumber" element={<OrderDetails />} />
          <Route path="/orders/:orderNumber" element={<OrderDetailsRedirect />} />
          <Route path="/account" element={<AccountLayout />}>
            <Route index element={<AccountProfilePage />} />
            <Route path="orders" element={<OrderHistory />} />
            <Route path="orders/:orderNumber" element={<OrderDetailsRedirect />} />
          </Route>
          <Route path="/terms" element={<LegalPage defaultDoc="terms" />} />
          <Route path="/privacy" element={<LegalPage defaultDoc="privacy" />} />
          <Route path="/support" element={<SupportPage />} />
          <Route path="/contact" element={<SupportPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </>

  );
}

export default App;
