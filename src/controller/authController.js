const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const crypto = require("crypto");

const User = require("../model/userModel");

const GOOGLE_AUTH_URL = "https://accounts.google.com/o/oauth2/v2/auth";
const GOOGLE_TOKEN_URL = "https://oauth2.googleapis.com/token";
const GOOGLE_USERINFO_URL = "https://openidconnect.googleapis.com/v1/userinfo";
const GOOGLE_STATE_COOKIE = "google_oauth_state";
const GOOGLE_CALLBACK_PATH = "/api/v1/auth/google/callback";

const getGoogleCallbackUrl = (req) => {
  if (process.env.GOOGLE_CALLBACK_URL) {
    return process.env.GOOGLE_CALLBACK_URL;
  }

  return `${req.protocol}://${req.get("host")}${GOOGLE_CALLBACK_PATH}`;
};

const getCookie = (req, name) => {
  const cookieHeader = req.headers.cookie;
  if (!cookieHeader) {
    return undefined;
  }

  const cookie = cookieHeader
    .split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${name}=`));

  return cookie ? cookie.slice(name.length + 1) : undefined;
};

const getGoogleStateCookieOptions = () => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax",
  maxAge: 10 * 60 * 1000,
  path: GOOGLE_CALLBACK_PATH,
});

const createAuthToken = (user) => {
  if (!process.env.JWT_SECRET) {
    throw new Error("JWT_SECRET is not configured");
  }

  return jwt.sign(
    { id: user._id, email: user.email, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: "1h" },
  );
};

const setAuthCookie = (res, token) => {
  res.cookie("token", token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: "/",
  });
};

const isValidGoogleConfig = () =>
  Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);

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
    const normalizedEmail = email.trim().toLowerCase();
    const userExists = await User.findOne({ email: normalizedEmail });
    if (userExists) {
      return res.status(409).json({ message: "User already exists." });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const newUser = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password: hashedPassword,
    });

    return res.status(201).json({
      message: "User registered successfully!",
      userId: newUser._id,
    });
  } catch (error) {
    if (error.name === "ValidationError" || error.name === "CastError") {
      return res.status(400).json({ message: error.message });
    }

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
    if (!user || !user.password) {
      return res.status(400).json({ message: "Invalid email or password" });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(400).json({ message: "Invalid email or password" });
    }

    const token = createAuthToken(user);
    setAuthCookie(res, token);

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

const googleSignIn = (req, res) => {
  if (!isValidGoogleConfig()) {
    return res.status(500).json({ message: "Google OAuth is not configured" });
  }

  const state = crypto.randomBytes(32).toString("hex");
  const authorizationUrl = new URL(GOOGLE_AUTH_URL);
  authorizationUrl.search = new URLSearchParams({
    client_id: process.env.GOOGLE_CLIENT_ID,
    redirect_uri: getGoogleCallbackUrl(req),
    response_type: "code",
    scope: "openid email profile",
    state,
  }).toString();

  res.cookie(GOOGLE_STATE_COOKIE, state, getGoogleStateCookieOptions());
  return res.redirect(authorizationUrl.toString());
};

const googleCallback = async (req, res) => {
  const stateCookie = getCookie(req, GOOGLE_STATE_COOKIE);
  res.clearCookie(GOOGLE_STATE_COOKIE, getGoogleStateCookieOptions());

  if (req.query.error) {
    return res.status(401).json({ message: "Google sign-in was not completed" });
  }

  const state = req.query.state;
  const stateBytes = typeof state === "string" ? Buffer.from(state) : null;
  const stateCookieBytes =
    typeof stateCookie === "string" ? Buffer.from(stateCookie) : null;
  if (
    !stateBytes ||
    !stateCookieBytes ||
    !/^[a-f0-9]{64}$/.test(state) ||
    stateBytes.length !== stateCookieBytes.length ||
    !crypto.timingSafeEqual(stateBytes, stateCookieBytes)
  ) {
    return res.status(400).json({ message: "Invalid Google OAuth state" });
  }

  if (!isValidGoogleConfig()) {
    return res.status(500).json({ message: "Google OAuth is not configured" });
  }

  if (typeof req.query.code !== "string" || !req.query.code) {
    return res.status(400).json({ message: "Google authorization code is missing" });
  }

  try {
    const tokenResponse = await fetch(GOOGLE_TOKEN_URL, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        client_id: process.env.GOOGLE_CLIENT_ID,
        client_secret: process.env.GOOGLE_CLIENT_SECRET,
        code: req.query.code,
        grant_type: "authorization_code",
        redirect_uri: getGoogleCallbackUrl(req),
      }),
    });
    if (!tokenResponse.ok) {
      console.error("Google OAuth token exchange failed:", tokenResponse.status);
      return res.status(401).json({ message: "Google sign-in could not be verified" });
    }

    const tokenData = await tokenResponse.json();
    if (typeof tokenData.access_token !== "string") {
      console.error("Google OAuth token response did not contain an access token");
      return res.status(401).json({ message: "Google sign-in could not be verified" });
    }

    const profileResponse = await fetch(GOOGLE_USERINFO_URL, {
      headers: { Authorization: `Bearer ${tokenData.access_token}` },
    });
    if (!profileResponse.ok) {
      console.error("Google OAuth profile request failed:", profileResponse.status);
      return res.status(401).json({ message: "Google sign-in could not be verified" });
    }

    const profile = await profileResponse.json();
    if (
      typeof profile.sub !== "string" ||
      !profile.sub.trim() ||
      typeof profile.email !== "string" ||
      !profile.email.trim() ||
      profile.email_verified !== true ||
      typeof profile.name !== "string" ||
      !profile.name.trim()
    ) {
      return res.status(401).json({ message: "Google account has no verified email" });
    }

    const email = profile.email.trim().toLowerCase();
    let user = await User.findOne({ googleId: profile.sub }).select("+googleId");
    if (!user) {
      user = await User.findOne({ email }).select("+googleId");
      if (user) {
        if (user.googleId && user.googleId !== profile.sub) {
          return res.status(409).json({
            message: "This email is already linked to another Google account",
          });
        }

        user.googleId = profile.sub;
        await user.save();
      } else {
        user = await User.create({
          name: profile.name.trim(),
          email,
          googleId: profile.sub,
        });
      }
    }

    const token = createAuthToken(user);
    setAuthCookie(res, token);
    return res.status(200).json({
      message: "Google sign-in successful",
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ message: "This Google account is already linked" });
    }

    console.error("Google sign-in failed:", error);
    return res.status(500).json({ message: "Google sign-in failed" });
  }
};

module.exports = { logIn, signUp, googleSignIn, googleCallback };
