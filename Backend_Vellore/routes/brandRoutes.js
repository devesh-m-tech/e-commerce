import express from 'express';
import { createBrand, getAllBrands, getBrandById, updateBrand, deleteBrand } from '../controllers/BrandCC.js';
import { isAdminAuth, isAdmin } from "../middelware/isAdminAuth.js";
import {upload} from '../middleware/brandMulter.js';

const router = express.Router();

const uploadLogoMiddleware = (req, res, next) => {
  upload.single("logo")(req, res, (err) => {
    if (err) {
      return res.status(400).json({ message: err.message });
    }
    next();
  });
};

// Admin-only routes
router.post('/create', isAdminAuth, uploadLogoMiddleware, createBrand);
router.put('/update/:id', isAdminAuth, uploadLogoMiddleware, updateBrand);
router.delete('/delete/:id', isAdminAuth,isAdmin, deleteBrand);

// Public routes (can be accessed by anyone)
router.get('/', getAllBrands);
router.get('/all', getAllBrands);
router.get('/create', (req, res) => {
  res.status(405).json({ message: 'Method not allowed. Use POST /api/brand/create to create a brand.' });
});
router.get('/:id', getBrandById);

export default router;