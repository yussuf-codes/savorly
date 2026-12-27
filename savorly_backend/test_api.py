import os
import unittest
from unittest.mock import Mock, patch

from pymongo.collection import Collection
from pymongo.errors import OperationFailure, ServerSelectionTimeoutError

from app import create_app, mongo_uri


class ApiTests(unittest.TestCase):
    def setUp(self):
        self.recipes = Mock(spec=Collection)
        self.client = create_app(self.recipes).test_client()

    def test_list_recipes(self):
        rows = [{"id": 1, "name": "Soup"}, {"id": 2, "name": "Salad"}]
        self.recipes.find.return_value = iter(rows)
        response = self.client.get("/recipes")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json, rows)
        self.recipes.find.assert_called_once_with({}, {"_id": 0}, sort=[("id", 1)])

    def test_empty_collection(self):
        self.recipes.find.return_value = []
        response = self.client.get("/recipes")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json, [])

    def test_recipes_are_read_only(self):
        for method in ("POST", "PUT", "PATCH", "DELETE"):
            with self.subTest(method=method):
                response = self.client.open("/recipes", method=method)
                self.assertEqual(response.status_code, 405)

    def test_query_failure_hides_database_details(self):
        self.recipes.find.side_effect = OperationFailure("sensitive database details")
        with self.assertLogs("app", level="WARNING") as logs:
            response = self.client.get("/recipes")
        self.assertEqual(response.status_code, 503)
        self.assertEqual(response.json, {"error": "Recipes are temporarily unavailable."})
        self.assertNotIn("sensitive database details", "".join(logs.output))

    def test_healthy_even_when_empty(self):
        self.recipes.find_one.return_value = None
        response = self.client.get("/health")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json, {"status": "healthy", "database": "connected"})
        self.recipes.find_one.assert_called_once_with({}, {"_id": 1})

    def test_database_unavailable(self):
        self.recipes.find_one.side_effect = ServerSelectionTimeoutError("timeout")
        response = self.client.get("/health")
        self.assertEqual(response.status_code, 503)
        self.assertEqual(
            response.json, {"status": "unhealthy", "database": "disconnected"}
        )


class ConfigurationTests(unittest.TestCase):
    def test_api_password_is_encoded_once(self):
        with patch.dict(os.environ, {"MONGO_API_PASSWORD": "@/ %40$"}, clear=True):
            self.assertEqual(
                mongo_uri(),
                "mongodb://savorly_api:%40%2F%20%2540%24@savorly_database:27017/"
                "savorly_db?authSource=savorly_db",
            )

    def test_explicit_uri_is_preserved(self):
        uri = "mongodb://localhost:27017/savorly_db"
        with patch.dict(os.environ, {"MONGO_URI": uri}, clear=True):
            self.assertEqual(mongo_uri(), uri)
