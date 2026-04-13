import boto3, uuid
from botocore.client import Config
from botocore.exceptions import ClientError
from config import settings

def _client():
    return boto3.client("s3",
        endpoint_url=f"{'https' if settings.MINIO_SECURE else 'http'}://{settings.MINIO_ENDPOINT}",
        aws_access_key_id=settings.MINIO_ACCESS_KEY,
        aws_secret_access_key=settings.MINIO_SECRET_KEY,
        config=Config(signature_version="s3v4"),
        region_name="us-east-1")

def ensure_bucket():
    c = _client()
    try:
        c.head_bucket(Bucket=settings.MINIO_BUCKET)
    except ClientError:
        c.create_bucket(Bucket=settings.MINIO_BUCKET)

def upload_file(file_bytes: bytes, content_type: str, original_filename: str) -> str:
    ext = original_filename.rsplit(".", 1)[-1].lower() if "." in original_filename else "bin"
    key = f"uploads/{uuid.uuid4()}.{ext}"
    _client().put_object(Bucket=settings.MINIO_BUCKET, Key=key, Body=file_bytes, ContentType=content_type)
    return key

def download_file(storage_key: str) -> bytes:
    return _client().get_object(Bucket=settings.MINIO_BUCKET, Key=storage_key)["Body"].read()

def get_presigned_url(storage_key: str, expires_in: int = 3600) -> str:
    return _client().generate_presigned_url("get_object",
        Params={"Bucket": settings.MINIO_BUCKET, "Key": storage_key}, ExpiresIn=expires_in)

def delete_file(storage_key: str):
    _client().delete_object(Bucket=settings.MINIO_BUCKET, Key=storage_key)
