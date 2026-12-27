import os
from urllib.parse import quote

from flask import Flask
from pymongo import MongoClient, timeout
from pymongo.errors import PyMongoError


def mongo_uri():
    if "MONGO_URI" in os.environ:
        return os.environ["MONGO_URI"]

    password = quote(os.environ["MONGO_API_PASSWORD"], safe="")
    return (
        f"mongodb://savorly_api:{password}@savorly_database:27017/"
        "savorly_db?authSource=savorly_db"
    )


def open_database():
    client = MongoClient(mongo_uri(), timeoutMS=5000)
    return client["savorly_db"]


def create_app(recipes=None):
    app = Flask(__name__)
    if recipes is None:
        recipes = open_database().recipes

    @app.get("/recipes")
    def get_recipes():
        try:
            return list(recipes.find({}, {"_id": 0}, sort=[("id", 1)]))
        except PyMongoError as error:
            app.logger.warning("Recipe query failed (%s)", type(error).__name__)
            return {"error": "Recipes are temporarily unavailable."}, 503

    @app.get("/health")
    def health():
        # Check read access within the Compose probe's two-second HTTP timeout.
        try:
            with timeout(1.5):
                recipes.find_one({}, {"_id": 1})
        except PyMongoError:
            return {"status": "unhealthy", "database": "disconnected"}, 503
        return {"status": "healthy", "database": "connected"}

    return app


if __name__ == "__main__":
    create_app().run(port=5000)
