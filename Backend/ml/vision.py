import numpy as np
import torch
import torch.nn.functional as F
from PIL import Image
from transformers import AutoModel, AutoProcessor


class VisualEmbedder:
    def __init__(self, model_id: str = "google/siglip-base-patch16-224", device: str | None = None):
        if device is None:
            self.device = "cuda" if torch.cuda.is_available() else "cpu"
        else:
            self.device = device

        self.processor = AutoProcessor.from_pretrained(model_id)
        self.model = AutoModel.from_pretrained(model_id).to(self.device)
        self.model.eval()

    def encode_frames(
        self,
        frames: list[tuple[float, str]],
        batch_size: int = 32,
    ) -> list[tuple[float, str, np.ndarray]]:

        results = []

        for i in range(0, len(frames), batch_size):
            batch = frames[i : i + batch_size]

            # Load images in the current batch
            images = []
            for _, path in batch:
                with Image.open(path) as img:
                    images.append(img.convert("RGB"))
            inputs = self.processor(images=images, return_tensors="pt").to(self.device)

            with torch.inference_mode():
                features = self.model.get_image_features(**inputs)
                if hasattr(features, "pooler_output"):
                    features = features.pooler_output
                features = F.normalize(features, p=2, dim=-1)

            embeddings = features.cpu().numpy()

            for (timestamp_sec, path), emb in zip(batch, embeddings):
                results.append((timestamp_sec, path, emb))

        return results

    def encode_text(self, query: str) -> np.ndarray:

        inputs = self.processor(
            text=[query],
            padding="max_length",
            truncation=True,
            return_tensors="pt",
        ).to(self.device)

        with torch.inference_mode():
            features = self.model.get_text_features(**inputs)
            if hasattr(features, "pooler_output"):
                features = features.pooler_output
            features = F.normalize(features, p=2, dim=-1)

        return features[0].cpu().numpy()