# api-gateway/app.py
from fastapi import FastAPI, HTTPException, UploadFile, File, Depends
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from pydantic import BaseModel
from typing import List, Optional
import httpx
import logging
import os
import uvicorn

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Initialize FastAPI app
app = FastAPI(
    title="Smart Support API Gateway",
    description="API Gateway for the Smart Support Document Q&A System",
    version="1.0.0"
)

# CORS configuration
origins = os.getenv("CORS_ORIGINS", "http://localhost:3000").split(",")

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "DELETE"],
    allow_headers=["*"],
)

# Configuration
RAG_SERVICE_URL = os.getenv("RAG_SERVICE_URL", "http://rag-service:8001")

# Pydantic models
class HealthResponse(BaseModel):
    status: str
    version: str
    services: dict

class QueryRequest(BaseModel):
    question: str
    collection_name: Optional[str] = "default"

class QueryResponse(BaseModel):
    answer: str
    source_documents: List[dict]
    confidence_score: float

# Dependency to get HTTP client
async def get_http_client():
    async with httpx.AsyncClient(timeout=30.0) as client:
        yield client

@app.get("/", response_model=dict)
async def root():
    """Root endpoint"""
    return {
        "message": "Smart Support API Gateway",
        "version": "1.0.0",
        "status": "running",
        "docs": "/docs"
    }

@app.get("/health", response_model=HealthResponse)
async def health_check(client: httpx.AsyncClient = Depends(get_http_client)):
    """Health check endpoint"""
    services_status = {}
    
    # Check RAG service
    try:
        response = await client.get(f"{RAG_SERVICE_URL}/health")
        if response.status_code == 200:
            rag_health = response.json()
            services_status["rag_service"] = "healthy"
            services_status.update(rag_health.get("services", {}))
        else:
            services_status["rag_service"] = "unhealthy"
    except Exception as e:
        logger.error(f"RAG service health check failed: {e}")
        services_status["rag_service"] = "unhealthy"
    
    overall_status = "healthy" if all(
        status == "healthy" for status in services_status.values()
    ) else "degraded"
    
    return HealthResponse(
        status=overall_status,
        version="1.0.0",
        services=services_status
    )

@app.post("/api/documents/upload")
async def upload_document(
    file: UploadFile = File(...),
    collection_name: str = "default",
    client: httpx.AsyncClient = Depends(get_http_client)
):
    """Upload a document to the RAG service"""
    try:
        # Validate file
        if not file.filename:
            raise HTTPException(status_code=400, detail="No file provided")
        
        # Prepare file for upload
        files = {"file": (file.filename, await file.read(), file.content_type)}
        data = {"collection_name": collection_name}
        
        # Forward to RAG service
        response = await client.post(
            f"{RAG_SERVICE_URL}/documents/upload",
            files=files,
            data=data
        )
        
        if response.status_code == 200:
            result = response.json()
            logger.info(f"Document uploaded successfully: {file.filename}")
            return result
        else:
            error_detail = response.json().get("detail", "Upload failed")
            raise HTTPException(status_code=response.status_code, detail=error_detail)
            
    except httpx.RequestError as e:
        logger.error(f"Request to RAG service failed: {e}")
        raise HTTPException(status_code=503, detail="RAG service unavailable")
    except Exception as e:
        logger.error(f"Document upload failed: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/query", response_model=QueryResponse)
async def query_documents(
    query_request: QueryRequest,
    client: httpx.AsyncClient = Depends(get_http_client)
):
    """Query documents through the RAG service"""
    try:
        # Forward query to RAG service
        response = await client.post(
            f"{RAG_SERVICE_URL}/query",
            json=query_request.dict()
        )
        
        if response.status_code == 200:
            result = response.json()
            logger.info(f"Query processed successfully")
            return QueryResponse(**result)
        else:
            error_detail = response.json().get("detail", "Query failed")
            raise HTTPException(status_code=response.status_code, detail=error_detail)
            
    except httpx.RequestError as e:
        logger.error(f"Request to RAG service failed: {e}")
        raise HTTPException(status_code=503, detail="RAG service unavailable")
    except Exception as e:
        logger.error(f"Query processing failed: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/collections")
async def list_collections(client: httpx.AsyncClient = Depends(get_http_client)):
    """List available document collections"""
    try:
        response = await client.get(f"{RAG_SERVICE_URL}/collections")
        
        if response.status_code == 200:
            return response.json()
        else:
            raise HTTPException(status_code=response.status_code, detail="Failed to retrieve collections")
            
    except httpx.RequestError as e:
        logger.error(f"Request to RAG service failed: {e}")
        raise HTTPException(status_code=503, detail="RAG service unavailable")
    except Exception as e:
        logger.error(f"Failed to list collections: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@app.delete("/api/collections/{collection_name}")
async def delete_collection(
    collection_name: str,
    client: httpx.AsyncClient = Depends(get_http_client)
):
    """Delete a document collection"""
    try:
        response = await client.delete(f"{RAG_SERVICE_URL}/collections/{collection_name}")
        
        if response.status_code == 200:
            return response.json()
        elif response.status_code == 404:
            raise HTTPException(status_code=404, detail="Collection not found")
        else:
            raise HTTPException(status_code=response.status_code, detail="Failed to delete collection")
            
    except httpx.RequestError as e:
        logger.error(f"Request to RAG service failed: {e}")
        raise HTTPException(status_code=503, detail="RAG service unavailable")
    except Exception as e:
        logger.error(f"Failed to delete collection: {e}")
        raise HTTPException(status_code=500, detail=str(e))

# Error handlers
@app.exception_handler(HTTPException)
async def http_exception_handler(request, exc):
    return JSONResponse(
        status_code=exc.status_code,
        content={"detail": exc.detail, "status_code": exc.status_code}
    )

@app.exception_handler(Exception)
async def general_exception_handler(request, exc):
    logger.error(f"Unexpected error: {exc}")
    return JSONResponse(
        status_code=500,
        content={"detail": "Internal server error", "status_code": 500}
    )

if __name__ == "__main__":
    uvicorn.run(
        "app:app",
        host="0.0.0.0",
        port=8002,
        reload=True,
        log_level="info"
    )
