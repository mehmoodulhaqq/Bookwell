import { Router } from "express";
import {
  adjustInventory, getAdminReviews, getCategoriesAdmin, getCustomer, getCustomers,
  getDashboard, getInventory, getOrder, getOrders, getPromotions, getSettings,
  moderateReview, saveCategory, savePromotion, setCategoryStatus,
  setPromotionStatus, updateOrderStatus, updateSettings,
} from "../controllers/adminController.js";
import { createBook, getAdminBooks, setBookStatus, updateBook } from "../controllers/bookController.js";
import { authenticate, requireRole } from "../middleware/authMiddleware.js";
import { uploadBookCover } from "../middleware/uploadMiddleware.js";

const router = Router();
router.use(authenticate, requireRole("admin"));

router.get("/dashboard", getDashboard);
router.get("/books", getAdminBooks);
router.post("/books", uploadBookCover, createBook);
router.patch("/books/:id", uploadBookCover, updateBook);
router.patch("/books/:id/status", setBookStatus);
router.get("/categories", getCategoriesAdmin);
router.post("/categories", saveCategory);
router.patch("/categories/:id", saveCategory);
router.patch("/categories/:id/status", setCategoryStatus);
router.get("/inventory", getInventory);
router.post("/inventory/:bookId/adjustments", adjustInventory);
router.get("/orders", getOrders);
router.get("/orders/:id", getOrder);
router.patch("/orders/:id/status", updateOrderStatus);
router.get("/customers", getCustomers);
router.get("/customers/:id", getCustomer);
router.get("/reviews", getAdminReviews);
router.patch("/reviews/:id/moderation", moderateReview);
router.get("/promotions", getPromotions);
router.post("/promotions", savePromotion);
router.patch("/promotions/:id", savePromotion);
router.patch("/promotions/:id/status", setPromotionStatus);
router.get("/settings", getSettings);
router.put("/settings", updateSettings);

export default router;
