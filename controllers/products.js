import { ProductMatcher } from '../utils/productMatcher.js';
import Product from '../models/Product.js';

export const getGroupedProducts = async (req, res) => {
  try {
    const { category, limit = 50 } = req.query;
    
    let query = {};
    if (category) {
      query.category = new RegExp(category, 'i');
    }
    
    const products = await Product.find(query)
      .limit(parseInt(limit))
      .sort({ createdAt: -1 });
    
    // Agrupar productos similares
    const groupedProducts = ProductMatcher.groupSimilarProducts(products);
    
    // Enriquecer con mejor precio e imagen
    const enrichedProducts = groupedProducts.map(group => {
      // Ordenar variantes por precio (más económico primero)
      const sortedVariants = group.variants.sort((a, b) => (a.price || 0) - (b.price || 0));
      
      const minPrice = sortedVariants[0]?.price || null;
      const maxPrice = sortedVariants[sortedVariants.length - 1]?.price || null;
      
      // Seleccionar la imagen de la tienda con el precio más económico que tenga imagen
      let image = '';
      for (const variant of sortedVariants) {
        if (variant.productImageUrl) {
          image = variant.productImageUrl;
          break;
        }
      }
      
      // Si ninguna variante tiene imagen, usar la primera disponible
      if (!image) {
        image = sortedVariants.find(v => v.productImageUrl)?.productImageUrl || '';
      }

      return {
        ...group,
        id: group.id,
        name: group.name,
        category: group.category,
        minPrice,
        maxPrice,
        image, // Imagen de la tienda más económica
        storeCount: sortedVariants.length,
        variants: sortedVariants // Variantes ordenadas por precio
      };
    });
    
    res.json({
      success: true,
      count: enrichedProducts.length,
      products: enrichedProducts
    });
    
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Error al obtener productos agrupados'
    });
  }
};

// Endpoint existente para comparación individual
export const getProductComparison = async (req, res) => {
  const { productUrl } = req.query; // Cambia a productUrl

  try {
    const prices = await Product.aggregate([
      { $match: { productUrl: new RegExp(productUrl, 'i') } }, // Busca por URL
      { $sort: { createdAt: -1 } },
      {
        $group: {
          _id: "$store",
          name: { $first: "$name" },
          price: { $first: "$price" },
          logo: { $first: "$logo" },
          url: { $first: "$productUrl" },
        },
      },
    ]);

    res.json(prices);
  } catch (error) {
    res.status(500).json({ error: 'Error al comparar precios' });
  }
};




