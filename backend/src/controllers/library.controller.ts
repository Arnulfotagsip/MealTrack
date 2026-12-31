import type { RequestHandler } from "express";
import { currentUser } from "../middleware/auth.js";
import * as categories from "../services/category.service.js";
import * as foods from "../services/food.service.js";
import { idParams } from "../validators/common.js";
import { categoryBody, foodBody, foodQuery } from "../validators/meals.js";

export const listFoods: RequestHandler = async (req, res) => {
  res.json(await foods.listFoods(currentUser(req).id, foodQuery.parse(req.query).search));
};
export const createFood: RequestHandler = async (req, res) => {
  res.status(201).json(await foods.createFood(currentUser(req).id, foodBody.parse(req.body)));
};
export const updateFood: RequestHandler = async (req, res) => {
  res.json(await foods.updateFood(currentUser(req).id, idParams.parse(req.params).id, foodBody.parse(req.body)));
};
export const removeFood: RequestHandler = async (req, res) => {
  await foods.deleteFood(currentUser(req).id, idParams.parse(req.params).id);
  res.status(204).end();
};

export const listCategories: RequestHandler = async (req, res) => {
  res.json(await categories.listCategories(currentUser(req).id));
};
export const createCategory: RequestHandler = async (req, res) => {
  res.status(201).json(await categories.createCategory(currentUser(req).id, categoryBody.parse(req.body).name));
};
export const updateCategory: RequestHandler = async (req, res) => {
  res.json(await categories.updateCategory(currentUser(req).id, idParams.parse(req.params).id, categoryBody.parse(req.body).name));
};
export const removeCategory: RequestHandler = async (req, res) => {
  await categories.deleteCategory(currentUser(req).id, idParams.parse(req.params).id);
  res.status(204).end();
};
