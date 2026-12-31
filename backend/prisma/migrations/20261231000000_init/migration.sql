-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateTable
CREATE TABLE "users" (
    "id" UUID NOT NULL,
    "name" VARCHAR(100) NOT NULL,
    "email" VARCHAR(254) NOT NULL,
    "password_hash" TEXT,
    "google_id" VARCHAR(255),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sessions" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "token_hash" CHAR(64) NOT NULL,
    "expires_at" TIMESTAMPTZ(3) NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "sessions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "meal_categories" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "name" VARCHAR(50) NOT NULL,
    "is_default" BOOLEAN NOT NULL DEFAULT false,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "meal_categories_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "meals" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "meal_category_id" UUID NOT NULL,
    "title" VARCHAR(120),
    "meal_date" DATE NOT NULL,
    "notes" VARCHAR(1000),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "meals_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "food_items" (
    "id" UUID NOT NULL,
    "meal_id" UUID NOT NULL,
    "food_name" VARCHAR(120) NOT NULL,
    "serving_size" VARCHAR(60) NOT NULL,
    "quantity" DECIMAL(8,2) NOT NULL DEFAULT 1,
    "calories" DECIMAL(8,2) NOT NULL,
    "protein" DECIMAL(8,2) NOT NULL DEFAULT 0,
    "carbohydrates" DECIMAL(8,2) NOT NULL DEFAULT 0,
    "fat" DECIMAL(8,2) NOT NULL DEFAULT 0,
    "position" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "food_items_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "personal_foods" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "food_name" VARCHAR(120) NOT NULL,
    "serving_size" VARCHAR(60) NOT NULL,
    "calories" DECIMAL(8,2) NOT NULL,
    "protein" DECIMAL(8,2) NOT NULL DEFAULT 0,
    "carbohydrates" DECIMAL(8,2) NOT NULL DEFAULT 0,
    "fat" DECIMAL(8,2) NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "personal_foods_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "nutrition_goals" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "daily_calories" DECIMAL(8,2) NOT NULL,
    "daily_protein" DECIMAL(8,2) NOT NULL,
    "daily_carbohydrates" DECIMAL(8,2) NOT NULL,
    "daily_fat" DECIMAL(8,2) NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "nutrition_goals_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "weight_records" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "weight" DECIMAL(5,2) NOT NULL,
    "recorded_at" DATE NOT NULL,
    "notes" VARCHAR(500),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "weight_records_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateIndex
CREATE UNIQUE INDEX "users_google_id_key" ON "users"("google_id");

-- CreateIndex
CREATE UNIQUE INDEX "sessions_token_hash_key" ON "sessions"("token_hash");

-- CreateIndex
CREATE INDEX "sessions_user_id_idx" ON "sessions"("user_id");

-- CreateIndex
CREATE INDEX "sessions_expires_at_idx" ON "sessions"("expires_at");

-- CreateIndex
CREATE UNIQUE INDEX "meal_categories_id_user_id_key" ON "meal_categories"("id", "user_id");

-- CreateIndex
CREATE INDEX "meals_user_id_meal_date_idx" ON "meals"("user_id", "meal_date");

-- CreateIndex
CREATE INDEX "meals_meal_category_id_user_id_idx" ON "meals"("meal_category_id", "user_id");

-- CreateIndex
CREATE INDEX "food_items_meal_id_idx" ON "food_items"("meal_id");

-- CreateIndex
CREATE UNIQUE INDEX "nutrition_goals_user_id_key" ON "nutrition_goals"("user_id");

-- CreateIndex
CREATE INDEX "weight_records_user_id_recorded_at_idx" ON "weight_records"("user_id", "recorded_at");

-- AddForeignKey
ALTER TABLE "sessions" ADD CONSTRAINT "sessions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "meal_categories" ADD CONSTRAINT "meal_categories_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "meals" ADD CONSTRAINT "meals_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "meals" ADD CONSTRAINT "meals_meal_category_id_user_id_fkey" FOREIGN KEY ("meal_category_id", "user_id") REFERENCES "meal_categories"("id", "user_id") ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "food_items" ADD CONSTRAINT "food_items_meal_id_fkey" FOREIGN KEY ("meal_id") REFERENCES "meals"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "personal_foods" ADD CONSTRAINT "personal_foods_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "nutrition_goals" ADD CONSTRAINT "nutrition_goals_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "weight_records" ADD CONSTRAINT "weight_records_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;


-- Rules below cannot be expressed in schema.prisma.

-- Names that differ only by case count as duplicates.
CREATE UNIQUE INDEX "meal_categories_user_id_lower_name_key" ON "meal_categories" ("user_id", lower("name"));
CREATE UNIQUE INDEX "personal_foods_user_id_lower_food_key" ON "personal_foods" ("user_id", lower("food_name"), lower("serving_size"));

ALTER TABLE "users"
  ADD CONSTRAINT "users_email_normalized_check" CHECK ("email" = lower(btrim("email")) AND "email" <> ''),
  ADD CONSTRAINT "users_sign_in_method_check" CHECK ("password_hash" IS NOT NULL OR "google_id" IS NOT NULL);
ALTER TABLE "meal_categories"
  ADD CONSTRAINT "meal_categories_name_check" CHECK (btrim("name") <> '');
ALTER TABLE "food_items"
  ADD CONSTRAINT "food_items_food_name_check" CHECK (btrim("food_name") <> ''),
  ADD CONSTRAINT "food_items_quantity_check" CHECK ("quantity" > 0),
  ADD CONSTRAINT "food_items_nutrition_check" CHECK ("calories" >= 0 AND "protein" >= 0 AND "carbohydrates" >= 0 AND "fat" >= 0);
ALTER TABLE "personal_foods"
  ADD CONSTRAINT "personal_foods_food_name_check" CHECK (btrim("food_name") <> ''),
  ADD CONSTRAINT "personal_foods_nutrition_check" CHECK ("calories" >= 0 AND "protein" >= 0 AND "carbohydrates" >= 0 AND "fat" >= 0);
ALTER TABLE "nutrition_goals"
  ADD CONSTRAINT "nutrition_goals_values_check" CHECK ("daily_calories" > 0 AND "daily_protein" >= 0 AND "daily_carbohydrates" >= 0 AND "daily_fat" >= 0);
ALTER TABLE "weight_records"
  ADD CONSTRAINT "weight_records_weight_check" CHECK ("weight" > 0);
