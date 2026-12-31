import type { RequestHandler } from "express";
import { currentUser } from "../middleware/auth.js";
import * as meals from "../services/meal.service.js";
import { idParams } from "../validators/common.js";
import { duplicateBody, foodItemBody, historyQuery, mealBody, mealsQuery } from "../validators/meals.js";

export const list: RequestHandler = async (req, res) => {
  res.json(await meals.listMeals(currentUser(req).id, mealsQuery.parse(req.query)));
};
export const history: RequestHandler = async (req, res) => {
  res.json(await meals.getHistory(currentUser(req).id, historyQuery.parse(req.query)));
};
export const get: RequestHandler = async (req, res) => {
  res.json(await meals.getMeal(currentUser(req).id, idParams.parse(req.params).id));
};
export const create: RequestHandler = async (req, res) => {
  res.status(201).json(await meals.createMeal(currentUser(req).id, mealBody.parse(req.body)));
};
export const update: RequestHandler = async (req, res) => {
  res.json(await meals.updateMeal(currentUser(req).id, idParams.parse(req.params).id, mealBody.parse(req.body)));
};
export const remove: RequestHandler = async (req, res) => {
  await meals.deleteMeal(currentUser(req).id, idParams.parse(req.params).id);
  res.status(204).end();
};
export const duplicate: RequestHandler = async (req, res) => {
  res.status(201).json(await meals.duplicateMeal(currentUser(req).id, idParams.parse(req.params).id, duplicateBody.parse(req.body)));
};
export const addItem: RequestHandler = async (req, res) => {
  res.status(201).json(await meals.addFoodItem(currentUser(req).id, idParams.parse(req.params).id, foodItemBody.parse(req.body)));
};
export const updateItem: RequestHandler = async (req, res) => {
  res.json(await meals.updateFoodItem(currentUser(req).id, idParams.parse(req.params).id, foodItemBody.parse(req.body)));
};
export const removeItem: RequestHandler = async (req, res) => {
  res.json(await meals.deleteFoodItem(currentUser(req).id, idParams.parse(req.params).id));
};
