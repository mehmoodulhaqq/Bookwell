import { Router } from "express";
import {
  addWishlistItem,
  getWishlist,
  removeWishlistItem,
} from "../controllers/wishlistController.js";
import { authenticate, optionalAuthenticate } from "../middleware/authMiddleware.js";

const router = Router();

router.use(optionalAuthenticate);
router.get("/", getWishlist);
router.post("/:bookId", authenticate, addWishlistItem);
router.delete("/:bookId", authenticate, removeWishlistItem);
router.post("/items/:bookId", authenticate, addWishlistItem);
router.delete("/items/:bookId", authenticate, removeWishlistItem);

export default router;
