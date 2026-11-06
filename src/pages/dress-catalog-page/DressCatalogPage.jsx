import { Header } from "../../components/layout/Header";
import { useState, useEffect } from "react";
import axios from "axios";
import Footer from "../../components/layout/Footer";
import ToolBarAndGrid from "../../components/catalog/ToolBarAndGrid";
import PageHero from "../../components/catalog/PageHero";
import Sidebar from "../../components/catalog/SideBar";

function DressesCatalog() {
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
    const response = await axios.get("/api/v1/products/");
    setCatalogData(response.data);
    // console.log(response.data)
  };

  useEffect(() => {
    loadCatalogData();
  }, []);
  return (
    <>
      <Header />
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

      <Footer />
    </>
  );
}

export default DressesCatalog;
