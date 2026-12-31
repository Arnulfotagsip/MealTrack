import { Router } from "express";
import * as library from "../controllers/library.controller.js";
import * as meals from "../controllers/meal.controller.js";
import * as tracking from "../controllers/tracking.controller.js";
import { requireAuth } from "../middleware/auth.js";
import { authRoutes } from "./auth.routes.js";

const mealRoutes = Router()
  .get("/", meals.list)
  .post("/", meals.create)
  .get("/history", meals.history)
  .get("/:id", meals.get)
  .put("/:id", meals.update)
  .delete("/:id", meals.remove)
  .post("/:id/duplicate", meals.duplicate)
  .post("/:id/items", meals.addItem);

const foodItemRoutes = Router().put("/:id", meals.updateItem).delete("/:id", meals.removeItem);

const foodRoutes = Router()
  .get("/", library.listFoods)
  .post("/", library.createFood)
  .put("/:id", library.updateFood)
  .delete("/:id", library.removeFood);

const categoryRoutes = Router()
  .get("/", library.listCategories)
  .post("/", library.createCategory)
  .put("/:id", library.updateCategory)
  .delete("/:id", library.removeCategory);

const nutritionRoutes = Router()
  .get("/daily", tracking.daily)
  .get("/weekly", tracking.weekly)
  .get("/monthly", tracking.monthly)
  .get("/analytics", tracking.analytics);

const goalRoutes = Router().get("/", tracking.getGoal).post("/", tracking.createGoal).put("/", tracking.saveGoal);

const weightRoutes = Router()
  .get("/", tracking.listWeights)
  .post("/", tracking.createWeight)
  .put("/:id", tracking.updateWeight)
  .delete("/:id", tracking.removeWeight);

export const apiRoutes = Router()
  .use("/auth", authRoutes)
  .use("/meals", requireAuth, mealRoutes)
  .use("/food-items", requireAuth, foodItemRoutes)
  .use("/foods", requireAuth, foodRoutes)
  .use("/categories", requireAuth, categoryRoutes)
  .use("/nutrition", requireAuth, nutritionRoutes)
  .use("/goals", requireAuth, goalRoutes)
  .use("/weights", requireAuth, weightRoutes);
