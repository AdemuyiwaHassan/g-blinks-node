const express = require("express");
const {
  logIn,
//   logOut,
//   signOut,
  signUp,
} = require("../controller/authController");

const router = express.Router();

router.route("/login").post(logIn);
router.route("/signup").post(signUp)

module.exports = router;
