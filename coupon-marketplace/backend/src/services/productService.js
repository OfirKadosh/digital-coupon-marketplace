const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

class ProductService {
  
  // נוסחת חישוב המחיר המינימלי
  calculateMinPrice(cost, margin) {
    return Number(cost) * (1 + Number(margin) / 100);
  }

  async getAllAvailable() {
    const products = await prisma.product.findMany({
      where: { coupon: { isSold: false } },
      include: { coupon: true }
    });

    // מחזירים רק מה שצריך (בלי לחשוף אחוזי רווח)
    return products.map(p => ({
      id: p.id,
      name: p.name,
      description: p.description,
      image_url: p.imageUrl,
      price: this.calculateMinPrice(p.coupon.costPrice, p.coupon.marginPercentage)
    }));
  }

  async purchaseProduct(productId, resellerPrice = null) {
    // שימוש ב-Transaction כדי להבטיח אטומיות
    return await prisma.$transaction(async (tx) => {
      const product = await tx.product.findUnique({
        where: { id: productId },
        include: { coupon: true }
      });

      if (!product) throw new Error("PRODUCT_NOT_FOUND");
      if (product.coupon.isSold) throw new Error("PRODUCT_ALREADY_SOLD");

      const minPrice = this.calculateMinPrice(product.coupon.costPrice, product.coupon.marginPercentage);

      // אם זה ריסלר, בודקים שהוא לא מוכר בפחות מהמינימום
      if (resellerPrice !== null && resellerPrice < minPrice) {
        throw new Error("RESELLER_PRICE_TOO_LOW");
      }

      // סימון כנמכר
      await tx.coupon.update({
        where: { productId: productId },
        data: { isSold: true }
      });

      return {
        product_id: product.id,
        value_type: product.coupon.valueType,
        value: product.coupon.value
      };
    });
  }
}

module.exports = new ProductService();