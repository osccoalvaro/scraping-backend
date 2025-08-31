import puppeteer from 'puppeteer';
import Product from '../models/Product.js';
import { CATEGORY_CONFIG } from '../config/scrapingConfig.js';
import { PriceParser } from '../utils/priceParser.js';

export async function scrapeComputerShopperUByCategory() {
  const browser = await puppeteer.launch({ 
    headless: "new",
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });
  
  const page = await browser.newPage();
  
  const categories = CATEGORY_CONFIG.computerShopperU.categories;

  for (const category of categories) {
    console.log(`\nScrapeando categoría: ${category.name}`);
    
    let currentPage = 1;
    let hasNextPage = true;

    while (hasNextPage) {
      const pageUrl = category.pagination ? 
        `${category.url}?page=${currentPage}` : 
        category.url;

      console.log(`Página ${currentPage}: ${pageUrl}`);
      
      try {
        await page.goto(pageUrl, { 
          waitUntil: 'networkidle2',
          timeout: 30000
        });
        
        await new Promise(resolve => setTimeout(resolve, 3000));

        // Extraer enlaces de productos
        const productLinks = await page.evaluate(() => {
          const links = Array.from(document.querySelectorAll('.product-item a, .product-name a'));
          return links.map(link => link.href).filter(href => href.includes('/producto/'));
        });

        console.log(`Encontrados ${productLinks.length} productos en la página ${currentPage}`);

        if (productLinks.length === 0) {
          hasNextPage = false;
          break;
        }

        // Scrapear cada producto
        for (const productUrl of productLinks) {
          try {
            await scrapeSingleProduct(page, productUrl, category.name);
            await new Promise(resolve => setTimeout(resolve, 1000)); // Delay entre productos
          } catch (error) {
            console.error(`Error scraping producto ${productUrl}:`, error.message);
          }
        }

        // Verificar si hay siguiente página
        hasNextPage = await checkNextPage(page);
        currentPage++;

      } catch (error) {
        console.error(`Error en página ${currentPage}:`, error.message);
        hasNextPage = false;
      }
    }
  }

  await browser.close();
  console.log('Scraping de ComputerShopperU completado!');
}


async function scrapeSingleProduct(page, productUrl, categoryName) {
  try {
    await page.goto(productUrl, { 
      waitUntil: 'networkidle2',
      timeout: 15000
    });

    await new Promise(resolve => setTimeout(resolve, 2000));

    const productData = await page.evaluate((catName) => {
      // Extraer el texto crudo del precio
      const priceElement = document.querySelector('.current-price, .price, .product-price');
      let priceText = priceElement ? priceElement.innerText : '';

      // Extraer nombre
      const name = document.querySelector('h1.product-title, h1.product_name, h1.title')?.innerText.trim() || 
                  document.querySelector('title')?.innerText.split('|')[0].trim();

      // Extraer imagen - ComputerShopperU
      const imageElement = document.querySelector('.product-cover-link img, .product-thumbnail img, .product-image img');
      const imageUrl = imageElement ? imageElement.src : '';

      return {
        name: name || 'Producto sin nombre',
        priceText: priceText,
        store: 'ComputerShopperU',
        logo: 'https://computershopperu.com/logo.png',
        productUrl: window.location.href,
        productImageUrl: imageUrl,
        category: catName
      };
    }, categoryName);

    // Parsear el precio
    const parsedPrice = PriceParser.parseComputerShopperU(productData.priceText);
    
    console.log(`[ComputerShopperU] Imagen: ${productData.productImageUrl}`);

    if (parsedPrice) {
      const result = await Product.findOneAndUpdate(
        { productUrl: productData.productUrl },
        { 
          ...productData,
          price: parsedPrice,
          priceText: undefined
        },
        { upsert: true, new: true }
      );
      
      console.log(`✓ GUARDADO: ${productData.name} - S/ ${parsedPrice}`);
      return true;
    } else {
      console.log(`✗ SIN PRECIO: ${productData.name}`);
      return false;
    }
    
  } catch (error) {
    console.error(`ERROR en producto:`, error.message);
    return false;
  }
}
async function checkNextPage(page) {
  return await page.evaluate(() => {
    const nextButton = document.querySelector('.pagination .next, a[rel="next"]');
    return nextButton !== null && !nextButton.disabled;
  });
}