FROM python:3.13-alpine
WORKDIR /app
COPY server.py .
ENV PYTHONUNBUFFERED=1
EXPOSE 9000
CMD ["python", "server.py"]