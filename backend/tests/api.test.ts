import { randomUUID } from "node:crypto";
import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { app } from "../src/app.js";
import { prisma } from "../src/config/prisma.js";
import { continueWithGoogle } from "../src/services/auth.service.js";
import { readIdToken } from "../src/services/google.service.js";

const emails: string[] = [];
const newEmail = () => {
  const email = `api-test-${randomUUID()}@example.test`;
  emails.push(email);
  return email;
};
const password = "correct horse battery";

async function signUp() {
  const agent = request.agent(app);
  const email = newEmail();
  const { body } = await agent.post("/api/auth/register").send({ name: "Test", email, password }).expect(201);
  const { body: categories } = await agent.get("/api/categories").expect(200);
  const category = (name: string): string => categories.find((c: { name: string }) => c.name === name).id;
  return { agent, email, id: body.id as string, category };
}
type Account = Awaited<ReturnType<typeof signUp>>;

const egg = { foodName: "Boiled egg", servingSize: "1 piece", quantity: 2, calories: 78, protein: 6, carbohydrates: 0.6, fat: 5 };
const rice = { foodName: "Rice", servingSize: "1 cup", quantity: 1.5, calories: 200, protein: 4, carbohydrates: 45, fat: 0.4 };
const meal = (account: Account, mealDate: string, name = "Breakfast", foodItems: object[] = [egg, rice]) => ({
  title: "Test meal", mealCategoryId: account.category(name), mealDate, notes: "", foodItems,
});

let alice: Account;
let bob: Account;
beforeAll(async () => {
  [alice, bob] = await Promise.all([signUp(), signUp()]);
});
afterAll(async () => {
  await prisma.user.deleteMany({ where: { email: { in: emails } } });
  await prisma.$disconnect();
});

describe("authentication", () => {
  it("rejects requests without a session", async () => {
    for (const path of ["/auth/me", "/meals?date=2026-01-01", "/meals/history", "/foods", "/categories", "/goals", "/weights", "/nutrition/daily?date=2026-01-01"]) {
      await request(app).get(`/api${path}`).expect(401);
    }
  });

  it("sets an httpOnly cookie, never returns or stores the password", async () => {
    const res = await request(app).post("/api/auth/login").send({ email: alice.email.toUpperCase(), password }).expect(200);
    expect(res.headers["set-cookie"]![0]).toMatch(/HttpOnly; SameSite=Lax/);
    expect(JSON.stringify(res.body)).not.toMatch(/hash|correct horse/i);
    expect((await prisma.user.findUniqueOrThrow({ where: { id: alice.id } })).passwordHash).toMatch(/^\$argon2id\$/);
  });

  it("gives the same answer for a wrong password and an unknown email", async () => {
    const wrong = await request(app).post("/api/auth/login").send({ email: alice.email, password: "nope" }).expect(401);
    const unknown = await request(app).post("/api/auth/login").send({ email: "nobody@example.test", password: "nope" }).expect(401);
    expect(wrong.body).toEqual(unknown.body);
  });

  it("rejects duplicate emails and weak passwords", async () => {
    await request(app).post("/api/auth/register").send({ name: "X", email: alice.email, password }).expect(409);
    const weak = await request(app).post("/api/auth/register").send({ name: "X", email: newEmail(), password: "short" }).expect(400);
    expect(weak.body.error.fields.password).toBeTruthy();
  });

  it("ends the session on logout but keeps the data", async () => {
    const { agent, email, category } = await signUp();
    await agent.post("/api/meals").send({ mealCategoryId: category("Lunch"), mealDate: "2026-01-01", foodItems: [egg] }).expect(201);
    await agent.post("/api/auth/logout").expect(204);
    await agent.get("/api/auth/me").expect(401);
    await agent.post("/api/auth/login").send({ email, password }).expect(200);
    expect((await agent.get("/api/meals?date=2026-01-01").expect(200)).body).toHaveLength(1);
  });

  it("changes the password and signs out other devices", async () => {
    const { agent, email } = await signUp();
    const other = request.agent(app);
    await other.post("/api/auth/login").send({ email, password }).expect(200);
    await agent.put("/api/auth/password").send({ currentPassword: "wrong", newPassword: "another password" }).expect(400);
    await agent.put("/api/auth/password").send({ currentPassword: password, newPassword: "another password" }).expect(204);
    await agent.get("/api/auth/me").expect(200);
    await other.get("/api/auth/me").expect(401);
  });

  it("locks only the account whose password is being guessed", async () => {
    const guess = (email: string) => request(app).post("/api/auth/login").send({ email, password: "wrong" });
    const target = newEmail();
    for (let i = 0; i < 3; i++) await Promise.all(Array.from({ length: 5 }, () => guess(target).expect(401)));
    await guess(target.toUpperCase()).expect(429);
    await request(app).post("/api/auth/login").send({ email: bob.email, password }).expect(200);
  });

  it("blocks changes sent from another website", async () => {
    await alice.agent.post("/api/categories").set("Origin", "https://evil.example").send({ name: "Evil" }).expect(403);
  });
});

