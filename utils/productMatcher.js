export class ProductMatcher {
  // Normalizar texto para comparación
  static normalizeText(text) {
    return text
      .toLowerCase()
      .replace(/[^\w\s]/g, ' ') // Remover caracteres especiales
      .replace(/\s+/g, ' ')     // Múltiples espacios a uno
      .trim();
  }

  // Extraer modelo/PN del nombre
  static extractModel(name) {
    const modelPatterns = [
      /(?:pn|modelo|part number|sku)[:\s]*([a-z0-9\-]+)/i,
      /\(([a-z0-9\-]+)\)/i,
      /\b([a-z0-9]{3,}-[a-z0-9]{3,})\b/i
    ];
    
    for (const pattern of modelPatterns) {
      const match = name.match(pattern);
      if (match) return match[1].toLowerCase();
    }
    return null;
  }

  // Calcular similitud entre dos nombres
  static similarityScore(name1, name2) {
    const normalized1 = this.normalizeText(name1);
    const normalized2 = this.normalizeText(name2);
    
    // Coincidencia exacta de modelo
    const model1 = this.extractModel(name1);
    const model2 = this.extractModel(name2);
    if (model1 && model2 && model1 === model2) return 1.0;
    
    // Coincidencia parcial por palabras clave
    const words1 = normalized1.split(' ');
    const words2 = normalized2.split(' ');
    
    const commonWords = words1.filter(word => 
      word.length > 3 && words2.includes(word)
    );
    
    const similarity = commonWords.length / Math.max(words1.length, words2.length);
    return similarity;
  }

  // Agrupar productos similares
  static groupSimilarProducts(products, threshold = 0.6) {
    const groups = [];
    
    for (const product of products) {
      let matched = false;
      
      for (const group of groups) {
        const similarity = this.similarityScore(group.name, product.name);
        if (similarity >= threshold) {
          group.variants.push(product);
          matched = true;
          break;
        }
      }
      
      if (!matched) {
        groups.push({
          id: product._id || Math.random().toString(36).substr(2, 9),
          name: product.name,
          category: product.category,
          image: product.image,
          variants: [product]
        });
      }
    }
    
    return groups;
  }
}