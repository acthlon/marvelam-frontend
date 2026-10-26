import { Header } from "../../components/layout/Header";
import { useState,useEffect } from "react";
import axios from "axios";



function DressesCatalog() {
  const [products, setProducts] = useState([]);

  const loadProductData = async () => {
    const response = await axios.get("/api/v1/products/");
    setProducts(response);
  };

  useEffect(() => {
    loadProductData()
  });
  return (
    <>
      <Header />

    </>
  );
}

export default DressesCatalog;