describe("Google sign-in", () => {
  const token = (claims: object) => `x.${Buffer.from(JSON.stringify(claims)).toString("base64url")}.x`;
  const claims = { iss: "https://accounts.google.com", aud: "client", sub: "1", exp: Date.now() / 1000 + 60, nonce: "n", email: "A@Example.test", email_verified: true, name: "A" };

  it("accepts only tokens meant for this sign-in", () => {
    expect(readIdToken(token(claims), "client", "n")).toEqual({ googleId: "1", email: "a@example.test", name: "A" });
    for (const bad of [{ aud: "other" }, { nonce: "other" }, { exp: 1 }, { iss: "https://evil.example" }, { email_verified: false }]) {
      expect(() => readIdToken(token({ ...claims, ...bad }), "client", "n")).toThrow();
    }
  });

  it("creates an account once, and never takes over a password account", async () => {
    const profile = { googleId: randomUUID(), email: newEmail(), name: "G" };
    const first = await continueWithGoogle(profile);
    expect(await continueWithGoogle(profile)).toEqual(first);
    expect(await prisma.mealCategory.count({ where: { userId: (first as { userId: string }).userId } })).toBe(4);
    expect(await continueWithGoogle({ googleId: randomUUID(), email: bob.email, name: "B" })).toEqual({ problem: "google_email_exists" });
    expect(await continueWithGoogle(profile, bob.id)).toEqual({ problem: "google_in_use" });
    const linked = { ...profile, googleId: randomUUID() };
    expect(await continueWithGoogle(linked, bob.id)).toEqual({ userId: bob.id });
    expect(await continueWithGoogle(linked)).toEqual({ userId: bob.id });
  });

  it("rejects a callback this browser did not start", async () => {
    const res = await request(app).get("/api/auth/google/callback?code=x&state=y").expect(302);
    expect(res.headers.location).toMatch(/\/login\?error=google_failed$/);
  });
});

