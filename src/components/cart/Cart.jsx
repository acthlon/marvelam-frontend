import { ArrowLeft } from "lucide-react";
import {useNavigate} from "react-router"
import CartItem from "./CartItem";

export default function Cart({ cartItems }) {
  const navigate = useNavigate()


  if (cartItems.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-xl border border-white/10 bg-[#151515] p-12 text-center">
        <p className="font-display text-xl text-white">Your Shopping Bag is empty</p>
        <p className="mt-2 font-sans text-sm text-white/50">
          Looks like you haven't added anything to your cart yet.
        </p>
        <button
          type="button"
          onClick={() => navigate("/ready-made")}
          className="mt-6 flex items-center gap-2 rounded-md bg-[#FFB400] px-6 py-3 font-semibold text-[#0F0F0F] transition hover:bg-[#FFB400]/90 cursor-pointer"
        >
          <ArrowLeft size={16} /> Explore Ready-Made
        </button>
      </div>
    );
  }


  return (
    <div>
      <div className="hidden grid-cols-[80px_1fr_100px_120px_110px_130px] gap-6 border-b border-white/10 pb-3 font-sans text-xs font-semibold uppercase tracking-wide text-white/45 sm:grid sm:items-center">
        <span />
        <span>Product</span>
        <span className="text-right">Price</span>
        <span className="text-center">Quantity</span>
        <span className="text-right">Subtotal</span>
        <span className="text-right">Total</span>
      </div>

      <div>
        {cartItems.map((item) => {
          return <CartItem key={item.id } item={item} />;
        })}
      </div>

      {/* Bottom Actions */}
      <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
        <button
          type="button"
          onClick = {() => {navigate("/ready-made")}}
          className="flex items-center justify-center gap-2 rounded-md border border-white/15 px-5 py-3 font-sans text-sm text-white/80 transition-colors duration-200 hover:border-[#FFB400] hover:text-[#FFB400] cursor-pointer"
        >
          <ArrowLeft size={15} /> Continue Shopping
        </button>
      </div>
    </div>
  );
}
