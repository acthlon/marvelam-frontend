import { useEffect, useState } from "react";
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



function HomePage() {
  const [homeData, setHomeDate] = useState([]);
  const loadHomeData = async () => {
    const response = await axios.get("/api/v1/home/");
    setHomeDate(response.data);
  };
  useEffect(() => {
    loadHomeData();
  }, []);

  const bannersData = homeData?.banners || [];
  const productCategoryData = homeData?.product_categories || [];
  const fabricCategoriesData = homeData?.material_categories || [];
  const featuredProducts = homeData?.featured_products || [];
  const newArrivals = homeData?.new_arrivals || []
const reviewsData = homeData?.reviews || [];

  if (bannersData.length === 0) {
    return <div className="p-8 text-white">Loading...</div>;
  }
  return (
    <>
      <Header />
      <Banner banners={bannersData} />
      <ReadyMadeCategory productCategories={productCategoryData} />
      <FabricCategories fabricCategories={fabricCategoriesData} />
      <FlashSales featuredProducts={featuredProducts} />
      <NewArrivals newArrivals={newArrivals} />
      <Reviews reviews={reviewsData} />
      <Socials />
      <Footer />
    </>
  );
}

export default HomePage;
