import 'dotenv/config';
import puppeteer from 'puppeteer';

const debugImpacto = async () => {
  const browser = await puppeteer.launch({ headless: false }); // Headful para ver qué pasa
  const page = await browser.newPage();
  
  const testUrl = 'https://www.impacto.com.pe/catalogo?categoria=Procesador&c=19';
  
  console.log('🔍 Debuggeando Impacto...');
  await page.goto(testUrl, { waitUntil: 'networkidle2' });
  
  await new Promise(resolve => setTimeout(resolve, 5000));
  
  const pageContent = await page.evaluate(() => {
    return {
      title: document.title,
      productLinks: Array.from(document.querySelectorAll('a')).filter(a => 
        a.href.includes('/producto/')
      ).map(a => a.href),
      priceElements: Array.from(document.querySelectorAll('*')).filter(el => 
        el.textContent.includes('S/') || el.textContent.includes('soles')
      ).map(el => ({
        tag: el.tagName,
        class: el.className,
        text: el.textContent.trim().substring(0, 50)
      }))
    };
  });
  
  console.log('📋 Resultados de Impacto:');
  console.log('Título:', pageContent.title);
  console.log('Enlaces de productos:', pageContent.productLinks.length);
  console.log('Elementos de precio:', pageContent.priceElements.slice(0, 3));
  
  await browser.close();
};

debugImpacto();