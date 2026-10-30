const express = require("express");
const morgan = require("morgan");

const usersRoutes = require("./routes/usersRoutes");
const taskRoutes = require("./routes/taskRoutes");
const authRoutes = require("./routes/authRoutes");



const app = express();

// app.use(morgan("dev"));
if (process.env.NODE_ENV === "development") {
  app.use(morgan("dev"));
}

app.use(express.json()); // Middleware to parse JSON request bodies
app.use(express.static(`${__dirname}/../public`));
app.use("/api/v1/users", usersRoutes); // Use the usersRoutes for /api/v1/users)
app.use("/api/v1/tasks", taskRoutes);
app.use("/api/v1/auth", authRoutes);
// app.use("/api/v1/auth/signup", authRoutes);
app.use("/api/v1/auth", authRoutes);

app.get("/health", (req, res) => {
  res.status(200).json({
    status: "success",
    message: "server is in good condition",
  });
});

module.exports = app;
