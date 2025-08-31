import { scrapeComputerShopperUByCategory } from '../scrapers/computerShopperU.js';
import { scrapeImpactoByCategory } from '../scrapers/impacto.js';

export const runCategoryScraping = async () => {
  console.log('🚀 Iniciando scraping por categorías...\n');
  
  try {
    // Ejecutar ambos scrapers en paralelo
    await Promise.allSettled([
      scrapeComputerShopperUByCategory(),
      scrapeImpactoByCategory()
    ]);
    
    console.log('\n✅ Scraping por categorías completado!');
  } catch (error) {
    console.error('❌ Error en scraping por categorías:', error);
  }
};

// Ejecutar si se llama directamente
if (import.meta.url === `file://${process.argv[1]}`) {
  runCategoryScraping();
}