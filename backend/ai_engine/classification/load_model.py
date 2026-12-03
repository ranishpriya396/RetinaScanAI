import torch
import timm

device = torch.device("cpu")


def load_model():

    model = timm.create_model(
        "efficientnet_b3",
        pretrained=False,
        num_classes=5
    )

    model.load_state_dict(
        torch.load(
            "models/drishti_best_model.pth",
            map_location=device
        )
    )

    model.eval()

    return model