const express = require("express");
const {
  logIn,
  signUp,
  googleSignIn,
  googleCallback,
} = require("../controller/authController");

const router = express.Router();

router.route("/login").post(logIn);
router.route("/signup").post(signUp);
router.route("/google").get(googleSignIn);
router.route("/google/callback").get(googleCallback);

module.exports = router;
