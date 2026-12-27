import { useState } from "react";
import { Bookmark, Search } from "lucide-react";
import RecipeBook from "./RecipeBook";
import { filterRecipes } from "./recipes";
import { useRecipes } from "./useRecipes";
import { useSavedRecipes } from "./useSavedRecipes";

export default function App() {
    const { recipes, failed, retry } = useRecipes();
    const { saved, toggleSaved, temporary } = useSavedRecipes();
    const [savedOnly, setSavedOnly] = useState(false);
    const [query, setQuery] = useState("");
    const bookmarks = recipes?.filter(recipe => saved.includes(recipe.id)) ?? [];

    function showCollection(onlySaved) {
        setSavedOnly(onlySaved);
        setQuery("");
    }

    function renderBook() {
        if (failed) {
            return (
                <div className="notice" role="alert">
                    <h2>Couldn’t load recipes</h2>
                    <button onClick={retry}>Try again</button>
                </div>
            );
        }
        if (!recipes) return <p className="notice" role="status">Loading recipes…</p>;
        if (!recipes.length) return <p className="notice" role="status">No recipes found.</p>;

        const results = filterRecipes(savedOnly ? bookmarks : recipes, query);
        if (!results.length) {
            return (
                <div className="notice" role="status">
                    <h2>{query.trim() ? "No matching recipes" : "No saved recipes yet"}</h2>
                    <button onClick={() => showCollection(false)}>View all recipes</button>
                </div>
            );
        }

        return (
            <RecipeBook
                key={`${savedOnly}:${query}`}
                recipes={results}
                savedOnly={savedOnly}
                saved={saved}
                onSave={toggleSaved}
            />
        );
    }

    return (
        <>
            <header className="masthead">
                <div className="container toolbar">
                    <h1><img src="/favicon.svg" alt="" /> Savorly</h1>
                    <label className="search">
                        <Search size={20} />
                        <input
                            type="search"
                            aria-label="Search by recipe or ingredient"
                            placeholder="Search by recipe or ingredient"
                            value={query}
                            onChange={event => setQuery(event.target.value)}
                        />
                    </label>
                    <button
                        className="saved-filter"
                        aria-pressed={savedOnly}
                        onClick={() => showCollection(!savedOnly)}
                    >
                        <Bookmark size={19} fill={savedOnly ? "currentColor" : "none"} />
                        Saved {recipes && <span>{bookmarks.length}</span>}
                    </button>
                </div>
            </header>
            <main className="container">
                {temporary && <p role="status">Saved recipes will only last until you reload this page.</p>}
                {renderBook()}
            </main>
        </>
    );
}
