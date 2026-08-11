# Verdant MVP Design

## Context

Entry: `launchpad_flow`. Verdant is an AI-assisted single-serving light-meal planner for people managing calories and protein. The shortest product loop is: pantry -> constrained recipe -> nutrition review -> missing-item list -> guided cooking.

## Product Brief

```yaml
product:
  name: Verdant
  one_liner: Use ingredients already at home to generate single-serving light meals that fit a personal nutrition goal.
  target_users:
    - People who live alone and want lightweight calorie and protein management.
    - Light-meal cooks who want to use food before it expires.
  core_user_stories:
    - I can add the ingredients I have so I do not begin every meal decision from a blank page.
    - I can set calorie, protein, dietary, and time constraints and receive a meal I can realistically make.
    - I can see nutrition, missing ingredients, and one step at a time while cooking.
  business_model: hybrid
  ai_capabilities:
    - multimodal ingredient recognition
    - constrained recipe generation
    - nutrition analysis
  target_regions:
    - China
  third_party_services:
    - AI provider through the existing Velobase Gateway or OpenAI
    - nutrition data API
    - optional affiliate/e-commerce search provider
```

## Domain Decisions

```yaml
domains:
  user:
    auth_methods: reuse_framework
    roles_permissions: reuse_framework
    profile_fields: design_needed
  billing:
    billing_model: configure
    sku_catalog: configure
    credit_consumption: later
  operations:
    analytics_events: later
    notifications: later
    lifecycle_touch: not_needed
  integrations:
    auth_provider: reuse_framework
    payment_provider: later
    email_provider: not_needed
    storage_provider: configure
    analytics_provider: later
    ai_provider: configure
  non_functional:
    security: configure
    deployment_mode: reuse_framework
    observability: reuse_framework

integrations:
  oauth_google: later
  oauth_github: disable
  stripe: later
  nowpayments: disable
  storage: enable
  posthog: later
  google_ads: disable
  lark_or_telegram: disable
  turnstile: later
  ai_provider:
    provider: OpenAI through Velobase Gateway
    models: [vision-capable model, structured-output-capable model]
```

Initial roles remain the framework user/admin roles. A `NutritionProfile` is a product-owned, user-scoped profile rather than an auth-table change. Image recognition always requires user confirmation before it modifies a pantry.

User lifecycle reuses framework authentication: `signup` -> `activated` after the first generated recipe. Activated users remain `free` until checkout is introduced. The future paid lifecycle is `free` -> `paid` -> `renewal` or `downgrade` -> `free`; cancellation marks a scheduled downgrade at the paid period end. Churn and win-back are not part of this MVP and no automated touches are sent.

## Commercial Rules

```yaml
billing:
  model: hybrid
  skus:
    - key: free
      type: free
      price: "0"
      credits: 3 recipes/month
      validity: monthly
    - key: verdant-plus-monthly
      type: subscription_monthly
      price: TBD
      credits: null
      validity: monthly
  credit_rules:
    - operation: standard_recipe_generation
      cost: 1
      reason: Free tier allows three generated recipes each month.
```

The demo must not charge or consume framework credits. It exposes the plan boundary visually and leaves Stripe catalog, checkout, and entitlement integration as a subsequent increment. Premium nutrition insights and unlimited generation are future entitlements.

## Product Module And Data

The initial product module is `src/modules/meal-planning`. It owns pantry, nutrition settings, generated recipes, nutrient estimates, cooking steps, and generated shopping lists. It must not alter framework-owned billing, membership, auth, or order entities.

