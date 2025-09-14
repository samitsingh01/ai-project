#!/bin/bash
# vector-db/docker-entrypoint.sh

set -e

echo "Starting ChromaDB server..."
echo "Data directory: /chroma/data"
echo "Host: ${CHROMA_HOST:-0.0.0.0}"
echo "Port: ${CHROMA_PORT:-8000}"

# Start ChromaDB server
exec chroma run \
    --host ${CHROMA_HOST:-0.0.0.0} \
    --port ${CHROMA_PORT:-8000} \
    --path /chroma/data
