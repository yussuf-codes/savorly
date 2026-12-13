import { useEffect, useState } from "react";

function App() {
    const [recipes, setRecipes] = useState([]);
    const [selectedRecipe, setSelectedRecipe] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        async function fetchRecipes() {
            try {
                const response = await fetch("/api/recipes");

                if (!response.ok) {
                    throw new Error("Failed to fetch recipes");
                }

                const data = await response.json();
                setRecipes(data);
            } catch (err) {
                setError(err.message);
            } finally {
                setLoading(false);
            }
        }

        fetchRecipes();
    }, []);

    return (
        <main className="container">
            <header className="header">
                <div>
                    <h1>Savorly</h1>
                    <p>A simple recipe collection and cooking companion.</p>
                </div>
                <span className="recipe-count">
                    {recipes.length} recipes
                </span>
            </header>

            {loading && <p className="message">Loading recipes...</p>}

            {error && <p className="error">{error}</p>}

            {!loading && !error && (
                <div className="layout">
                    <section className="recipe-list">
                        <h2>All recipes</h2>

                        {recipes.length === 0 && (
                            <p className="message">No recipes found.</p>
                        )}

                        {recipes.map((recipe) => (
                            <button
                                key={recipe.id}
                                className={`recipe-card ${selectedRecipe?.id === recipe.id ? "active" : ""
                                    }`}
                                onClick={() => setSelectedRecipe(recipe)}
                            >
                                <span>{recipe.name}</span>
                                <span className="arrow">→</span>
                            </button>
                        ))}
                    </section>

                    <section className="recipe-details">
                        {selectedRecipe ? (
                            <>
                                <h2>{selectedRecipe.name}</h2>

                                <div className="detail-section">
                                    <h3>Ingredients</h3>
                                    <ul>
                                        {selectedRecipe.ingredients.map((item, index) => (
                                            <li key={index}>{item}</li>
                                        ))}
                                    </ul>
                                </div>

                                <div className="detail-section">
                                    <h3>Instructions</h3>

                                    <ol className="instructions-list">
                                        {selectedRecipe.instructions.map((step, index) => (
                                            <li key={index}>{step}</li>
                                        ))}
                                    </ol>
                                </div>
                            </>
                        ) : (
                            <div className="empty-state">
                                <h2>Select a recipe</h2>
                                <p>Choose a recipe from the list to see its details.</p>
                            </div>
                        )}
                    </section>
                </div>
            )}
        </main>
    );
}

export default App;
