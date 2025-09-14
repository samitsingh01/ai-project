# rag-service/app.py
from fastapi import FastAPI, HTTPException, UploadFile, File
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Optional
import logging
import os
from services.document_processor import DocumentProcessor
from services.rag_pipeline import RAGPipeline
from config.bedrock_config import BedrockConfig
import uvicorn

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Initialize FastAPI app
app = FastAPI(
    title="Smart Support RAG Service",
    description="Document processing and Q&A service using AWS Bedrock and LangChain",
    version="1.0.0"
)

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Initialize services
bedrock_config = BedrockConfig()
document_processor = DocumentProcessor()
rag_pipeline = RAGPipeline(bedrock_config)

# Pydantic models
class QueryRequest(BaseModel):
    question: str
    collection_name: Optional[str] = "default"

class QueryResponse(BaseModel):
    answer: str
    source_documents: List[dict]
    confidence_score: float

class HealthResponse(BaseModel):
    status: str
    version: str
    services: dict

@app.get("/", response_model=dict)
async def root():
    return {
        "message": "Smart Support RAG Service",
        "version": "1.0.0",
        "status": "running"
    }

@app.get("/health", response_model=HealthResponse)
async def health_check():
    """Health check endpoint"""
    try:
        # Check vector database connection
        vector_status = await rag_pipeline.check_vector_db_health()
        
        # Check Bedrock connection
        bedrock_status = bedrock_config.test_connection()
        
        return HealthResponse(
            status="healthy",
            version="1.0.0",
            services={
                "vector_db": "healthy" if vector_status else "unhealthy",
                "bedrock": "healthy" if bedrock_status else "unhealthy"
            }
        )
    except Exception as e:
        logger.error(f"Health check failed: {e}")
        raise HTTPException(status_code=503, detail="Service unhealthy")

@app.post("/documents/upload")
async def upload_document(
    file: UploadFile = File(...),
    collection_name: str = "default"
):
    """Upload and process a document"""
    try:
        if not file.filename:
            raise HTTPException(status_code=400, detail="No file provided")
        
        # Validate file type
        allowed_types = ['.pdf', '.txt', '.docx']
        if not any(file.filename.lower().endswith(ext) for ext in allowed_types):
            raise HTTPException(
                status_code=400, 
                detail=f"Unsupported file type. Allowed: {allowed_types}"
            )
        
        # Process document
        content = await file.read()
        chunks = document_processor.process_document(content, file.filename)
        
        # Store in vector database
        doc_id = await rag_pipeline.store_document_chunks(
            chunks, 
            file.filename, 
            collection_name
        )
        
        logger.info(f"Document processed successfully: {file.filename}")
        
        return {
            "message": "Document uploaded and processed successfully",
            "document_id": doc_id,
            "filename": file.filename,
            "chunks_created": len(chunks),
            "collection": collection_name
        }
        
    except Exception as e:
        logger.error(f"Document upload failed: {e}")
        raise HTTPException(status_code=500, detail=f"Document processing failed: {str(e)}")

@app.post("/query", response_model=QueryResponse)
async def query_documents(query_request: QueryRequest):
    """Query documents using RAG pipeline"""
    try:
        if not query_request.question.strip():
            raise HTTPException(status_code=400, detail="Question cannot be empty")
        
        # Process query through RAG pipeline
        result = await rag_pipeline.query(
            query_request.question,
            query_request.collection_name
        )
        
        logger.info(f"Query processed: {query_request.question[:50]}...")
        
        return QueryResponse(
            answer=result["answer"],
            source_documents=result["source_documents"],
            confidence_score=result["confidence_score"]
        )
        
    except Exception as e:
        logger.error(f"Query processing failed: {e}")
        raise HTTPException(status_code=500, detail=f"Query processing failed: {str(e)}")

@app.get("/collections")
async def list_collections():
    """List available document collections"""
    try:
        collections = await rag_pipeline.list_collections()
        return {"collections": collections}
    except Exception as e:
        logger.error(f"Failed to list collections: {e}")
        raise HTTPException(status_code=500, detail="Failed to retrieve collections")

@app.delete("/collections/{collection_name}")
async def delete_collection(collection_name: str):
    """Delete a document collection"""
    try:
        success = await rag_pipeline.delete_collection(collection_name)
        if success:
            return {"message": f"Collection '{collection_name}' deleted successfully"}
        else:
            raise HTTPException(status_code=404, detail="Collection not found")
    except Exception as e:
        logger.error(f"Failed to delete collection: {e}")
        raise HTTPException(status_code=500, detail="Failed to delete collection")

if __name__ == "__main__":
    uvicorn.run(
        "app:app",
        host="0.0.0.0",
        port=8001,
        reload=True,
        log_level="info"
    )
