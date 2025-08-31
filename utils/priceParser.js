export class PriceParser {
  static parseImpacto(priceText) {
    if (!priceText) return null;
    
    console.log(`🔍 [Impacto] Parseando: "${priceText}"`);
    
    // Limpiar el texto específicamente para Impacto
    let cleanText = priceText
      .replace(/\\n/g, ' ') // Eliminar saltos de línea
      .replace(/\s+/g, ' ') // Espacios múltiples a uno
      .replace(/.*(soles|S\/|PEN)/i, '') // Eliminar todo antes de "soles"
      .replace(/[^\d,.\s]/g, '') // Eliminar caracteres no numéricos
      .replace(/\s+/g, '') // Eliminar todos los espacios
      .trim();
    
    console.log(`🔍 [Impacto] Limpio: "${cleanText}"`);
    
    // Para Impacto, el formato es: "356.50-1272.71" o "97.00-346.29"
    // Queremos el segundo precio (el de S/)
    const parts = cleanText.split('-');
    let priceString = parts.length > 1 ? parts[1] : parts[0];
    
    console.log(`🔍 [Impacto] Precio string: "${priceString}"`);
    
    // Si el precio tiene punto decimal (como 1272.71)
    if (priceString.includes('.')) {
      const decimalParts = priceString.split('.');
      if (decimalParts.length === 2) {
        // Formato correcto: 1272.71
        const integerPart = decimalParts[0];
        const decimalPart = decimalParts[1].padEnd(2, '0'); // Asegurar 2 decimales
        
        // Convertir a número
        const priceValue = parseFloat(`${integerPart}.${decimalPart}`);
        return isNaN(priceValue) ? null : priceValue;
      }
    }
    
    // Si no tiene punto decimal, asumir que son enteros
    const priceValue = parseFloat(priceString);
    return isNaN(priceValue) ? null : priceValue;
  }

   static parseComputerShopperU(priceText) {
    if (!priceText) return null;
    
    console.log(`🔍 [ComputerShopperU] Parseando: "${priceText}"`);
    
    // Buscar el patrón específico de ComputerShopperU: "$ 109,99 (S/ 398,16)"
    const match = priceText.match(/S\/\s*([\d.,]+)/);
    if (!match) return null;
    
    let priceString = match[1];
    console.log(`🔍 [ComputerShopperU] Extraído: "${priceString}"`);
    
    // ComputerShopperU usa coma como decimal: "398,16"
    // Reemplazar punto de miles y coma decimal
    let normalized = priceString
      .replace(/\./g, '') // Eliminar puntos de miles (1.000 → 1000)
      .replace(/,/g, '.'); // Coma decimal a punto (398,16 → 398.16)
    
    console.log(`🔍 [ComputerShopperU] Normalizado: "${normalized}"`);
    
    const priceValue = parseFloat(normalized);
    return isNaN(priceValue) ? null : Math.round(priceValue * 100) / 100;
  }
}