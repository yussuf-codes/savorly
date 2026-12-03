#!/bin/bash

mongoimport \
  --db recipe_db \
  --collection recipes \
  --file /data/recipes.json \
  --jsonArray
