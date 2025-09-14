# vector-db/Dockerfile
FROM python:3.11-slim

LABEL maintainer="SmartSupport Team"
LABEL description="ChromaDB Vector Database Service"

# Set working directory
WORKDIR /app

# Install system dependencies
RUN apt-get update && apt-get install -y \
    curl \
    && rm -rf /var/lib/apt/lists/*

# Install Python dependencies
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Create chroma data directory
RUN mkdir -p /chroma/data

# Copy entrypoint script
COPY docker-entrypoint.sh .
RUN chmod +x docker-entrypoint.sh

# Create non-root user
RUN useradd -m -u 1000 chroma && \
    chown -R chroma:chroma /chroma /app

USER chroma

# Expose port
EXPOSE 8000

# Health check
HEALTHCHECK --interval=30s --timeout=10s --start-period=5s --retries=3 \
    CMD curl -f http://localhost:8000/api/v1/heartbeat || exit 1

# Start ChromaDB
ENTRYPOINT ["./docker-entrypoint.sh"]
