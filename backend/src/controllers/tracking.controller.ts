import type { RequestHandler } from "express";
import { currentUser } from "../middleware/auth.js";
import * as goals from "../services/goal.service.js";
import * as nutrition from "../services/nutrition.service.js";
import * as weights from "../services/weight.service.js";
import { dateRange, idParams } from "../validators/common.js";
import { dateQuery, goalBody, monthQuery, weightBody } from "../validators/tracking.js";

export const daily: RequestHandler = async (req, res) => {
  res.json(await nutrition.dailySummary(currentUser(req).id, dateQuery.parse(req.query).date));
};
export const weekly: RequestHandler = async (req, res) => {
  res.json(await nutrition.weeklySummary(currentUser(req).id, dateQuery.parse(req.query).date));
};
export const monthly: RequestHandler = async (req, res) => {
  res.json(await nutrition.monthlySummary(currentUser(req).id, monthQuery.parse(req.query).month));
};
export const analytics: RequestHandler = async (req, res) => {
  const { from, to } = dateRange.parse(req.query);
  res.json(await nutrition.analytics(currentUser(req).id, from, to));
};

export const getGoal: RequestHandler = async (req, res) => {
  res.json(await goals.getGoal(currentUser(req).id));
};
export const createGoal: RequestHandler = async (req, res) => {
  res.status(201).json(await goals.createGoal(currentUser(req).id, goalBody.parse(req.body)));
};
export const saveGoal: RequestHandler = async (req, res) => {
  res.json(await goals.saveGoal(currentUser(req).id, goalBody.parse(req.body)));
};

export const listWeights: RequestHandler = async (req, res) => {
  res.json(await weights.getWeights(currentUser(req).id));
};
export const createWeight: RequestHandler = async (req, res) => {
  res.status(201).json(await weights.createWeight(currentUser(req).id, weightBody.parse(req.body)));
};
export const updateWeight: RequestHandler = async (req, res) => {
  res.json(await weights.updateWeight(currentUser(req).id, idParams.parse(req.params).id, weightBody.parse(req.body)));
};
export const removeWeight: RequestHandler = async (req, res) => {
  await weights.deleteWeight(currentUser(req).id, idParams.parse(req.params).id);
  res.status(204).end();
};
