import { useEffect, useState } from "react";
import { fetchRecipes } from "./recipes";

export function useRecipes() {
    const [attempt, setAttempt] = useState(0);
    const [recipes, setRecipes] = useState(null);
    const [failed, setFailed] = useState(false);

    useEffect(() => {
        const controller = new AbortController();
        fetchRecipes(AbortSignal.any([controller.signal, AbortSignal.timeout(10000)]))
            .then(setRecipes)
            .catch(() => {
                if (!controller.signal.aborted) setFailed(true);
            });
        return () => controller.abort();
    }, [attempt]);

    function retry() {
        setFailed(false);
        setAttempt(previous => previous + 1);
    }

    return { recipes, failed, retry };
}
