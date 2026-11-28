import { Router } from "express";
import {
  addCartItem,
  clearCart,
  getCart,
  removeCartItem,
  updateCartItem,
} from "../controllers/cartController.js";
import { authenticate } from "../middleware/authMiddleware.js";

const router = Router();

router.use(authenticate);
router.get("/", getCart);
router.post("/items", addCartItem);
router.patch("/items/:bookId", updateCartItem);
router.delete("/items/:bookId", removeCartItem);
router.delete("/", clearCart);

export default router;