# Stage 1: Export lightweight imgsz=320 YOLOv8n-pose ONNX model (~12.7MB)
FROM python:3.11-slim AS exporter
WORKDIR /export
RUN apt-get update && apt-get install --no-install-recommends -y libgl1 libglib2.0-0 && rm -rf /var/lib/apt/lists/* && \
    pip install --no-cache-dir --index-url https://download.pytorch.org/whl/cpu torch torchvision && \
    pip install --no-cache-dir opencv-python-headless ultralytics onnx onnxslim && \
    python -c "from ultralytics import YOLO; YOLO('yolov8n-pose.pt').export(format='onnx', imgsz=320, opset=12)"

# Stage 2: Slim runtime (<140 MB RAM — safe for Render 512 MB Free Tier)
FROM python:3.11-slim

ENV PYTHONUNBUFFERED=1 \
    PYTHONDONTWRITEBYTECODE=1 \
    OMP_NUM_THREADS=2 \
    MALLOC_ARENA_MAX=2 \
    PORT=8000

RUN apt-get update && apt-get install --no-install-recommends -y \
    libglib2.0-0 \
    curl \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY --from=exporter /export/yolov8n-pose.onnx /app/yolov8n-pose.onnx
COPY . .

EXPOSE 8000

CMD ["sh", "-c", "uvicorn main:app --host 0.0.0.0 --port ${PORT:-8000} --workers 1"]
