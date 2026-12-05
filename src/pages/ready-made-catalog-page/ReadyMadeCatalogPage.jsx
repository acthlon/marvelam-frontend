
import { useState, useEffect } from "react";
import axios from "axios";

import ToolBarAndGrid from "../../components/catalog/ToolBarAndGrid";
import PageHero from "../../components/catalog/PageHero";
import Sidebar from "../../components/catalog/SideBar";
import apiClient, {ENDPOINTS} from "../../utils/client"

function ReadyMadeCatalogPage() {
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


  const [error, setError] = useState(null);

  const loadCatalogData = async () => {
    try {

      setError(null);
      const response = await apiClient.get(ENDPOINTS.PRODUCTS);
      setCatalogData(response.data);
    } catch (err) {
      console.error(
        "Catalog API unreachable:",
        err.response?.status,
        err.message,
      );
      setError(
        err.response?.status === 502
          ? "Server is waking up from sleep. Retrying in a few seconds..."
          : "Failed to load catalog products.",
      );
    } 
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

export default ReadyMadeCatalogPage;
