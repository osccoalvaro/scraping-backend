import 'dotenv/config';
import { runCategoryScraping } from './categoryScraper.js';
import connectDB from '../db.js';
import mongoose from 'mongoose';

const runTest = async () => {
  try {
    await connectDB();
    console.log('✅ Conectado a MongoDB');
    
    // Opcional: limpiar solo si es necesario
    // await mongoose.connection.db.collection('products').deleteMany({});
    
    console.log('🚀 Iniciando scraping...');
    await runCategoryScraping();
    
    // Verificar resultados
    const count = await mongoose.connection.db.collection('products').countDocuments();
    console.log(`\n📊 RESULTADOS:`);
    console.log(`Total de productos en BD: ${count}`);
    
    if (count > 0) {
      const sampleProducts = await mongoose.connection.db.collection('products').find().limit(5).toArray();
      console.log('\n🔍 Primeros productos:');
      sampleProducts.forEach((product, index) => {
        console.log(`${index + 1}. ${product.name}`);
        console.log(`   Precio: S/ ${product.price} | Tienda: ${product.store}`);
        console.log(`   Categoría: ${product.category}`);
        console.log(`   URL: ${product.productUrl.substring(0, 60)}...`);
        console.log('---');
      });
    } else {
      console.log('❌ No se guardaron productos. Revisa los selectores.');
    }
    
    process.exit(0);
  } catch (error) {
    console.error('❌ Error en el test:', error);
    process.exit(1);
  }
};

runTest();