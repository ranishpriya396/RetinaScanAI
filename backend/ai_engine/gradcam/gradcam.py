import os

import cv2
import numpy as np
import torch
from PIL import Image
from pytorch_grad_cam import GradCAM
from pytorch_grad_cam.utils.image import show_cam_on_image
from torchvision import transforms

from ai_engine.classification.load_model import load_model

OUTPUT_DIR = "generated_heatmaps"
os.makedirs(OUTPUT_DIR, exist_ok=True)

# SAME preprocessing as training and predict.py (resize 300 + ToTensor, no normalisation)
transform = transforms.Compose([
    transforms.Resize((300, 300)),
    transforms.ToTensor(),
])

model = load_model()
model.eval()

DISPLAY_SIZE = 600  # heatmap image is saved at this size


def generate_gradcam(image_path):
    image = Image.open(image_path).convert("RGB")

    # background picture for the overlay, same size as the heatmap
    display = np.array(image.resize((DISPLAY_SIZE, DISPLAY_SIZE))) / 255.0
    display = display.astype(np.float32)

    input_tensor = transform(image).unsqueeze(0)

    target_layer = model.blocks[-1]
    cam = GradCAM(model=model, target_layers=[target_layer])

    try:
        # targets=None -> explain the class the model predicts
        grayscale_cam = cam(input_tensor=input_tensor, targets=None)[0, :]
    finally:
        # remove hooks so repeated calls do not pile up
        try:
            cam.activations_and_grads.release()
        except Exception:
            pass

    grayscale_cam = cv2.resize(grayscale_cam, (DISPLAY_SIZE, DISPLAY_SIZE))
    visualization = show_cam_on_image(display, grayscale_cam, use_rgb=True)

    output_path = os.path.join(OUTPUT_DIR, "heatmap.png")
    cv2.imwrite(output_path, cv2.cvtColor(visualization, cv2.COLOR_RGB2BGR))

    return output_path.replace("\\", "/")
