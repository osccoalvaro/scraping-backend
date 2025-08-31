import express from 'express';
import { getProductComparison, getGroupedProducts } from '../controllers/products.js';

const router = express.Router();

router.get('/compare', getProductComparison);
router.get('/grouped', getGroupedProducts); // Nuevo endpoint

export default router;