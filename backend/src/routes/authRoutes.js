import { Router } from "express";
import {
  getCurrentUser,
  getAddresses,
  login,
  logout,
  register,
  saveAddress,
  deleteAddress,
} from "../controllers/authController.js";
import { authenticate } from "../middleware/authMiddleware.js";

const router = Router();

router.post("/register", register);
router.post("/login", login);
router.post("/logout", logout);
router.get("/me", authenticate, getCurrentUser);

const addressRouter = Router();
addressRouter.use(authenticate);
addressRouter.get("/", getAddresses);
addressRouter.post("/", saveAddress);
addressRouter.put("/:id", saveAddress);
addressRouter.delete("/:id", deleteAddress);

export default router;
export { addressRouter };
