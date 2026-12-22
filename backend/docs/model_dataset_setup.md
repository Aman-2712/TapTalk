# ISL Model & Dataset Setup

## Current Status

**The ISL recognition models are not yet trained.**

The backend explicitly reports `MODEL_NOT_CONFIGURED` when model weights are absent.
It never returns fabricated recognition predictions.

## What You Need

Three trained PyTorch models with specific checkpoint formats:

### 1. Static Sign Classifier (`ISL_STATIC_MODEL_PATH`)

- **Task:** Classify a single-frame spatial feature vector into an ISL sign category
- **Input:** 166-dimensional feature vector (normalised hand landmarks + joint angles for both hands)
- **Architecture:** MLP with configurable hidden layers
- **Checkpoint format:**
  ```python
  {
    "version": "1.0",
    "architecture": "mlp",
    "input_dim": 166,
    "num_classes": N,
    "class_labels": ["SIGN_ID_1", "SIGN_ID_2", ...],
    "state_dict": model.state_dict(),
  }
  ```

### 2. Dynamic Gesture Recognizer (`ISL_DYNAMIC_MODEL_PATH`)

- **Task:** Classify a temporal feature sequence into an ISL gesture
- **Input:** (T=30, 332) tensor — spatial features + velocity
- **Architecture:** LSTM with configurable hidden size
- **Checkpoint format:**
  ```python
  {
    "version": "1.0",
    "architecture": "lstm",
    "input_dim": 332,
    "hidden_dim": 256,
    "num_layers": 2,
    "num_classes": N,
    "class_labels": ["SIGN_ID_1", ...],
    "state_dict": model.state_dict(),
  }
  ```

### 3. Sequence Recognizer (`ISL_SEQUENCE_MODEL_PATH`)

- **Task:** Continuous sequence recognition over longer windows
- Same checkpoint format as dynamic recognizer, with `"architecture": "lstm"`

## Datasets

No ISL dataset with these exact feature contracts has been sourced and verified yet.

**Recommended starting points:**
- [INCLUDE dataset](https://zenodo.org/record/4010759) — ISL word-level recognition
- [OpenHands ISL benchmark](https://github.com/AI4Bharat/OpenHands) (AI4Bharat)
- [ISLRTC resources](https://www.islrtc.nic.in/) — official Indian Sign Language Research & Training Centre

**Before using any dataset:**
1. Verify the license permits your use case
2. Confirm annotations were created or verified by ISL experts
3. Document the dataset source in `model_registry` with `dataset_info`

## Training Pipeline

Training scripts are **not yet implemented**. The pipeline interfaces are:

```
backend/app/expert_system_01/static_classifier.py   # _build_model_from_checkpoint()
backend/app/expert_system_01/dynamic_recognizer.py  # _build_dynamic_model()
```

Add training scripts to `backend/training/` following the checkpoint format contracts above.

## Evaluation Requirements

A model **must not** be marked `is_active=True` in `model_registry` until:

1. Training accuracy ≥ 90% on held-out test set (word-level, known vocabulary)
2. Confusion matrix reviewed by ISL expert
3. Confidence calibration verified (actual accuracy ≈ predicted confidence)
4. `accuracy_score` and `evaluated_at` populated in `model_registry`

## Configuration

Once trained weights are available:

```bash
# .env
ISL_STATIC_MODEL_PATH=/path/to/static_classifier_v1.pt
ISL_DYNAMIC_MODEL_PATH=/path/to/dynamic_recognizer_v1.pt
ISL_SEQUENCE_MODEL_PATH=/path/to/sequence_recognizer_v1.pt
```

Restart the backend — it loads models at startup and reports status at `/api/v1/health/models`.
