"""YOLOv8n-pose inference wrapper supporting low-memory ONNX Runtime and PyTorch fallback."""
import base64
from pathlib import Path
from typing import Dict, List, Optional, Any

import cv2
import numpy as np

COCO_KEYPOINTS = [
    "nose", "left_eye", "right_eye", "left_ear", "right_ear",
    "left_shoulder", "right_shoulder", "left_elbow", "right_elbow",
    "left_wrist", "right_wrist", "left_hip", "right_hip",
    "left_knee", "right_knee", "left_ankle", "right_ankle",
]

BACKEND_ROOT = Path(__file__).resolve().parent.parent
ONNX_PATH = BACKEND_ROOT / "yolov8n-pose.onnx"
PT_PATH = BACKEND_ROOT / "yolov8n-pose.pt"
INPUT_SIZE = 320


class YOLOPoseEstimator:
    _instance: Optional["YOLOPoseEstimator"] = None
    _ort_session = None
    _ort_input_name: Optional[str] = None
    _pt_model = None

    def __new__(cls):
        if cls._instance is None:
            cls._instance = super().__new__(cls)
            cls._instance._init_backend()
        return cls._instance

    def _init_backend(self) -> None:
        if ONNX_PATH.exists():
            try:
                import onnxruntime as ort

                opts = ort.SessionOptions()
                opts.intra_op_num_threads = 2
                opts.inter_op_num_threads = 1
                self._ort_session = ort.InferenceSession(
                    str(ONNX_PATH), sess_options=opts, providers=["CPUExecutionProvider"]
                )
                self._ort_input_name = self._ort_session.get_inputs()[0].name
                return
            except Exception as e:
                print(f"ONNXRuntime init warning ({e}); trying ultralytics fallback.")

        from ultralytics import YOLO

        model_ref = str(PT_PATH) if PT_PATH.exists() else "yolov8n-pose.pt"
        self._pt_model = YOLO(model_ref)

    @property
    def is_loaded(self) -> bool:
        return self._ort_session is not None or self._pt_model is not None

    def decode_base64_image(self, base64_str: str) -> np.ndarray:
        """Strip data-URI prefix if present and decode base64 to BGR image."""
        if "," in base64_str:
            base64_str = base64_str.split(",", 1)[1]
        img_bytes = base64.b64decode(base64_str)
        nparr = np.frombuffer(img_bytes, np.uint8)
        img = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
        if img is None:
            raise ValueError("Failed to decode image from base64 string")
        return img

    def _estimate_onnx(self, img: np.ndarray, min_conf: float) -> Dict[str, Any]:
        height, width = img.shape[:2]
        scale = min(INPUT_SIZE / width, INPUT_SIZE / height)
        nw, nh = round(width * scale), round(height * scale)
        pad_x, pad_y = (INPUT_SIZE - nw) / 2.0, (INPUT_SIZE - nh) / 2.0
        top, bottom = int(round(pad_y - 0.1)), int(round(pad_y + 0.1))
        left, right = int(round(pad_x - 0.1)), int(round(pad_x + 0.1))

        resized = cv2.resize(img, (nw, nh), interpolation=cv2.INTER_LINEAR)
        padded = cv2.copyMakeBorder(
            resized, top, bottom, left, right, cv2.BORDER_CONSTANT, value=(114, 114, 114)
        )
        blob = np.ascontiguousarray(padded[:, :, ::-1].transpose(2, 0, 1), dtype=np.float32) / 255.0
        preds = self._ort_session.run(None, {self._ort_input_name: blob[None, ...]})[0][0].T

        valid = preds[preds[:, 4] >= 0.25]
        if len(valid) == 0:
            return {
                "detected": False,
                "keypoints": [],
                "keypoints_by_id": {},
                "box": [],
                "image_shape": [height, width],
            }

        best = valid[int(np.argmax(valid[:, 4]))]
        cx, cy, bw, bh = best[0], best[1], best[2], best[3]
        box_coords = [
            float(max(0.0, (cx - bw / 2.0 - left) / scale)),
            float(max(0.0, (cy - bh / 2.0 - top) / scale)),
            float(min(float(width), (cx + bw / 2.0 - left) / scale)),
            float(min(float(height), (cy + bh / 2.0 - top) / scale)),
        ]

        raw_kpts = best[5:].reshape(17, 3)
        keypoints_list: List[Dict[str, Any]] = []
        keypoints_by_id: Dict[int, Dict[str, Any]] = {}
        for idx, (kx, ky, conf) in enumerate(raw_kpts):
            x_orig = float(np.clip((kx - left) / scale, 0.0, float(width)))
            y_orig = float(np.clip((ky - top) / scale, 0.0, float(height)))
            conf_val = float(conf)
            kpt_dict = {
                "id": idx,
                "name": COCO_KEYPOINTS[idx],
                "x": x_orig,
                "y": y_orig,
                "conf": conf_val,
                "visible": conf_val >= min_conf,
            }
            keypoints_list.append(kpt_dict)
            keypoints_by_id[idx] = kpt_dict

        return {
            "detected": True,
            "keypoints": keypoints_list,
            "keypoints_by_id": keypoints_by_id,
            "box": box_coords,
            "image_shape": [height, width],
        }

    def estimate(self, image_input: str | np.ndarray, min_conf: float = 0.5) -> Dict[str, Any]:
        """Run YOLOv8n-pose on frame via ONNX Runtime (preferred) or ultralytics fallback."""
        img = self.decode_base64_image(image_input) if isinstance(image_input, str) else image_input

        if self._ort_session is not None:
            return self._estimate_onnx(img, min_conf=min_conf)

        height, width = img.shape[:2]
        results = self._pt_model(img, imgsz=INPUT_SIZE, verbose=False)
        result = results[0]

        if result.keypoints is None or len(result.keypoints) == 0 or len(result.boxes) == 0:
            return {
                "detected": False,
                "keypoints": [],
                "keypoints_by_id": {},
                "box": [],
                "image_shape": [height, width],
            }

        boxes = result.boxes
        best_person_idx = int(np.argmax(boxes.conf.cpu().numpy()))
        box_coords = boxes.xyxy[best_person_idx].cpu().numpy().tolist()
        kpts_data = result.keypoints.data[best_person_idx].cpu().numpy()

        keypoints_list: List[Dict[str, Any]] = []
        keypoints_by_id: Dict[int, Dict[str, Any]] = {}
        for idx, (x, y, conf) in enumerate(kpts_data):
            conf_val = float(conf)
            kpt_dict = {
                "id": idx,
                "name": COCO_KEYPOINTS[idx] if idx < len(COCO_KEYPOINTS) else f"joint_{idx}",
                "x": float(x),
                "y": float(y),
                "conf": conf_val,
                "visible": conf_val >= min_conf,
            }
            keypoints_list.append(kpt_dict)
            keypoints_by_id[idx] = kpt_dict

        return {
            "detected": True,
            "keypoints": keypoints_list,
            "keypoints_by_id": keypoints_by_id,
            "box": box_coords,
            "image_shape": [height, width],
        }


def get_pose_estimator() -> YOLOPoseEstimator:
    return YOLOPoseEstimator()
