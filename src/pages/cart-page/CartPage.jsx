import {
  ChevronRight,
  Truck,
  RotateCcw,
  ShieldCheck,
  Headset,
} from "lucide-react";

import { useEffect, useState } from "react";
import axios from "axios";

import Footer from "../../components/layout/Footer";

import { Header } from "../../components/layout/Header";
import SimilarCatalogItems from "../../components/cart/SimilarItems";
import Cart from "../../components/cart/Cart";
import OrderSummary from "../../components/cart/OrderSummary";

export default function CartPage() {
  const [cartItems, setCartItems] = useState([]);
  const [data, setData] = useState([]);
  const [error, setError] = useState(null);

  const loadCartData = async () => {
    try {
      const response = await axios.get("/api/v1/cart/");

      setData(response.data);
      setCartItems(response.data?.cart_items);
      console.log(response?.data);
    } catch (err) {
      console.error(
        "Cart retrieval failure:",
        err.response?.data || err.message,
      );
      setError(err);
    }
  };

  useEffect(() => {
    loadCartData();
  }, []);

  return (
    <>
      <Header />
      <div className="min-h-screen bg-[#0F0F0F] font-sans text-white antialiased">
        <main className="mx-auto min-h-[60vh] max-w-7xl px-4 pt-6 sm:px-8">
          {/* Breadcrumb */}
          <nav
            aria-label="Breadcrumb"
            className="mb-5 flex items-center gap-2 font-sans text-xs text-white/50"
          >
            <span className="hover:text-[#FFB400] cursor-pointer">Home</span>
            <ChevronRight size={12} aria-hidden="true" />
            <span className="text-[#FFB400]">Shopping Cart</span>
          </nav>

          {/* Header Title */}
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-3">
                <h1 className="font-display text-3xl text-[#F9FAFB] sm:text-4xl">
                  Your Shopping Cart (3)
                </h1>
                <span className="rounded-full border border-[#FFB400]/40 bg-[#FFB400]/10 px-3 py-1 font-mono text-xs font-semibold text-[#FFB400]">
                  #SAMPLE-CART
                </span>
              </div>
              <p className="mt-1 font-sans text-sm text-white/50">
                Review your items and proceed to checkout
              </p>
            </div>
          </div>

          {/* Layout Grid: Items vs Order Summary */}
          <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_340px]">
            {/* Cart Items Section */}
            <Cart cartItems={cartItems} />
            {/* Sidebar / Order Summary */}
            <div>
              <OrderSummary data={data} />
              {/* Trust Panel */}
              <div className="mt-6 rounded-xl border border-white/10 bg-[#151515] p-6">
                <ul className="space-y-4">
                  <li className="flex items-start gap-3">
                    <Truck
                      size={18}
                      className="mt-0.5 shrink-0 text-[#FFB400]"
                    />
                    <div>
                      <p className="font-sans text-xs font-semibold text-white">
                        Free Delivery
                      </p>
                      <p className="font-sans text-[11px] text-white/50">
                        On orders above ₦50,000
                      </p>
                    </div>
                  </li>
                  <li className="flex items-start gap-3">
                    <RotateCcw
                      size={18}
                      className="mt-0.5 shrink-0 text-[#FFB400]"
                    />
                    <div>
                      <p className="font-sans text-xs font-semibold text-white">
                        Easy Returns
                      </p>
                      <p className="font-sans text-[11px] text-white/50">
                        Return within 7 days
                      </p>
                    </div>
                  </li>
                  <li className="flex items-start gap-3">
                    <ShieldCheck
                      size={18}
                      className="mt-0.5 shrink-0 text-[#FFB400]"
                    />
                    <div>
                      <p className="font-sans text-xs font-semibold text-white">
                        Secure Payment
                      </p>
                      <p className="font-sans text-[11px] text-white/50">
                        100% secure payment
                      </p>
                    </div>
                  </li>
                  <li className="flex items-start gap-3">
                    <Headset
                      size={18}
                      className="mt-0.5 shrink-0 text-[#FFB400]"
                    />
                    <div>
                      <p className="font-sans text-xs font-semibold text-white">
                        Need Help?
                      </p>
                      <p className="font-sans text-[11px] text-white/50">
                        Chat with us or call 0803 123 4567
                      </p>
                    </div>
                  </li>
                </ul>
              </div>
            </div>
          </div>

          {/* Related Products Section */}
          <section className="mt-14">
            <SimilarCatalogItems data={data} />
          </section>
        </main>
        <Footer />
      </div>
    </>
  );
}
