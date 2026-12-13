import express from "express";
import {
  createGuestUser,
  getGuestUsers,
  getGuestUserByLoginId,
  deleteGuestUser,
  guestLogin,
  updateGuestUser
} from "../controllers/guestUserController.js";

const router = express.Router();

// Guest login (POST with body)
router.post("/login", guestLogin);

// Create guest
router.post("/", createGuestUser);

// Get all guests
router.get("/", getGuestUsers);

// Find guest by login ID
router.get("/login/:guestloginid", getGuestUserByLoginId);

// Delete guest
router.delete("/:id", deleteGuestUser);



router.put("/:id", updateGuestUser);

export default router;
