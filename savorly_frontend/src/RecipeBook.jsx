import { useRef, useState } from "react";
import { ChevronRight } from "lucide-react";
import Dish from "./Dish";
import RecipeDetails from "./RecipeDetails";
import { countLabel } from "./recipes";

export default function RecipeBook({ recipes, savedOnly, saved, onSave }) {
    const [selectedId, setSelectedId] = useState(null);
    const lastButton = useRef(null);
    const selected = recipes.find(recipe => recipe.id === selectedId) ?? recipes[0];

    function selectRecipe(id, button) {
        lastButton.current = button;
        setSelectedId(id);
        // On narrow screens the list disappears, so move focus into the recipe.
        requestAnimationFrame(() => {
            if (!button.offsetWidth) document.getElementById("recipe-name")?.focus();
            window.scrollTo(0, 0);
        });
    }

    function showList() {
        setSelectedId(null);
        requestAnimationFrame(() => lastButton.current?.focus());
    }

    return (
        <div className={selectedId === null ? "book" : "book reading"}>
            <section className="index" aria-label="Recipe list">
                <div className="index-heading">
                    <h2>{savedOnly ? "Saved" : "Recipe book"}</h2>
                    <span className="recipe-count" role="status">
                        {countLabel(recipes.length, "recipe")}
                    </span>
                </div>
                <div className="recipe-list">
                    {recipes.map(recipe => (
                        <button
                            key={recipe.id}
                            className="recipe-card"
                            aria-current={recipe.id === selected.id}
                            onClick={event => selectRecipe(recipe.id, event.currentTarget)}
                        >
                            <Dish name={recipe.name} />
                            {recipe.name}
                            <ChevronRight size={17} />
                        </button>
                    ))}
                </div>
            </section>
            <RecipeDetails
                key={selected.id}
                recipe={selected}
                saved={saved.includes(selected.id)}
                onSave={() => onSave(selected.id)}
                onBack={showList}
            />
        </div>
    );
}
