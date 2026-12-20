"""TensorFlow / Keras Plant Disease Classification training pipeline (MobileNetV2 transfer learning).

This script trains a real deep learning model on a labeled leaf-image dataset
structured in class subdirectories (such as the PlantVillage dataset):

    dataset/
      healthy/
        img1.jpg
      early_blight/
        img2.jpg
      ...

Prerequisites:
    - Python 3.9–3.12 virtual environment with TensorFlow installed:
      pip install -r backend/requirements-optional.txt
    - Download PlantVillage or a subset organized by class folder.

Usage:
    python -m app.ml.train_disease_model --data-dir /path/to/plantvillage/color --epochs 10
"""

from __future__ import annotations

import argparse
import json
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent
ARTIFACTS_DIR = BASE_DIR / "artifacts"
DEFAULT_MODEL_OUT = ARTIFACTS_DIR / "plant_disease_model.keras"
DEFAULT_LABELS_OUT = ARTIFACTS_DIR / "plant_disease_labels.json"


def build_and_train(data_dir: str, epochs: int = 10, batch_size: int = 32, img_size: int = 224) -> None:
    try:
        import tensorflow as tf
        from tensorflow import keras
        from tensorflow.keras import layers
    except ImportError as exc:
        raise SystemExit(
            "TensorFlow is not installed in this Python environment. "
            "Use Python 3.10–3.12 and run: pip install tensorflow>=2.16.1"
        ) from exc

    dataset_path = Path(data_dir)
    if not dataset_path.exists():
        raise FileNotFoundError(f"Dataset directory not found: {dataset_path}")

    ARTIFACTS_DIR.mkdir(parents=True, exist_ok=True)

    train_ds = keras.utils.image_dataset_from_directory(
        dataset_path,
        validation_split=0.2,
        subset="training",
        seed=42,
        image_size=(img_size, img_size),
        batch_size=batch_size,
    )
    val_ds = keras.utils.image_dataset_from_directory(
        dataset_path,
        validation_split=0.2,
        subset="validation",
        seed=42,
        image_size=(img_size, img_size),
        batch_size=batch_size,
    )

    class_names = train_ds.class_names
    print(f"Detected {len(class_names)} classes: {class_names}")

    autotune = tf.data.AUTOTUNE
    train_ds = train_ds.cache().shuffle(500).prefetch(buffer_size=autotune)
    val_ds = val_ds.cache().prefetch(buffer_size=autotune)

    data_augmentation = keras.Sequential(
        [
            layers.RandomFlip("horizontal"),
            layers.RandomRotation(0.15),
            layers.RandomZoom(0.1),
        ]
    )

    base_model = keras.applications.MobileNetV2(
        input_shape=(img_size, img_size, 3),
        include_top=False,
        weights="imagenet",
    )
    base_model.trainable = False

    inputs = keras.Input(shape=(img_size, img_size, 3))
    x = data_augmentation(inputs)
    x = keras.applications.mobilenet_v2.preprocess_input(x)
    x = base_model(x, training=False)
    x = layers.GlobalAveragePooling2D()(x)
    x = layers.Dropout(0.25)(x)
    outputs = layers.Dense(len(class_names), activation="softmax")(x)

    model = keras.Model(inputs, outputs)
    model.compile(
        optimizer=keras.optimizers.Adam(learning_rate=1e-3),
        loss="sparse_categorical_crossentropy",
        metrics=["accuracy"],
    )

    callbacks = [
        keras.callbacks.EarlyStopping(monitor="val_accuracy", patience=3, restore_best_weights=True),
        keras.callbacks.ModelCheckpoint(DEFAULT_MODEL_OUT, monitor="val_accuracy", save_best_only=True),
    ]

    model.fit(train_ds, validation_data=val_ds, epochs=epochs, callbacks=callbacks)

    loss, acc = model.evaluate(val_ds)
    print(f"Validation Accuracy: {acc * 100:.2f}% | Validation Loss: {loss:.4f}")

    model.save(DEFAULT_MODEL_OUT)
    with DEFAULT_LABELS_OUT.open("w", encoding="utf-8") as f:
        json.dump(
            {
                "classes": class_names,
                "img_size": img_size,
                "validation_accuracy": round(float(acc), 4),
                "architecture": "MobileNetV2 Transfer Learning (Keras/TensorFlow)",
            },
            f,
            indent=2,
        )

    print(f"Saved model to {DEFAULT_MODEL_OUT}")
    print(f"Saved labels to {DEFAULT_LABELS_OUT}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Train Smart Crop AI plant disease classifier")
    parser.add_argument("--data-dir", required=True, help="Path to class-organized leaf image directory")
    parser.add_argument("--epochs", type=int, default=10)
    parser.add_argument("--batch-size", type=int, default=32)
    parser.add_argument("--img-size", type=int, default=224)
    args = parser.parse_args()
    build_and_train(args.data_dir, args.epochs, args.batch_size, args.img_size)
