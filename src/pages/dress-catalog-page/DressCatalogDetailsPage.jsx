import { useState, useEffect, useMemo } from "react";
import { ChevronRight } from "lucide-react";
import TabsSection from "../../components/catalog-item-details/TabSection";
import Gallery from "../../components/catalog-item-details/Gallery";
import { useLocation } from "react-router";
import axios from "axios";
import toRelativePath from "../../utils/relativePath";

import ReadyMadeInfoPanel from "../../components/catalog-item-details/ReadyMadeInfoPanel";

import RelatedItems from "../../components/common/RelatedItems";
import { theme } from "../../utils/theme";

export default function DressCatalogDetailsPage({ onBackToCatalog = () => {} }) {
  const [data, setData] = useState([]);
  const [selectedColor, setSelectedColor] = useState(null);
  const [cartCount, setCartCount] = useState(0);

  const groupedVariantSizes = null;

  const location = useLocation();

  const rawUrl = location?.state.itemDetailUrl;
  const detailUrl = toRelativePath(rawUrl);
  console.log(detailUrl);

  const loadData = async () => {
    const response = await axios.get(detailUrl);
    setData(response.data);
    // console.log(response.data);
  };

  const {
    product_info: productInfo = {},
    videos: rawVideos = [],
    similar_products: similarProducts = [],
    reviews_data: reviewsData = {},
    add_to_cart_url: addToCartUrl = "",
    variant_details: variantDetails = [],
    fabric_care: fabricCare = "",
    details: details = "",
  } = data;

  // Guarantees an Array even if the backend returns `videos: null` or omits it
  const videos = Array.isArray(rawVideos) ? rawVideos : [];

  useEffect(() => {
    loadData();
  }, []);

  // Dummy cart: just counts what was added. Replace with your real cart call.
  const handleAddToCart = (item, options) => {
    setCartCount((c) => c + (options?.quantity || 1));
    console.log("add to cart", item, options);
  };

  // Color codes from variantDetails
  const colorKeys = useMemo(
    () => variantDetails.map((variant) => variant.color),

    [variantDetails],
  );

  useEffect(() => {
    if (
      colorKeys.length > 0 &&
      (!selectedColor || !colorKeys.includes(selectedColor))
    ) {
      setSelectedColor(colorKeys[0]);
    }
  }, [colorKeys, selectedColor]);

  // Gallery images for the selected color, primary image first
  const galleryImages = useMemo(() => {
    const group = variantDetails.find(
      (variant) => variant.color === selectedColor,
    );
    const list = [];
    [...(group?.images || [])]
      .sort((a, b) => {
        if (a.is_primary && !b.is_primary) return -1;
        if (!a.is_primary && b.is_primary) return 1;
        return (a.display_order ?? 0) - (b.display_order ?? 0);
      })
      .forEach((img) => {
        const url = typeof img === "string" ? img : img?.image;
        if (url && !list.includes(url)) list.push(url);
      });
    if (list.length === 0)
      list.push(`https://picsum.photos/seed/${productInfo.id}/700/900`);
    return list;
  }, [selectedColor, variantDetails, productInfo.id]);

  return (
    <div className={`min-h-screen font-sans antialiased ${theme.page}`}>
      {/* extra bottom padding on small screens so the sticky buy bar never covers content */}
      <main className="mx-auto max-w-7xl px-4 pb-28 pt-6 sm:px-8 lg:pb-16">
        {/* Breadcrumb */}
        <nav
          aria-label="Breadcrumb"
          className={`mb-5 font-sans text-xs ${theme.muted}`}
        >
          <ol className="flex flex-wrap items-center gap-2">
            <li>
              <button
                type="button"
                onClick={onBackToCatalog}
                className="hover:text-[#FFB400]"
              >
                Home
              </button>
            </li>
            <li aria-hidden="true">
              <ChevronRight size={12} />
            </li>
            <li>
              <button
                type="button"
                onClick={onBackToCatalog}
                className="hover:text-[#FFB400]"
              >
                Ready-Made Collection
              </button>
            </li>
            <li aria-hidden="true">
              <ChevronRight size={12} />
            </li>
            <li>{productInfo.category}</li>
            <li aria-hidden="true">
              <ChevronRight size={12} />
            </li>
            <li className="text-[#FFB400]" aria-current="page">
              {productInfo.name}
            </li>
          </ol>
        </nav>

        {/* Gallery + product info */}
        <div className="grid gap-8 lg:grid-cols-2 lg:gap-12">
          <Gallery
            images={galleryImages}
            videos={videos}
            productName={productInfo.name}
            isNewArrival={productInfo.is_new_arrival}
            percentDiscount={productInfo.percent_discount}
          />
          <ReadyMadeInfoPanel 
            productInfo={productInfo}
            variantDetails={variantDetails}
            groupedVariantSizes={groupedVariantSizes}
            addToCartUrl={addToCartUrl}
            selectedColor={selectedColor}
            onColorChange={setSelectedColor}
            galleryImages={galleryImages}
            onAddToCart={handleAddToCart}
          />
        </div>

        <TabsSection
          description={productInfo.description}
          details={details}
          fabricCare={fabricCare}
          reviewsData={reviewsData}
        />

        <RelatedItems similarProducts={similarProducts} />
      </main>
    </div>
  );
}
