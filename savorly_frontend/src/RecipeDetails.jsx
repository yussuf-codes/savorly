import { ArrowLeft, Bookmark, ListOrdered, Printer, ShoppingBasket } from "lucide-react";
import Dish from "./Dish";
import { countLabel } from "./recipes";

export default function RecipeDetails({ recipe, saved, onSave, onBack }) {
    const { id, name, ingredients, instructions } = recipe;

    return (
        <article className="recipe-details" aria-labelledby="recipe-name">
            <button className="back" onClick={onBack}>
                <ArrowLeft size={18} /> Back to recipes
            </button>

            <div className="recipe-intro">
                <div>
                    <p className="eyebrow">Recipe № {String(id).padStart(2, "0")}</p>
                    <h2 id="recipe-name" tabIndex={-1}>{name}</h2>
                    <p className="metadata">
                        {countLabel(ingredients.length, "ingredient")}
                        <span aria-hidden="true">·</span>
                        {countLabel(instructions.length, "step")}
                    </p>
                    <div className="actions">
                        <button className="save" aria-pressed={saved} onClick={onSave}>
                            <Bookmark size={17} fill={saved ? "currentColor" : "none"} />
                            {saved ? "Saved" : "Save recipe"}
                        </button>
                        <button className="print" onClick={() => window.print()}>
                            <Printer size={17} /> Print
                        </button>
                    </div>
                </div>
                <Dish name={name} />
            </div>

            <div className="directions">
                <section>
                    <h3><ShoppingBasket /> Ingredients</h3>
                    <ul className="ingredients">
                        {ingredients.map((item, index) => (
                            <li key={index}>
                                <label>
                                    <input type="checkbox" />
                                    <span>{item}</span>
                                </label>
                            </li>
                        ))}
                    </ul>
                </section>
                <section>
                    <h3><ListOrdered /> Instructions</h3>
                    <ol className="instructions">
                        {instructions.map((step, index) => (
                            <li key={index}>
                                <span aria-hidden="true">{index + 1}</span>
                                {step}
                            </li>
                        ))}
                    </ol>
                </section>
            </div>
        </article>
    );
}
