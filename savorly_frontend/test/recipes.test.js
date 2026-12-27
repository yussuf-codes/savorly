import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { countLabel, fetchRecipes, filterRecipes } from "../src/recipes.js";

const seed = JSON.parse(readFileSync(new URL("../../data/recipes.json", import.meta.url)));

test("the seed has unique IDs and is usable by the recipe book", async t => {
    t.mock.method(globalThis, "fetch", () => Response.json(seed));
    const recipes = await fetchRecipes();
    assert.deepEqual(recipes, seed);
    assert.equal(new Set(recipes.map(recipe => recipe.id)).size, recipes.length);
});

test("empty collections are valid", async t => {
    t.mock.method(globalThis, "fetch", () => Response.json([]));
    assert.deepEqual(await fetchRecipes(), []);
});

test("failed requests and malformed data reject before rendering", async t => {
    const request = t.mock.method(globalThis, "fetch", () => new Response(null, { status: 503 }));
    await assert.rejects(fetchRecipes(), /request failed/);
    request.mock.mockImplementation(() => Response.json([{ ...seed[0], ingredients: null }]));
    await assert.rejects(fetchRecipes(), /Invalid recipe data/);
});

test("search matches all words across the name and ingredients in any case", () => {
    const recipes = [
        { name: "Pasta", ingredients: ["fresh basil", "two tomatoes"] },
        { name: "Soup", ingredients: ["fresh basil"] },
    ];
    assert.deepEqual(filterRecipes(recipes, "  BASIL  pasta "), [recipes[0]]);
    assert.deepEqual(filterRecipes(recipes, "garlic"), []);
    assert.deepEqual(filterRecipes(recipes, " "), recipes);
});

test("count labels handle a single result and empty lists", () => {
    assert.equal(countLabel(1, "recipe"), "1 recipe");
    assert.equal(countLabel(0, "recipe"), "0 recipes");
    assert.equal(countLabel(3, "step"), "3 steps");
});