describe("meals", () => {
  it("calculates totals from quantity and keeps the exact date", async () => {
    const { body } = await alice.agent.post("/api/meals").send(meal(alice, "2025-12-31")).expect(201);
    expect(body.totals).toEqual({ calories: 456, protein: 18, carbohydrates: 68.7, fat: 10.6 });
    expect(body.mealDate).toBe("2025-12-31");
    expect((await alice.agent.get("/api/meals?month=2025-12")).body).toHaveLength(1);
    expect((await alice.agent.get("/api/meals?month=2026-01")).body).toHaveLength(0);
  });

  it("edits, duplicates and deletes a meal and its items", async () => {
    const { body: created } = await alice.agent.post("/api/meals").send(meal(alice, "2025-06-01")).expect(201);
    const { body: edited } = await alice.agent.put(`/api/meals/${created.id}`).send(meal(alice, "2025-06-02", "Dinner", [egg])).expect(200);
    expect([edited.mealDate, edited.category.name, edited.foodItems.length]).toEqual(["2025-06-02", "Dinner", 1]);
    const { body: copy } = await alice.agent.post(`/api/meals/${created.id}/duplicate`).send({ mealDate: "2025-06-05" }).expect(201);
    expect(copy.totals).toEqual(edited.totals);
    const { body: added } = await alice.agent.post(`/api/meals/${copy.id}/items`).send(rice).expect(201);
    expect(added.foodItems).toHaveLength(2);
    const { body: changed } = await alice.agent.put(`/api/food-items/${added.foodItems[1].id}`).send({ ...rice, quantity: 1 }).expect(200);
    expect(changed.foodItems[1].totals.calories).toBe(200);
    await alice.agent.delete(`/api/food-items/${added.foodItems[1].id}`).expect(200);
    await alice.agent.delete(`/api/food-items/${added.foodItems[0].id}`).expect(409);
    await alice.agent.delete(`/api/meals/${copy.id}`).expect(204);
    await alice.agent.get(`/api/meals/${copy.id}`).expect(404);
    expect(await prisma.foodItem.count({ where: { mealId: copy.id } })).toBe(0);
    await alice.agent.get(`/api/meals/${created.id}`).expect(200);
  });

  it("saves nothing when any part of a meal is invalid", async () => {
    const carol = await signUp();
    const before = await prisma.meal.count({ where: { userId: carol.id } });
    for (const body of [
      meal(carol, "2025-05-01", "Lunch", []),
      meal(carol, "2025-02-30"),
      meal(carol, "2025-05-01", "Lunch", [egg, { ...rice, calories: -5 }]),
      meal(carol, "2025-05-01", "Lunch", [{ ...egg, quantity: 0 }]),
      { ...meal(carol, "2025-05-01"), mealCategoryId: bob.category("Lunch") },
    ]) {
      await carol.agent.post("/api/meals").send(body).expect(400);
    }
    expect(await prisma.meal.count({ where: { userId: carol.id } })).toBe(before);
  });

  it("saves foods to the library without changing past meals later", async () => {
    const { agent, category } = await signUp();
    const body = { mealCategoryId: category("Lunch"), mealDate: "2025-01-01", foodItems: [{ ...egg, saveToLibrary: true }] };
    const { body: created } = await agent.post("/api/meals").send(body).expect(201);
    await agent.post("/api/meals").send(body).expect(201);
    const { body: foods } = await agent.get("/api/foods?search=EGG").expect(200);
    expect(foods).toHaveLength(1);
    await agent.put(`/api/foods/${foods[0].id}`).send({ ...foods[0], calories: 999 }).expect(200);
    await agent.delete(`/api/foods/${foods[0].id}`).expect(204);
    expect((await agent.get(`/api/meals/${created.id}`)).body.totals.calories).toBe(156);
  });
});

it("keeps every user's records private", async () => {
  const { body: theirs } = await alice.agent.post("/api/meals").send(meal(alice, "2024-01-01")).expect(201);
  const { body: food } = await alice.agent.post("/api/foods").send({ ...egg, foodName: "Private" }).expect(201);
  const { body: weight } = await alice.agent.post("/api/weights").send({ weight: 70, recordedAt: "2024-01-01" }).expect(201);
  const { body: category } = await alice.agent.post("/api/categories").send({ name: "Private" }).expect(201);
  const as = bob.agent;
  await as.get(`/api/meals/${theirs.id}`).expect(404);
  await as.put(`/api/meals/${theirs.id}`).send(meal(bob, "2024-01-01")).expect(404);
  await as.delete(`/api/meals/${theirs.id}`).expect(404);
  await as.post(`/api/meals/${theirs.id}/duplicate`).send({ mealDate: "2024-01-01" }).expect(404);
  await as.post(`/api/meals/${theirs.id}/items`).send(egg).expect(404);
  await as.put(`/api/food-items/${theirs.foodItems[0].id}`).send(egg).expect(404);
  await as.delete(`/api/food-items/${theirs.foodItems[0].id}`).expect(404);
  await as.put(`/api/foods/${food.id}`).send(egg).expect(404);
  await as.delete(`/api/foods/${food.id}`).expect(404);
  await as.put(`/api/weights/${weight.id}`).send({ weight: 1000 / 10, recordedAt: "2024-01-01" }).expect(404);
  await as.delete(`/api/weights/${weight.id}`).expect(404);
  await as.put(`/api/categories/${category.id}`).send({ name: "Mine" }).expect(404);
  await as.delete(`/api/categories/${category.id}`).expect(404);
  expect((await as.get("/api/meals?date=2024-01-01")).body).toEqual([]);
  expect((await as.get("/api/meals/history")).body.dayCount).toBe(0);
  expect((await alice.agent.get(`/api/meals/${theirs.id}`)).body).toEqual(theirs);
});

