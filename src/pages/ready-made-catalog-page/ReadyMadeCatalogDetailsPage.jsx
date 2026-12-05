import { useState, useEffect, useMemo } from "react";
import {  useNavigate, useParams} from "react-router";

import { ChevronRight } from "lucide-react";

import ReadyMadeInfoPanel from "../../components/catalog-item-details/ReadyMadeInfoPanel";
import Gallery from "../../components/catalog-item-details/Gallery";
import TabsSection from "../../components/catalog-item-details/TabSection";
import RelatedItems from "../../components/common/RelatedItems";
import { theme } from "../../utils/theme";
import apiClient, {ENDPOINTS} from "../../utils/client"


export default function ReadyMadeCatalogDetailsPage({ onBackToCatalog }) {
  const [data, setData] = useState({});
  const [selectedColor, setSelectedColor] = useState(null);
  const [loading, setLoading] = useState(true);

  const {slug,id} = useParams()
 
  const navigate = useNavigate();

  useEffect(() => {
    let isSubscribed = true;

    const loadData = async () => {
           
      if (!slug || !id) {
        if (isSubscribed) setLoading(false);
        return;
      }

      setLoading(true);
      try {

        if (slug && id) {
          const response = await apiClient.get(ENDPOINTS.PRODUCT_DETAIL_URL(slug,id));
          if (isSubscribed) {
            setData(response.data || {});
          }
        }
      } catch (err) {
        console.error("Failed to load ready-made detail data:", err);
      } finally {
        if (isSubscribed) setLoading(false);
      }
    };

    loadData();

    return () => {
      isSubscribed = false;
    };
  }, [slug,id]);

  const {
    product_info: productInfo = {},
    videos: rawVideos = [],
    similar_products: similarProducts = [],
    reviews_data: reviewsData = {},
    variant_details: variantDetails = [],
    fabric_care: fabricCare = "",
    details = "",
  } = data;

  // Normalize videos to an Array even if the backend returns null or omits it
  const videos = Array.isArray(rawVideos) ? rawVideos : [];

  const colorKeys = useMemo(
    () => variantDetails.map((variant) => variant.color).filter(Boolean),
    [variantDetails],
  );

  // Derive active color safely without cascading state when colorKeys match
  const activeColor =
    selectedColor && colorKeys.includes(selectedColor)
      ? selectedColor
      : colorKeys[0] || null;

  const galleryImages = useMemo(() => {
    const group =
      variantDetails.find((variant) => variant.color === activeColor) ||
      variantDetails[0];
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

    if (list.length === 0) {
      list.push(
        `https://picsum.photos/seed/${productInfo?.id || "fallback-ready-made"}/700/900`,
      );
    }

    return list;
  }, [activeColor, variantDetails, productInfo?.id]);

  const handleBack = () => {
    if (onBackToCatalog) {
      onBackToCatalog();
    } else {
      navigate("/ready-made");
    }
  };

  if (loading) {
    return (
      <div
        className={`min-h-screen font-sans flex items-center justify-center ${theme.page}`}
      >
        <p className="text-[#FFB400] text-sm tracking-widest uppercase animate-pulse">
          Loading Ready-Made Piece...
        </p>
      </div>
    );
  }

  return (
    <div className={`min-h-screen font-sans antialiased ${theme.page}`}>
      {/* Extra bottom padding on small screens so the sticky buy bar never covers content */}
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
                onClick={() => navigate("/")}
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
                onClick={handleBack}
                className="hover:text-[#FFB400]"
              >
                Ready-Made Collection
              </button>
            </li>
            <li aria-hidden="true">
              <ChevronRight size={12} />
            </li>
            <li>{productInfo?.category || "Ready-Made"}</li>
            <li aria-hidden="true">
              <ChevronRight size={12} />
            </li>
            <li className="text-[#FFB400]" aria-current="page">
              {productInfo?.name}
            </li>
          </ol>
        </nav>

        {/* Gallery + Ready-Made Purchase Panel */}
        <div className="grid gap-8 lg:grid-cols-2 lg:gap-12">
          <Gallery
            images={galleryImages}
            videos={videos}
            productName={productInfo?.name}
            isNewArrival={productInfo?.is_new_arrival}
            percentDiscount={productInfo?.percent_discount}
          />
          <ReadyMadeInfoPanel
            productInfo={productInfo}
            variantDetails={variantDetails}
            selectedColor={activeColor}
            onColorChange={setSelectedColor}
          />
        </div>

        <TabsSection
          description={productInfo?.description}
          details={details}
          fabricCare={fabricCare}
          reviewsData={reviewsData}
        />

        <RelatedItems similarProducts={similarProducts} />
      </main>
    </div>
  );
}