```yaml
entities:
  - name: PantryItem
    owner: user
    fields: [id, userId, ingredientName, quantity, unit, expiresAt, source, createdAt, updatedAt]
    relations: [User]
    indexes: [[userId, expiresAt]]
  - name: NutritionProfile
    owner: user
    fields: [id, userId, dailyCalories, proteinGrams, dietaryPreferences, allergies, createdAt, updatedAt]
    relations: [User]
    indexes: [[userId]]
  - name: Recipe
    owner: user
    fields: [id, userId, title, servings, prepMinutes, ingredientsJson, stepsJson, nutritionJson, generationSource, createdAt, updatedAt]
    relations: [User, ShoppingList]
    indexes: [[userId, createdAt]]
  - name: ShoppingList
    owner: user
    fields: [id, userId, recipeId, itemsJson, status, createdAt, updatedAt]
    relations: [User, Recipe]
    indexes: [[userId, status]]

modules:
  - name: meal-planning
    path: src/modules/meal-planning
    router:
      - procedure: pantry.list
        type: query
        access: protected
        pagination: false
      - procedure: pantry.create
        type: mutation
        access: protected
        pagination: false
      - procedure: recipe.generate
        type: mutation
        access: protected
        pagination: false
      - procedure: recipe.get
        type: query
        access: protected
        pagination: false
      - procedure: shoppingList.fromRecipe
        type: query
        access: protected
        pagination: false
    events:
      - name: meal.recipe_generated
        trigger: recipe generation completes
        subscribers: [analytics later]
```

`PantryItem.source` is a `manual | photo_recognition` enum. `Recipe.generationSource` is a `demo | ai` enum. `ShoppingList.status` is a `draft | active | completed` enum. The initial `Recipe` remains immutable after generation, but it retains `updatedAt` for future saved edits.

## MVP Scope

```yaml
mvp_scope:
  product_name: Verdant
  one_liner: An AI light-meal planner that turns pantry ingredients into a nutrition-aware single-serving recipe.
  target_users:
    - Single-person light-meal cooks managing calories and protein.
  core_user_stories:
    - Record available ingredients.
    - Choose a nutrition goal and generate a viable meal.
    - Use nutrition analysis, a missing-item list, and guided steps to prepare it.
  must_have_features:
    - Product-specific landing page with a clear route to the kitchen.
    - Interactive pantry and nutrition-goal controls.
    - Deterministic local recipe generator as an AI-safe development fallback.
    - Recipe result containing nutrition estimates, missing ingredients, and cooking steps.
    - Guided cooking state that advances one step at a time.
  nice_to_have_features:
    - Photo upload and reviewable AI ingredient recognition.
    - Persisted pantry and recipe history for signed-in users.
    - Voice read-out using browser speech synthesis.
  explicitly_out_of_scope:
    - Checkout, real payments, and entitlement enforcement.
    - E-commerce ordering and affiliate provider integration.
    - Multi-day meal planning, health-device sync, and operations admin.
    - Background queues for the demonstration path.
  business_model: hybrid
  required_integrations:
    - Existing authentication and storage abstractions when persistence/photo input is enabled.
    - AI provider only after key configuration; local fallback is mandatory.
  first_demo_path: Start at /, enter /kitchen, adjust a pantry or nutrition target, generate a single-serving meal, then inspect nutrition, the shopping list, and cook mode.
  acceptance_criteria:
    - pnpm dev renders the public product landing page and kitchen demo without external keys.
    - A user can complete the entire first_demo_path without a database connection.
    - Recipe results visibly state ingredients used, missing ingredients, calorie/protein estimate, and timed cooking steps.
    - UI works at mobile and desktop dimensions without overlapping controls or clipped content.

tests:
  - module: meal-planning recipe composition rules
    service_unit: required
    router_integration: required once persistence is introduced; must cover unauthenticated denial and cross-user ownership isolation
    worker: none
    e2e: optional
  - module: kitchen demo interaction
    service_unit: none
    router_integration: none
    worker: none
    e2e: optional
```

## Failure Handling And Privacy

The demo generator is deliberately deterministic. A later AI provider failure must show the fallback recipe, must not lose client-side pantry edits, and must never claim nutrient estimates are medical advice. Uploaded images require type/size validation, user ownership checks, and storage through `@/server/storage`.

## Delivery Order

1. Build the testable recipe-composition domain and mock fixture.
2. Build the interactive kitchen using local state and the deterministic domain.
3. Replace the generic home page with a product-specific landing page linked to `/kitchen`.
4. Add schema/router/persistence only after the quick-display path is verifiably usable.
5. Add real AI, visual recognition, payment enforcement, analytics, and commerce integrations in follow-up increments.
