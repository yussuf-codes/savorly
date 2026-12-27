FROM python:3.12.16-slim@sha256:df5f432ededef71dda688441d1e57f631b2427541ac6cce5cf65da41745d3f76

WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt && pip check

COPY --chmod=0444 app.py .
USER 10001:10001
EXPOSE 5000
CMD ["gunicorn", "--no-control-socket", "--workers", "2", "--threads", "4", "--access-logfile", "-", "--bind", "0.0.0.0:5000", "app:create_app()"]
