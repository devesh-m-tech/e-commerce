import express from "express";
import {
  adddeals,
  getAlldeals,
  getdealsById,
  updatedeals,
  deletedeals,
  toggleDealStatus,
  setFeaturedDeal,
  getDealsPageConfig,
  updateDealsPageConfig,
} from "../controllers/DealsControllers.js";
import { isAdminAuth, isAdmin } from "../middelware/isAdminAuth.js";
import { uploadDealsImage, handleDealsMulterError } from "../middelware/dealsMulter.js";

const router = express.Router();

// ── Deals Page Content & Config (MUST be defined before /deals/:dealsId) ──
router.get('/deals/config', getDealsPageConfig);
router.put('/deals/config', isAdminAuth, isAdmin, updateDealsPageConfig);

// ── Deals CRUD ──
router.post('/add/deals', isAdminAuth, isAdmin, uploadDealsImage, handleDealsMulterError, adddeals);
router.get('/all/deals', getAlldeals);
router.get('/deals/all', getAlldeals);
router.get('/deals', getAlldeals);
router.get('/deals/:dealsId', getdealsById);
router.put('/update/deals/:dealsId', isAdminAuth, isAdmin, uploadDealsImage, handleDealsMulterError, updatedeals);
router.patch('/deals/:dealsId/toggle-status', isAdminAuth, isAdmin, toggleDealStatus);
router.patch('/deals/:dealsId/featured', isAdminAuth, isAdmin, setFeaturedDeal);
router.delete('/delete/deals/:dealsId', isAdminAuth, isAdmin, deletedeals);

export default router;
