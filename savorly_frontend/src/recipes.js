function isRecipe(recipe) {
    return Number.isInteger(recipe?.id) &&
        typeof recipe.name === "string" && recipe.name.trim() &&
        [recipe.ingredients, recipe.instructions].every(
            list => Array.isArray(list) && list.every(item => typeof item === "string")
        );
}

export async function fetchRecipes(signal) {
    const response = await fetch("/api/recipes", { signal });
    if (!response.ok) throw new Error("Recipe request failed");

    const recipes = await response.json();
    if (!Array.isArray(recipes) || !recipes.every(isRecipe)) {
        throw new Error("Invalid recipe data");
    }
    return recipes;
}

export function filterRecipes(recipes, query) {
    const terms = query.trim().toLowerCase().split(/\s+/);
    return recipes.filter(({ name, ingredients }) => {
        const text = [name, ...ingredients].join(" ").toLowerCase();
        return terms.every(term => text.includes(term));
    });
}

export function countLabel(count, noun) {
    return `${count} ${noun}${count === 1 ? "" : "s"}`;
}
