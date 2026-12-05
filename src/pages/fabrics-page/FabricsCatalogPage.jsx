import { useState, useEffect } from "react";
import ToolBarAndGrid from "../../components/catalog/ToolBarAndGrid";
import PageHero from "../../components/catalog/PageHero";
import Sidebar from "../../components/catalog/SideBar";

import apiClient, {ENDPOINTS}  from "../../utils/client"

export default function FabricsCatalog() {
  const [catalogData, setCatalogData] = useState({
    count: 0,
    next: null,
    previous: null,
    results: [],
    all_products_categories: [],
  });

  const [selectedQualityCategory, setSelectedQualityCategory] = useState("all");
  const [selectedRating, setSelectedRating] = useState("all");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [maxPrice, setMaxPrice] = useState(200000);

  const loadCatalogData = async () => {
    const response = await apiClient.get(ENDPOINTS.MATERIALS);
    setCatalogData(response.data);
  };

  useEffect(() => {
    loadCatalogData();
  }, []);

  return (
    <>
      <PageHero />
      <main className="mx-auto mt-8 flex max-w-7xl flex-col gap-8 px-4 pb-16 sm:px-8 lg:flex-row">
        {" "}
        <Sidebar
          catalogData={catalogData}
          maxPrice={maxPrice}
          selectedCategory={selectedCategory}
          selectedQualityCategory={selectedQualityCategory}
          selectedRating={selectedRating}
        />
        <ToolBarAndGrid catalogData={catalogData} />
      </main>
    </>
  );
}
