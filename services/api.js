export const getProductPrices = async (productName) => {
  try {
    const response = await fetch(`http://localhost:3001/api/products/compare?productName=${encodeURIComponent(productName)}`);
    return await response.json();
  } catch (error) {
    console.error('Error fetching product prices:', error);
    return [];
  }
};