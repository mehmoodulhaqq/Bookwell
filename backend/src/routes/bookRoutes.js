import { Router } from "express";
import {
  getBookFilters,
  getBookById,
  getBooks,
} from "../controllers/bookController.js";

const router = Router();

router.get("/", getBooks);
router.get("/filters", getBookFilters);
router.get("/:id", getBookById);

export default router;
