jest.mock("../src/model/userModel", () => ({
  find: jest.fn(),
  create: jest.fn(),
}));

jest.mock("../src/model/taskModel", () => ({
  find: jest.fn(),
}));

const request = require("supertest");
const app = require("../src/app");
const User = require("../src/model/userModel");
const Task = require("../src/model/taskModel");

describe("app", () => {
  afterEach(() => {
    jest.restoreAllMocks();
    jest.clearAllMocks();
  });

  it("returns the health status", async () => {
    const response = await request(app).get("/health");

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      status: "success",
      message: "server is in good condition",
    });
  });

  it("renders users on the home page", async () => {
    const users = [{ name: "Ada Lovelace" }];
    const select = jest.fn().mockResolvedValue(users);
    User.find.mockReturnValue({ select });

    const response = await request(app).get("/");

    expect(response.status).toBe(200);
    expect(response.text).toContain("Ada Lovelace");
    expect(User.find).toHaveBeenCalledTimes(1);
    expect(select).toHaveBeenCalledWith("name");
  });
  
  

  it("shows an empty state when there are no users", async () => {
    User.find.mockReturnValue({ select: jest.fn().mockResolvedValue([]) });

    const response = await request(app).get("/");

    expect(response.status).toBe(200);
    expect(response.text).toContain("No users found.");
  });

  it("returns an error when loading users fails", async () => {
    const error = new Error("database unavailable");
    const select = jest.fn().mockRejectedValue(error);
    User.find.mockReturnValue({ select });
    const consoleError = jest
      .spyOn(console, "error")
      .mockImplementation(() => {});

    const response = await request(app).get("/");

    expect(response.status).toBe(500);
    expect(response.text).toBe("Unable to load users.");
    expect(consoleError).toHaveBeenCalledWith(
      "Failed to load users for the home page:",
      error,
    );
  });

  it("renders tasks using their name", async () => {
    const tasks = [{ name: "Write tests" }];
    const select = jest.fn().mockResolvedValue(tasks);
    Task.find.mockReturnValue({ select });

    const response = await request(app).get("/task");

    expect(response.status).toBe(200);
    expect(response.text).toContain("Write tests");
    expect(Task.find).toHaveBeenCalledTimes(1);
    expect(select).toHaveBeenCalledWith("name");
  });

  it("returns an error when loading tasks fails", async () => {
    const error = new Error("database unavailable");
    const select = jest.fn().mockRejectedValue(error);
    Task.find.mockReturnValue({ select });
    const consoleError = jest
      .spyOn(console, "error")
      .mockImplementation(() => {});

    const response = await request(app).get("/task");

    expect(response.status).toBe(500);
    expect(response.text).toBe("Unable to load tasks.");
    expect(consoleError).toHaveBeenCalledWith(
      "Failed to load tasks for the task page:",
      error,
    );
  });

  it("parses JSON before forwarding requests to API routes", async () => {
    const user = { id: "user-1", name: "Ada" };
    User.create.mockResolvedValue(user);

    const response = await request(app)
      .post("/api/v1/users")
      .send({ name: "Ada", email: "ada@example.com" });

    expect(response.status).toBe(201);
    expect(response.body).toEqual({ status: "success", data: user });
    expect(User.create).toHaveBeenCalledWith({
      name: "Ada",
      email: "ada@example.com",
    });
  });
});
