const express = require("express");
const morgan = require("morgan");

const usersRoutes = require("./routes/usersRoutes");
const taskRoutes = require("./routes/taskRoutes");
const authRoutes = require("./routes/authRoutes");
const User = require("./model/userModel");
const Task = require("./model/taskModel");

const app = express();

app.set("view engine", "ejs");
app.set("views", `${__dirname}/../public`);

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

app.get("/", async (req, res) => {
  try {
    const users = await User.find().select("name");
    return res.render("index", { users });
  } catch (error) {
    console.error("Failed to load users for the home page:", error);
    return res.status(500).send("Unable to load users.");
  }
});

app.get("/task", async (req, res) => {
  try {
    const tasks = await Task.find().select("name");
    return res.render("task", { tasks });
  } catch (error) {
    console.error("Failed to load tasks for the task page:", error);
    return res.status(500).send("Unable to load tasks.");
  }
});

app.get("/health", (req, res) => {
  res.status(200).json({
    status: "success",
    message: "server is in good condition",
  });
});

module.exports = app;
