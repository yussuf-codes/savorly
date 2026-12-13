from flask import Flask, jsonify
from pymongo import MongoClient
import os

app = Flask(__name__)

client = MongoClient(
    os.environ["MONGO_URI"],
    serverSelectionTimeoutMS=5000
)

db = client["savorly_db"]

recipes_collection = db["recipes"]

@app.route("/recipes", methods=["GET"])
def get_recipes():
    recipes = list(recipes_collection.find({}, {"_id": 0}))
    return jsonify(recipes), 200

@app.route("/health", methods=["GET"])
def health():
    try:
        client.admin.command("ping")
        return jsonify({
            "status": "healthy",
            "database": "connected"
        }), 200
    except Exception:
        return jsonify({
            "status": "unhealthy",
            "database": "disconnected"
        }), 503

if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5000, debug=False)
