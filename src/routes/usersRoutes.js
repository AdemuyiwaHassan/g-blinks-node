const express = require("express");
const {
  authenticateToken,
  authorizeRoles,
} = require("../middleware/authMiddleware");
const {
  getAllUsers,
  getUserById,
  createUser,
  updateUser,
  deleteUser,
} = require("./../controller/usersController");

const router = express.Router();

/**
 * User route /api/v1/users
 */

router
  .route("/")
  .get(authenticateToken, authorizeRoles("admin"), getAllUsers)
  .post(createUser);

router.route("/:id").get(getUserById).patch(updateUser).delete(deleteUser);

module.exports = router;
