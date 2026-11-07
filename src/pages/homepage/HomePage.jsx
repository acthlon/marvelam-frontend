import { useEffect, useState } from "react";
import { useLocation } from "react-router";
import { Banner } from "../../components/home/Banner";
import { Header } from "../../components/layout/Header";
import axios from "axios";
import { ReadyMadeCategory } from "../../components/home/ReadyMadeCategory";
import { FlashSales } from "../../components/home/FlashSales";
import { NewArrivals } from "../../components/home/NewArrivals";
import { FabricCategories } from "../../components/home/FabricsCategories";
import { Reviews } from "../../components/home/Reviews";
import Footer from "../../components/layout/Footer";
import { Socials } from "../../components/home/Socials";

// Place this right above function HomePage()
let cachedHomeData = null;

function HomePage() {
  // Use cached data if available, so it never flashes "Loading..." again
  const [homeData, setHomeData] = useState(cachedHomeData || null);
  const location = useLocation();

  const loadHomeData = async () => {
    try {
      const response = await axios.get("/api/v1/home/");
      setHomeData(response.data);
      cachedHomeData = response.data; // Save in memory
    } catch (error) {
      console.error(error);
    }
  };

  useEffect(() => {
    if (!cachedHomeData) {
      loadHomeData();
    }
  }, []);

  const bannersData = homeData?.banners || [];
  const productCategoryData = homeData?.product_categories || [];
  const fabricCategoriesData = homeData?.material_categories || [];
  const featuredItems = homeData?.featured_items || [];
  const newArrivals = homeData?.new_arrivals || [];
  const reviewsData = homeData?.reviews || [];

  useEffect(() => {
    if (location.hash === "#categories" && homeData) {
      const categorySection = document.getElementById("categories");
      if (categorySection) {
        setTimeout(() => {
          const header = document.querySelector("header");
          const headerHeight = header ? header.offsetHeight : 175;
          const totalOffset = headerHeight + 90; // Centered offset

          const targetPosition =
            categorySection.getBoundingClientRect().top +
            window.pageYOffset -
            totalOffset;

          window.scrollTo({
            top: targetPosition,
            behavior: "smooth",
          });
        }, 100);
      }
    }
  }, [location.hash, homeData]);

  if (bannersData.length === 0) {
    return <div className="p-8 text-white">Loading...</div>;
  }
  return (
    <>
      <Header />
      <Banner banners={bannersData} />
      <div id="categories" className="scroll-mt-[200px]">
        <ReadyMadeCategory productCategories={productCategoryData} />
        <FabricCategories fabricCategories={fabricCategoriesData} />
      </div>
      <FlashSales featuredItems={featuredItems} />
      <NewArrivals newArrivals={newArrivals} />
      <Reviews reviews={reviewsData} />
      <Socials />
      <Footer />
    </>
  );
}

export default HomePage;