describe("categories, goals and weight", () => {
  it("protects built-in and used categories", async () => {
    const { agent, category } = await signUp();
    const { body: brunch } = await agent.post("/api/categories").send({ name: "Brunch" }).expect(201);
    await agent.post("/api/categories").send({ name: "brunch" }).expect(409);
    await agent.delete(`/api/categories/${category("Lunch")}`).expect(403);
    const { body: used } = await agent.post("/api/meals").send({ mealCategoryId: brunch.id, mealDate: "2025-01-01", foodItems: [egg] }).expect(201);
    await agent.delete(`/api/categories/${brunch.id}`).expect(409);
    await agent.delete(`/api/meals/${used.id}`).expect(204);
    await agent.delete(`/api/categories/${brunch.id}`).expect(204);
  });

  it("updates goals and reports remaining and percent", async () => {
    const { agent, category } = await signUp();
    expect((await agent.get("/api/goals").expect(200)).body).toBeNull();
    const goal = { dailyCalories: 2000, dailyProtein: 130, dailyCarbohydrates: 220, dailyFat: 65 };
    await agent.post("/api/goals").send(goal).expect(201);
    await agent.post("/api/goals").send(goal).expect(409);
    await agent.put("/api/goals").send({ ...goal, dailyCalories: 1560 }).expect(200);
    await agent.post("/api/meals").send({ mealCategoryId: category("Lunch"), mealDate: "2025-01-01", foodItems: [egg] }).expect(201);
    const { body } = await agent.get("/api/nutrition/daily?date=2025-01-01").expect(200);
    expect([body.calories, body.remaining.calories, body.percent.calories]).toEqual([156, 1404, 10]);
  });

  it("tracks starting, current and difference by date, not entry order", async () => {
    const { agent } = await signUp();
    await agent.post("/api/weights").send({ weight: 68.5, recordedAt: "2025-03-01" }).expect(201);
    await agent.post("/api/weights").send({ weight: 70, recordedAt: "2025-01-01" }).expect(201);
    await agent.post("/api/weights").send({ weight: -1, recordedAt: "2025-01-01" }).expect(400);
    const { body } = await agent.get("/api/weights").expect(200);
    expect([body.starting.weight, body.current.weight, body.difference]).toEqual([70, 68.5, -1.5]);
  });
});

it("reports history, months and analytics from real records", async () => {
  const user = await signUp();
  const post = (date: string, name: string, items: object[]) => user.agent.post("/api/meals").send(meal(user, date, name, items)).expect(201);
  await post("2023-02-28", "Breakfast", [egg]);
  await post("2025-03-01", "Breakfast", [egg]);
  await post("2025-03-01", "Dinner", [rice]);
  await post("2025-03-31", "Dinner", [{ ...rice, foodName: "rice", quantity: 1 }]);

  const history = (query: string) => user.agent.get(`/api/meals/history?${query}`).expect(200).then((r) => r.body);
  const all = await history("pageSize=2");
  expect([all.dayCount, all.mealCount, all.pageCount]).toEqual([3, 4, 2]);
  expect(all.days.map((d: { date: string }) => d.date)).toEqual(["2025-03-31", "2025-03-01"]);
  expect((await history("pageSize=2&page=2")).days[0].date).toBe("2023-02-28");
  const search = await history("search=egg&from=2025-01-01");
  expect(search.days[0].meals).toHaveLength(1);
  expect(search.days[0].summary.calories).toBe(456);
  expect((await history(`categoryId=${user.category("Dinner")}`)).mealCount).toBe(2);

  const { body: month } = await user.agent.get("/api/nutrition/monthly?month=2025-03").expect(200);
  expect(month.days).toHaveLength(31);
  expect([month.recordedDays, month.totals.calories, month.averages.calories]).toEqual([2, 656, 328]);

  const { body: stats } = await user.agent.get("/api/nutrition/analytics?from=2025-03-01&to=2025-03-31").expect(200);
  expect([stats.highestDay.date, stats.lowestDay.date, stats.mealCount]).toEqual(["2025-03-01", "2025-03-31", 3]);
  expect(stats.topFoods[0]).toMatchObject({ times: 2, calories: 500 });
  expect(stats.categories).toEqual([
    { name: "Breakfast", mealCount: 1, averageCalories: 156 },
    { name: "Dinner", mealCount: 2, averageCalories: 250 },
  ]);
  expect(stats.weekly).toHaveLength(2);
  expect((await user.agent.get("/api/nutrition/weekly?date=2025-03-01")).body.from).toBe("2025-02-24");
  await user.agent.get("/api/nutrition/analytics?from=2025-03-02&to=2025-03-01").expect(400);
});
