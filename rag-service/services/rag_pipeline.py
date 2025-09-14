# rag-service/services/rag_pipeline.py
import json
import logging
import os
from typing import List, Dict, Any
from langchain.embeddings import HuggingFaceEmbeddings
from langchain.vectorstores import Chroma
from langchain.schema import Document
from langchain.llms.bedrock import Bedrock
from langchain.chains import RetrievalQA
from langchain.prompts import PromptTemplate
import chromadb
import httpx
import uuid

logger = logging.getLogger(__name__)

class RAGPipeline:
    """RAG pipeline using LangChain, ChromaDB, and AWS Bedrock"""
    
    def __init__(self, bedrock_config):
        self.bedrock_config = bedrock_config
        self.chroma_url = os.getenv('CHROMA_URL', 'http://vector-db:8000')
        
        # Initialize embeddings
        self.embeddings = HuggingFaceEmbeddings(
            model_name="sentence-transformers/all-MiniLM-L6-v2",
            model_kwargs={'device': 'cpu'},
            encode_kwargs={'normalize_embeddings': True}
        )
        
        # Initialize Chroma client
        self.chroma_client = chromadb.HttpClient(
            host=self.chroma_url.split('://')[1].split(':')[0],
            port=int(self.chroma_url.split(':')[-1])
        )
        
        # Initialize Bedrock LLM
        self._initialize_llm()
        
        # Initialize QA chain
        self._initialize_qa_chain()
    
    def _initialize_llm(self):
        """Initialize Bedrock LLM"""
        try:
            self.llm = Bedrock(
                client=self.bedrock_config.client,
                model_id=self.bedrock_config.model_id,
                model_kwargs=self.bedrock_config.get_model_params(),
                region_name=self.bedrock_config.region
            )
            logger.info("Bedrock LLM initialized successfully")
        except Exception as e:
            logger.error(f"Failed to initialize Bedrock LLM: {e}")
            raise
    
    def _initialize_qa_chain(self):
        """Initialize QA chain with custom prompt"""
        self.qa_prompt = PromptTemplate(
            template="""Use the following pieces of context to answer the human's question. 
            If you don't know the answer based on the context, just say that you don't know, 
            don't try to make up an answer.

            Context: {context}

            Human: {question}

            Assistant: I'll help you answer that question based on the provided context.""",
            input_variables=["context", "question"]
        )
    
    async def check_vector_db_health(self) -> bool:
        """Check if vector database is healthy"""
        try:
            async with httpx.AsyncClient() as client:
                response = await client.get(f"{self.chroma_url}/api/v1/heartbeat")
                return response.status_code == 200
        except Exception as e:
            logger.error(f"Vector DB health check failed: {e}")
            return False
    
    async def store_document_chunks(self, chunks: List[Document], filename: str, collection_name: str = "default") -> str:
        """Store document chunks in vector database"""
        try:
            # Get or create collection
            try:
                collection = self.chroma_client.get_collection(collection_name)
            except:
                collection = self.chroma_client.create_collection(
                    name=collection_name,
                    metadata={"description": f"Documents for {collection_name}"}
                )
            
            # Prepare documents for storage
            texts = [chunk.page_content for chunk in chunks]
            metadatas = [chunk.metadata for chunk in chunks]
            
            # Generate unique IDs
            doc_id = str(uuid.uuid4())
            ids = [f"{doc_id}_{i}" for i in range(len(chunks))]
            
            # Add documents to collection
            collection.add(
                documents=texts,
                metadatas=metadatas,
                ids=ids
            )
            
            logger.info(f"Stored {len(chunks)} chunks for {filename} in collection {collection_name}")
            return doc_id
            
        except Exception as e:
            logger.error(f"Failed to store document chunks: {e}")
            raise
    
    async def query(self, question: str, collection_name: str = "default") -> Dict[str, Any]:
        """Query documents using RAG pipeline"""
        try:
            # Get collection
            collection = self.chroma_client.get_collection(collection_name)
            
            # Search for relevant documents
            results = collection.query(
                query_texts=[question],
                n_results=5,
                include=['documents', 'metadatas', 'distances']
            )
            
            if not results['documents'][0]:
                return {
                    "answer": "I don't have any relevant information to answer your question. Please upload some documents first.",
                    "source_documents": [],
                    "confidence_score": 0.0
                }
            
            # Prepare context from retrieved documents
            context = "\n\n".join(results['documents'][0])
            
            # Create LangChain vector store wrapper
            vectorstore = Chroma(
                client=self.chroma_client,
                collection_name=collection_name,
                embedding_function=self.embeddings
            )
            
            # Create QA chain
            qa_chain = RetrievalQA.from_chain_type(
                llm=self.llm,
                chain_type="stuff",
                retriever=vectorstore.as_retriever(search_kwargs={"k": 5}),
                chain_type_kwargs={"prompt": self.qa_prompt},
                return_source_documents=True
            )
            
            # Get answer
            result = qa_chain({"query": question})
            
            # Calculate confidence score based on distances
            avg_distance = sum(results['distances'][0]) / len(results['distances'][0])
            confidence_score = max(0.0, min(1.0, 1.0 - avg_distance))
            
            # Format source documents
            source_docs = []
            for i, (doc, metadata) in enumerate(zip(results['documents'][0], results['metadatas'][0])):
                source_docs.append({
                    "content": doc[:200] + "..." if len(doc) > 200 else doc,
                    "filename": metadata.get("filename", "unknown"),
                    "chunk_id": metadata.get("chunk_id", i),
                    "relevance_score": 1.0 - results['distances'][0][i]
                })
            
            return {
                "answer": result["result"],
                "source_documents": source_docs,
                "confidence_score": round(confidence_score, 2)
            }
            
        except Exception as e:
            logger.error(f"Query processing failed: {e}")
            raise
    
    async def list_collections(self) -> List[str]:
        """List all available collections"""
        try:
            collections = self.chroma_client.list_collections()
            return [col.name for col in collections]
        except Exception as e:
            logger.error(f"Failed to list collections: {e}")
            return []
    
    async def delete_collection(self, collection_name: str) -> bool:
        """Delete a collection"""
        try:
            self.chroma_client.delete_collection(collection_name)
            logger.info(f"Collection {collection_name} deleted successfully")
            return True
        except Exception as e:
            logger.error(f"Failed to delete collection {collection_name}: {e}")
            return False
