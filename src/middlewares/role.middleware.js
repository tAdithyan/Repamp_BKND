// file: src/middlewares/role.middleware.js
import ApiError from '../utils/apiError.js';
import Role from '../models/role.model.js';
import { performance } from 'node:perf_hooks';

/**
 * Returns middleware that ensures the authenticated user has at least one of the required permissions.
 * requiredPermissions – array of permissionId strings (e.g., ['PERM_USER_READ']).
 */
export const authorize = (requiredPermissions = []) => {
  return async (req, res, next) => {
    // ==========================================
    // USER AUTHENTICATION
    // ==========================================

    if (!req.user) {
      return next(new ApiError(401, "User not authenticated"));
    }

    try {
      const startedAt = req.pickupDetailsDiagnostics
        ? performance.now()
        : null;

      // ==========================================
      // SUPERADMIN BYPASS
      // ROL_1 has full access
      // ==========================================

      if (req.user.role === "ROL_1") {
        console.log(
          `Superadmin access granted for user: ${req.user.userId || req.user._id}`
        );

        if (startedAt !== null) {
          console.info(
            JSON.stringify({
              event: "pickup_details_authorization",
              role: req.user.role,
              bypass: "superadmin",
              roleAndPermissionsMs: Number(
                (performance.now() - startedAt).toFixed(1)
              ),
            })
          );
        }

        return next();
      }

      // ==========================================
      // FIND ROLE + PERMISSIONS
      // ==========================================

      const roleDoc = await Role.findOne({
        $or: [
          { name: req.user.role },
          { roleId: req.user.role },
        ],
      })
        .select("permissions")
        .populate({
          path: "permissions",
          select: "permissionId",
        })
        .lean();

      console.log("Role document:", roleDoc);

      if (startedAt !== null) {
        console.info(
          JSON.stringify({
            event: "pickup_details_authorization",
            role: req.user.role,
            roleAndPermissionsMs: Number(
              (performance.now() - startedAt).toFixed(1)
            ),
          })
        );
      }

      // ==========================================
      // ROLE NOT FOUND
      // ==========================================

      if (!roleDoc) {
        return next(
          new ApiError(
            403,
            `Role '${req.user.role}' not found`
          )
        );
      }

      // ==========================================
      // GET USER PERMISSION IDS
      // ==========================================

      const userPermIds = roleDoc.permissions.map(
        (p) => p.permissionId || p._id?.toString()
      );

      console.log("User permissions:", userPermIds);

      // ==========================================
      // CHECK REQUIRED PERMISSION
      // ==========================================

      const hasPermission = requiredPermissions.some(
        (perm) => userPermIds.includes(perm)
      );

      if (!hasPermission) {
        return next(
          new ApiError(
            403,
            `Insufficient permissions – required: ${requiredPermissions.join(
              ", "
            )}`
          )
        );
      }

      // ==========================================
      // AUTHORIZED
      // ==========================================

      next();
    } catch (err) {
      console.error("Authorization error:", err);

      next(new ApiError(500, err.message));
    }
  };
};
