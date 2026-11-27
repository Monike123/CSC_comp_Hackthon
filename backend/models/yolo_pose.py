"""YOLOv8n-pose inference wrapper with singleton model loading and confidence gating."""
import base64
import numpy as np
import cv2
from typing import Dict, List, Optional, Tuple, Any
from ultralytics import YOLO

COCO_KEYPOINTS = [
    "nose", "left_eye", "right_eye", "left_ear", "right_ear",
    "left_shoulder", "right_shoulder", "left_elbow", "right_elbow",
    "left_wrist", "right_wrist", "left_hip", "right_hip",
    "left_knee", "right_knee", "left_ankle", "right_ankle"
]

class YOLOPoseEstimator:
    _instance: Optional["YOLOPoseEstimator"] = None
    _model: Optional[YOLO] = None

    def __new__(cls):
        if cls._instance is None:
            cls._instance = super().__new__(cls)
            # Load lightweight YOLOv8n-pose (~6 MB)
            cls._model = YOLO("yolov8n-pose.pt")
        return cls._instance

    @property
    def is_loaded(self) -> bool:
        return self._model is not None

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

    def estimate(
        self,
        image_input: str | np.ndarray,
        min_conf: float = 0.5
    ) -> Dict[str, Any]:
        """
        Run YOLOv8n-pose on frame.
        Returns keypoints list, detected flag, bounding box, and image dimensions.
        """
        if isinstance(image_input, str):
            img = self.decode_base64_image(image_input)
        else:
            img = image_input

        height, width = img.shape[:2]

        # Run inference (verbose=False keeps terminal clean)
        results = self._model(img, verbose=False)
        result = results[0]

        if result.keypoints is None or len(result.keypoints) == 0 or len(result.boxes) == 0:
            return {
                "detected": False,
                "keypoints": [],
                "keypoints_by_id": {},
                "box": [],
                "image_shape": [height, width]
            }

        # Select person with highest detection confidence
        boxes = result.boxes
        best_person_idx = int(np.argmax(boxes.conf.cpu().numpy()))
        box_coords = boxes.xyxy[best_person_idx].cpu().numpy().tolist()

        kpts_data = result.keypoints.data[best_person_idx].cpu().numpy()  # shape (17, 3): x, y, conf

        keypoints_list: List[Dict[str, Any]] = []
        keypoints_by_id: Dict[int, Dict[str, Any]] = {}

        for idx, (x, y, conf) in enumerate(kpts_data):
            conf_val = float(conf)
            name = COCO_KEYPOINTS[idx] if idx < len(COCO_KEYPOINTS) else f"joint_{idx}"
            kpt_dict = {
                "id": idx,
                "name": name,
                "x": float(x),
                "y": float(y),
                "conf": conf_val,
                "visible": conf_val >= min_conf
            }
            keypoints_list.append(kpt_dict)
            keypoints_by_id[idx] = kpt_dict

        return {
            "detected": True,
            "keypoints": keypoints_list,
            "keypoints_by_id": keypoints_by_id,
            "box": box_coords,
            "image_shape": [height, width]
        }


def get_pose_estimator() -> YOLOPoseEstimator:
    return YOLOPoseEstimator()
