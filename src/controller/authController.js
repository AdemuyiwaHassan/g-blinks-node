const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

// Assuming you have a User model connected to your database
const User = require("../model/userModel");

// @route   POST /api/auth/signup
// @desc    Authenticate user & get token
const signUp = async (req, res) => {
  const { name, email, password } = req.body || {};

  if (
    typeof name !== "string" ||
    typeof email !== "string" ||
    typeof password !== "string" ||
    !name.trim() ||
    !email.trim() ||
    !password
  ) {
    return res.status(400).json({ message: "All fields are required." });
  }

  try {
    const userExists = await User.findOne({ email });
    if (userExists) {
      return res.status(409).json({ message: "User already exists." });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const newUser = await User.create({
      name: name.trim(),
      email: email.trim(),
      password: hashedPassword,
    });

    return res.status(201).json({
      message: "User registered successfully!",
      userId: newUser._id,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ message: "User already exists." });
    }

    console.error("User registration failed:", error);
    return res.status(500).json({ message: "Internal server error." });
  }
};

// @route   POST /api/auth/login
// @desc    Authenticate user & get token
const logIn = async (req, res) => {
  const { email, password } = req.body || {};

  if (
    typeof email !== "string" ||
    typeof password !== "string" ||
    !email.trim() ||
    !password
  ) {
    return res.status(400).json({ message: "Please enter all fields" });
  }

  try {
    const user = await User.findOne({ email: email.trim() });
    if (!user) {
      return res.status(400).json({ message: "Invalid email or password" });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(400).json({ message: "Invalid email or password" });
    }

    if (!process.env.JWT_SECRET) {
      throw new Error("JWT_SECRET is not configured");
    }

    const token = jwt.sign(
      { id: user._id, email: user.email, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: "1h" },
    );

    res.cookie("token", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production", // Use secure cookies in production
      sameSite: "strict", // Prevent CSRF
      maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
      path: "/", // Cookie is valid for the entire site
    });

    return res.status(200).json({
      message: "Login successful",
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (error) {
    console.error("User login failed:", error);
    return res.status(500).json({ message: "Server error" });
  }
};

module.exports = { logIn, signUp };
