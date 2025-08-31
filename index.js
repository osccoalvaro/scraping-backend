import express from 'express';
import cors from 'cors';
import connectDB from './db.js';
import productRoutes from './routes/products.js';
import { runCategoryScraping } from './scripts/categoryScraper.js'; // Nuevo scraper por categorías
import cron from 'node-cron';

const app = express();
app.use(cors());
app.use(express.json());

// Conectar a MongoDB
connectDB();

// Rutas
app.use('/api/products', productRoutes);

// Función para ejecutar el scraper por categorías
const runScraping = async () => {
  try {
    console.log('🚀 Iniciando scraping por categorías...');
    await runCategoryScraping();
    console.log('✅ Scraping por categorías completado!');
  } catch (error) {
    console.error('❌ Error en el scraping por categorías:', error);
  }
};

// Opción: Ejecutar inmediatamente al iniciar (solo en desarrollo)
if (process.env.NODE_ENV === 'development') {
  runScraping();
}

// Programar ejecución periódica (cada 6 horas)
cron.schedule('0 */6 * * *', runScraping);

// Programar ejecución diaria a las 3 AM (backup)
cron.schedule('0 3 * * *', () => {
  console.log('⏰ Ejecutando scraping automático diario...');
  runScraping();
});

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => console.log(`🌐 Servidor en puerto ${PORT}`));