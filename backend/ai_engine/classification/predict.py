import torch
import numpy as np

from PIL import Image

from torchvision import transforms

from ai_engine.classification.load_model import (
    load_model
)

from ai_engine.classification.constants import (
    DR_CLASSES
)

from ai_engine.referral.referral import (
    get_referral
)

model = load_model()

transform = transforms.Compose([

    transforms.Resize(
        (300, 300)
    ),

    transforms.ToTensor()
])


def predict_retina(
    image_path
):

    image = Image.open(
        image_path
    ).convert("RGB")

    image = transform(
        image
    )

    image = image.unsqueeze(0)

    with torch.no_grad():

        outputs = model(
            image
        )

        probabilities = (
            torch.softmax(
                outputs,
                dim=1
            )
        )

    confidence, prediction = (
        torch.max(
            probabilities,
            dim=1
        )
    )

    grade_id = prediction.item()

    return {

        "grade_id":
        grade_id,

        "grade":
        DR_CLASSES[
            grade_id
        ],

        "confidence":
        round(
            confidence.item()
            * 100,
            2
        ),

        "referral":
        get_referral(
            grade_id
        )
    }
