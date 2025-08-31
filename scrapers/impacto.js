import puppeteer from 'puppeteer';
import Product from '../models/Product.js';
import { CATEGORY_CONFIG } from '../config/scrapingConfig.js';
import { PriceParser } from '../utils/priceParser.js';

export async function scrapeImpactoByCategory() {
  const browser = await puppeteer.launch({ 
    headless: "new",
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });
  
  const page = await browser.newPage();
  
  const categories = CATEGORY_CONFIG.impacto.categories;

  for (const category of categories) {
    console.log(`\nScrapeando Impacto - categoría: ${category.name}`);
    
    let currentPage = 1;
    let hasNextPage = true;

    while (hasNextPage) {
      const pageUrl = category.pagination ? 
        `${category.url}&page=${currentPage}` : 
        category.url;

      console.log(`Página ${currentPage}: ${pageUrl}`);
      
      try {
        await page.goto(pageUrl, { 
          waitUntil: 'networkidle2',
          timeout: 30000
        });
        
        // Delay
        await new Promise(resolve => setTimeout(resolve, 3000));

        // Extraer enlaces de productos de Impacto (selectores específicos)
        const productLinks = await page.evaluate(() => {
          const links = Array.from(document.querySelectorAll('a[href*="/producto/"]'));
          return links.map(link => link.href).filter((href, index, self) => 
            href && self.indexOf(href) === index
          );
        });

        console.log(`Encontrados ${productLinks.length} productos en Impacto página ${currentPage}`);

        if (productLinks.length === 0) {
          hasNextPage = false;
          break;
        }

        // Scrapear cada producto
        for (const productUrl of productLinks) {
          try {
            const success = await scrapeSingleImpactoProduct(page, productUrl, category.name);
            if (success) {
              await new Promise(resolve => setTimeout(resolve, 1000));
            }
          } catch (error) {
            console.error(`Error scraping producto Impacto:`, error.message);
          }
        }

        hasNextPage = await checkImpactoNextPage(page);
        currentPage++;

      } catch (error) {
        console.error(`Error en página Impacto ${currentPage}:`, error.message);
        hasNextPage = false;
      }
    }
  }

  await browser.close();
  console.log('Scraping de Impacto completado!');
}

async function scrapeSingleImpactoProduct(page, productUrl, categoryName) {
  try {
    await page.goto(productUrl, { 
      waitUntil: 'networkidle2',
      timeout: 15000
    });

    await new Promise(resolve => setTimeout(resolve, 2000));

    const productData = await page.evaluate((catName) => {
      // SELECTOR MEJORADO: Solo el precio actual
      const priceElement = document.querySelector('.regular-price');
      let priceText = '';
      if (priceElement) {
        priceText = priceElement.firstChild?.textContent?.trim() || priceElement.textContent;
        priceText = priceText.split('antes')[0].trim();
      }

      // Nombre del producto
      const name = document.querySelector('h1.product-title, h1.product-name, h1')?.innerText.trim() || 
                  document.querySelector('title')?.innerText.split('|')[0].trim();

      // Extraer imagen - Impacto
      const imageElement = document.querySelector('.product-image img, .product-gallery img, img.main-image');
      const imageUrl = imageElement ? imageElement.src : '';

      return {
        name: name || 'Producto sin nombre',
        priceText: priceText,
        store: 'Impacto',
        logo: 'https://www.impacto.com.pe/logo.png',
        productUrl: window.location.href,
        productImageUrl: imageUrl,
        category: catName
      };
    }, categoryName);

    // DEBUG
    console.log(`[Impacto] Imagen: ${productData.productImageUrl}`);

    // Parsear el precio
    const parsedPrice = PriceParser.parseImpacto(productData.priceText);
    
    if (parsedPrice) {
      await Product.findOneAndUpdate(
        { productUrl: productData.productUrl },
        { 
          ...productData,
          price: parsedPrice,
          priceText: undefined
        },
        { upsert: true, new: true }
      );
      console.log(`✓ [Impacto] ${productData.name} - S/ ${parsedPrice}`);
      return true;
    } else {
      console.log(`✗ [Impacto] SIN PRECIO: ${productData.name}`);
      return false;
    }
    
  } catch (error) {
    console.error(`ERROR en producto Impacto:`, error.message);
    return false;
  }
}
async function checkImpactoNextPage(page) {
  return await page.evaluate(() => {
    const nextButton = document.querySelector('.pagination-next, .next-page, a[rel="next"]');
    return nextButton !== null;
  });
} 