const express = require('express');
const cors = require('cors');
const productService = require('./services/productService');

const app = express();
app.use(express.json());
app.use(cors());

// Middleware פשוט לבדיקת Bearer Token (לריסלרים)
const authenticateReseller = (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (authHeader === 'Bearer secret-token-123') { // במציאות זה יהיה ב-ENV
    next();
  } else {
    res.status(401).json({ error_code: "UNAUTHORIZED", message: "Invalid token" });
  }
};

// GET /api/v1/products
app.get('/api/v1/products', async (req, res) => {
  const products = await productService.getAllAvailable();
  res.json(products);
});

// POST /api/v1/products/:id/purchase
app.post('/api/v1/products/:id/purchase', authenticateReseller, async (req, res) => {
  try {
    const { reseller_price } = req.body;
    const result = await productService.purchaseProduct(req.params.id, reseller_price);
    res.json(result);
  } catch (err) {
    // ניהול שגיאות לפי הפורמט שביקשו
    const status = err.message === "PRODUCT_NOT_FOUND" ? 404 : 400;
    res.status(status).json({ error_code: err.message, message: err.message });
  }
});

app.listen(3000, () => console.log('Server running on port 3000'));