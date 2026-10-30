const jwt = require("jsonwebtoken");

function authenticateToken(req, res, next) {
  const authHeader = req.headers.authorization;
  const [scheme, token] = authHeader ? authHeader.split(" ") : [];

  if (!token || scheme !== "Bearer") {
    return res.status(401).json({
      message: token
        ? "Authorization header must use Bearer token."
        : "Access denied. Token missing.",
    });
  }

  if (!process.env.JWT_SECRET) {
    console.error("Authentication failed: JWT_SECRET is not configured");
    return res
      .status(500)
      .json({ message: "Authentication is not configured." });
  }

  jwt.verify(token, process.env.JWT_SECRET, (err, decodedUser) => {
    if (err) {
      return res.status(403).json({ message: "Invalid or expired token." });
    }

    req.user = decodedUser;
    next();
  });
}

function authorizeRoles(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ message: "Authentication required." });
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res
        .status(403)
        .json({ message: "Forbidden: You do not have permission." });
    }

    next();
  };
}

module.exports = { authenticateToken, authorizeRoles };
