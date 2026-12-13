import GuestUser from "../models/guest.model.js";
import User from "../models/user.model.js";
import ApiResponse from "../utils/apiResponse.js";
import ApiError from "../utils/apiError.js";
import Role from "../models/role.model.js";
import { signToken } from "../middlewares/auth.middleware.js";

// shared helpers (mirrors auth.controller.js)
async function permissionsFor(roleId) {
  const role = await Role.findOne({ roleId })
    .populate("permissions")
    .select("permissions");
  if (!role) throw new ApiError(500, "User role configuration not found");
  return role.permissions.filter((p) => p.is_active).map((p) => p.permissionId);
}

async function loginResponse(res, user) {
  if (user.is_active === false)
    throw new ApiError(403, "Your account is inactive");
  const permissions = await permissionsFor(user.role);
  return res.status(200).json(
    new ApiResponse(
      200,
      {
        token: signToken(user.id),
        user: { ...user.toObject(), permissions, requiresProfileSetup: false },
      },
      "Login successful",
    ),
  );
}

// ==========================================
// CREATE GUEST USER
// POST /api/v1/guest-users
// ==========================================

export const createGuestUser = async (req, res) => {
  try {
    // Find the latest guest user
    const lastGuest = await GuestUser.findOne({}).sort({ createdAt: -1 });
    console.log("request body:", req.body);

    let nextNumber = 1;

    if (lastGuest?.guestloginid) {
      const match = lastGuest.guestloginid.match(/GUEST(\d+)/);

      if (match) {
        nextNumber = Number(match[1]) + 1;
      }
    }

    const guestloginid = `${req.body.name}${String(nextNumber).padStart(3, "0")}`;

    const guestUser = await GuestUser.create({
      guestloginid,
    });

    return res.status(201).json({
      success: true,
      message: "Guest user created successfully",
      data: guestUser,
    });
  } catch (error) {
    console.error("Create guest user error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to create guest user",
      error: error.message,
    });
  }
};

// ==========================================
// GET GUEST USERS
// GET /api/v1/guest-users
// ==========================================

export const getGuestUsers = async (req, res) => {
  try {
    const users = await GuestUser.find({}).sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: users.length,
      data: users,
    });
  } catch (error) {
    console.error("Get guest users error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch guest users",
      error: error.message,
    });
  }
};

// ==========================================
// GET GUEST USER BY LOGIN ID
// GET /api/v1/guest-users/login/:guestloginid
// ==========================================

export const getGuestUserByLoginId = async (req, res) => {
  try {
    const { guestloginid } = req.params;

    console.log("Fetching guest user with login ID:", guestloginid);

    const guestUser = await GuestUser.findOne({
      guestloginid: guestloginid.toUpperCase(),
    });

    console.log("guest user data:", guestUser);

    if (!guestUser) {
      return res.status(404).json({
        success: false,
        message:
          "Guest user not found,please check the user ID and try again or please contact Administrator",
      });
    }

    if (guestUser.status === "inactive") {
      return res.status(404).json({
        success: false,
        message: "Guest user not Active,please contact Administrator",
      });
    }

    return res.status(200).json({
      success: true,
      data: guestUser,
    });
  } catch (error) {
    console.error("Get guest user error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch guest user",
      error: error.message,
    });
  }
};

// ==========================================
// DELETE GUEST USER
// DELETE /api/v1/guest-users/:id
// ==========================================

export const deleteGuestUser = async (req, res) => {
  try {
    const { id } = req.params;

    const guestUser = await GuestUser.findByIdAndDelete(id);
    const user = await User.findOneAndDelete({ userId: guestUser?.guestloginid });

    if (!guestUser) {
      return res.status(404).json({
        success: false,
        message: "Guest user not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Guest user deleted successfully",
      data: guestUser,
    });
  } catch (error) {
    console.error("Delete guest user error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to delete guest user",
      error: error.message,
    });
  }
};

export const updateGuestUser = async (req, res) => {
  try {
    const { id } = req.params;
    const { status, name } = req.body;
    const guestUser = await GuestUser.findByIdAndUpdate(
      id,
      { status, name },
      { new: true },
    );

    if (!guestUser) {
      return res.status(404).json({
        success: false,
        message: "Guest user not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Guest user updated successfully",
      data: guestUser,
    });
  } catch (error) {
    console.error("Update guest user error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to update guest user",
      error: error.message,
    });
  }
};

// ==========================================
// GUEST LOGIN
// POST /api/v1/guest-users/login
// ==========================================

export const guestLogin = async (req, res, next) => {
  try {
    const { guestLoginId } = req.body;

    if (!guestLoginId) {
      return res
        .status(400)
        .json({
          success: false,
          message:
            "Guest user not found,please check the user ID and try again or please contact Administrator",
        });
    }

    const guestUser = await GuestUser.findOne({
      guestloginid: guestLoginId.trim().toUpperCase(),
    });


    console.log("guest user data:", guestUser);

    if (guestUser?.status === "Inactive") {
      return res
        .status(404)
        .json({
          success: false,
          message: "Guest user not Active,please contact Administrator",
        });
    }

    if (!guestUser) {
      return res
        .status(404)
        .json({ success: false, message: "Invalid Guest Login ID" });
    }

    // Upsert a User record for this guest so loginResponse works correctly
    const user = await User.findOneAndUpdate(
      { userId: guestUser.guestloginid },
      {
        $setOnInsert: {
          name: `Guest (${guestUser.guestloginid})`,
          phonenumber: guestUser.guestloginid,
          role: "ROL_7",
          userId: guestUser.guestloginid,
          is_active: true,
          profileCompleted: true,
        },
      },
      { upsert: true, new: true, setDefaultsOnInsert: true },
    );

    return loginResponse(res, user);
  } catch (error) {
    next(error);
  }
};
