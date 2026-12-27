// Also run this script against existing volumes when rotating the API password.
const database = db.getSiblingDB("savorly_db");
const password = process.env.MONGO_API_PASSWORD;
if (!password || password === process.env.MONGO_INITDB_ROOT_PASSWORD) {
    throw new Error("Set a distinct, nonempty MONGO_API_PASSWORD");
}

const role = "recipeReader";
const privileges = [
    { resource: { db: database.getName(), collection: "recipes" }, actions: ["find"] },
];
if (database.getRole(role)) {
    database.updateRole(role, { privileges, roles: [] });
} else {
    database.createRole({ role, privileges, roles: [] });
}

const user = "savorly_api";
const credentials = { pwd: password, roles: [role] };
if (database.getUser(user)) {
    database.updateUser(user, credentials);
} else {
    database.createUser({ user, ...credentials });
}
