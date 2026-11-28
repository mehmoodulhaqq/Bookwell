import { Router } from "express";
import {
  createOrder,
  getMyOrderById,
  getMyOrders,
  listPaymentMethods,
} from "../controllers/orderController.js";
import { authenticate, optionalAuthenticate } from "../middleware/authMiddleware.js";

const router = Router();

router.get("/payment-methods", listPaymentMethods);
router.get("/my-orders", authenticate, getMyOrders);
router.get("/", authenticate, getMyOrders);
router.get("/:id", optionalAuthenticate, getMyOrderById);
router.post("/", optionalAuthenticate, createOrder);

export default router;
