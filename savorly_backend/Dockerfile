FROM python:3.15.3-slim@sha256:0f67aa500f18586fe4e9bb124c4431661e28e5254fddab76027fc8b8fc751b8a

WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt && pip check

COPY --chmod=0444 app.py .
USER 10001:10001
EXPOSE 5000
CMD ["gunicorn", "--no-control-socket", "--workers", "2", "--threads", "4", "--access-logfile", "-", "--bind", "0.0.0.0:5000", "app:create_app()"]
