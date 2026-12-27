import { CookingPot } from "lucide-react";

const dishes = import.meta.glob("./dishes/*.webp", { eager: true, import: "default" });

export default function Dish({ name }) {
    const slug = name.toLowerCase().replaceAll(" ", "-");
    const image = dishes[`./dishes/${slug}.webp`];

    return image
        ? <img className="dish" src={image} alt="" />
        : <CookingPot className="dish" aria-hidden="true" />;
}
