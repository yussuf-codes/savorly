import { useState } from "react";

const storageKey = "savorly.saved";

function readSaved() {
    try {
        const ids = JSON.parse(localStorage.getItem(storageKey));
        return Array.isArray(ids) ? ids.filter(Number.isInteger) : [];
    } catch {
        return [];
    }
}

export function useSavedRecipes() {
    const [saved, setSaved] = useState(readSaved);
    const [temporary, setTemporary] = useState(false);

    function toggleSaved(id) {
        const next = saved.includes(id)
            ? saved.filter(value => value !== id)
            : [...saved, id];
        setSaved(next);
        try {
            localStorage.setItem(storageKey, JSON.stringify(next));
        } catch {
            setTemporary(true);
        }
    }

    return { saved, toggleSaved, temporary };
}
