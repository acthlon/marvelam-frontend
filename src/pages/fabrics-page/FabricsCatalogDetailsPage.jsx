import {theme} from "../../utils/theme"

import { useState, useEffect, useMemo } from "react";
import { useLocation, useNavigate } from "react-router";
import axios from "axios";
import {
  ChevronRight,
} from "lucide-react";

import FabricsInfoPanel from "../../components/catalog-item-details/FabricsDetailsPage"
import toRelativePath from "../../utils/relativePath";
import Gallery from "../../components/catalog-item-details/Gallery";
import TabsSection from "../../components/catalog-item-details/TabSection";
import RelatedItems from "../../components/common/RelatedItems";


export default function FabricsCatalogDetailsPage({ onBackToCatalog }) {
  const [data, setData] = useState({});
  const [selectedColor, setSelectedColor] = useState(null);
  const [cartCount, setCartCount] = useState(0);
  const [loading, setLoading] = useState(true);

  const location = useLocation();
  const navigate = useNavigate();

  // Defend against null location.state ($O(1)$)
  const rawUrl = location?.state?.itemDetailUrl;
  const detailUrl = rawUrl ? toRelativePath(rawUrl) : "";

  useEffect(() => {
    let isSubscribed = true;

    const loadData = async () => {
      setLoading(true);
      try {
        let endpoint = detailUrl;

        // Graceful fallback for direct navigation/reload without state
        if (!endpoint) {
          const fallbackRes = await axios.get("/api/v1/materials/");
          const firstItem = fallbackRes.data?.results?.[0] || fallbackRes.data?.[0];
          if (firstItem?.item_detail_url) {
            endpoint = toRelativePath(firstItem.item_detail_url);
          }
        }

        if (endpoint) {
          const response = await axios.get(endpoint);
          if (isSubscribed) {
            setData(response.data || {});
          }
        }
      } catch (err) {
        console.error("Failed to load fabric detail data:", err);
      } finally {
        if (isSubscribed) setLoading(false);
      }
    };

    loadData();
    return () => {
      isSubscribed = false;
    };
  }, [detailUrl]);

  const {
    material_info: productInfo = {},
    videos: rawVideos = [],
    similar_materials: rawSimilarMaterials = [],
    similar_products: rawSimilarProducts = [],
    reviews_data: reviewsData = {},
    variant_details: variantDetails = [],
    fabric_care: fabricCare = "",
    details = "",
  } = data;

  const videos = Array.isArray(rawVideos) ? rawVideos : [];
  const similarProducts = rawSimilarMaterials.length
    ? rawSimilarMaterials
    : rawSimilarProducts;

  const handleAddToCart = (item, options) => {
    setCartCount((c) => c + (options?.quantity || 1));
    console.log("Cart updated:", item, options, "Total items:", cartCount + 1);
  };

  const colorKeys = useMemo(
    () => variantDetails.map((v) => v.color).filter(Boolean),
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

  const galleryImages = useMemo(() => {
    const group =
      variantDetails.find((v) => v.color === selectedColor) ||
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
      list.push(`https://picsum.photos/seed/${productInfo?.id || "fallback-fabric"}/700/900`);
    }

    return list;
  }, [selectedColor, variantDetails, productInfo?.id]);

  const handleBack = () => {
    if (onBackToCatalog) {
      onBackToCatalog();
    } else {
      navigate("/fabrics");
    }
  };

  if (loading) {
    return (
      <div className={`min-h-screen font-sans flex items-center justify-center ${theme.page}`}>
        <p className="text-[#FFB400] text-sm tracking-widest uppercase animate-pulse">
          Loading Exclusive Fabric...
        </p>
      </div>
    );
  }

  return (
    <div className={`min-h-screen font-sans antialiased ${theme.page}`}>
      <main className="mx-auto max-w-7xl px-4 pb-28 pt-6 sm:px-8 lg:pb-16">
        {/* Semantic Breadcrumbs */}
        <nav aria-label="Breadcrumb" className={`mb-5 font-sans text-xs ${theme.muted}`}>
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
                Fabrics Collection
              </button>
            </li>
            <li aria-hidden="true">
              <ChevronRight size={12} />
            </li>
            <li>{productInfo?.category || "Textiles"}</li>
            <li aria-hidden="true">
              <ChevronRight size={12} />
            </li>
            <li className="text-[#FFB400]" aria-current="page">
              {productInfo?.name}
            </li>
          </ol>
        </nav>

        {/* Responsive Grid: Gallery + Bespoke Cut Info Panel */}
        <div className="grid gap-8 lg:grid-cols-2 lg:gap-12">
          <Gallery
            images={galleryImages}
            videos={videos}
            productName={productInfo?.name}
            isNewArrival={productInfo?.is_new_arrival}
            percentDiscount={productInfo?.percent_discount}
          />
          <FabricsInfoPanel
            productInfo={productInfo}
            variantDetails={variantDetails}
            selectedColor={selectedColor}
            onColorChange={setSelectedColor}
            onAddToCart={handleAddToCart}
          />
        </div>

        {/* Tabbed Specifications & Client Reviews */}
        <TabsSection
          description={productInfo?.description}
          details={details}
          fabricCare={fabricCare}
          reviewsData={reviewsData}
        />

        {/* Curated Recommendations */}
        <RelatedItems similarProducts={similarProducts} />
      </main>
    </div>
  );
}