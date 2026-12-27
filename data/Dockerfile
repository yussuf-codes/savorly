FROM mongo:9.0.9@sha256:798193aa1672bb8afd04afd2d1cca5db88e9f2f4a269215e984fbb9ecebcdee5

# The entrypoint only needs gosu when starting as root.
RUN rm /usr/local/bin/gosu
COPY --chmod=0444 recipes.json /data/recipes.json
COPY --chmod=0444 init-mongo.sh setup-api.js /docker-entrypoint-initdb.d/
COPY --chmod=0555 entrypoint.sh /usr/local/bin/savorly-entrypoint.sh
ENV HOME=/tmp
USER mongodb
ENTRYPOINT ["savorly-entrypoint.sh"]
CMD ["mongod"]
