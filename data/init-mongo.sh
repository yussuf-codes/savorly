#!/bin/bash

mongoimport \
  --db savorly_db \
  --collection recipes \
  --file /data/recipes.json \
  --jsonArray
