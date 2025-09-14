# rag-service/config/bedrock_config.py
import boto3
import os
import logging
from typing import Optional

logger = logging.getLogger(__name__)

class BedrockConfig:
    """Configuration and client management for AWS Bedrock"""
    
    def __init__(self):
        self.region = os.getenv('AWS_REGION', 'us-east-1')
        self.model_id = os.getenv('BEDROCK_MODEL_ID', 'anthropic.claude-v2')
        self._client = None
        
        # Initialize the Bedrock client
        self._initialize_client()
    
    def _initialize_client(self):
        """Initialize the Bedrock runtime client"""
        try:
            self._client = boto3.client(
                'bedrock-runtime',
                region_name=self.region,
                aws_access_key_id=os.getenv('AWS_ACCESS_KEY_ID'),
                aws_secret_access_key=os.getenv('AWS_SECRET_ACCESS_KEY')
            )
            logger.info(f"Bedrock client initialized for region: {self.region}")
        except Exception as e:
            logger.error(f"Failed to initialize Bedrock client: {e}")
            raise
    
    @property
    def client(self):
        """Get the Bedrock runtime client"""
        if self._client is None:
            self._initialize_client()
        return self._client
    
    def test_connection(self) -> bool:
        """Test the connection to Bedrock"""
        try:
            # Try to list foundation models to test connection
            bedrock_client = boto3.client(
                'bedrock',
                region_name=self.region,
                aws_access_key_id=os.getenv('AWS_ACCESS_KEY_ID'),
                aws_secret_access_key=os.getenv('AWS_SECRET_ACCESS_KEY')
            )
            bedrock_client.list_foundation_models()
            logger.info("Bedrock connection test successful")
            return True
        except Exception as e:
            logger.error(f"Bedrock connection test failed: {e}")
            return False
    
    def get_model_params(self) -> dict:
        """Get default model parameters"""
        return {
            "max_tokens_to_sample": 2048,
            "temperature": 0.1,
            "top_p": 0.9,
            "top_k": 250,
            "stop_sequences": ["\n\nHuman:"]
        }
