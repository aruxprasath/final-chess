# FUTECX CHESS V3 — 3D Competitive Chess Arena

**FUTECX CHESS V3** is a full-stack 3D competitive chess web application featuring a complete FIDE chess rule engine, Three.js WebGL 3D board & piece rendering, multi-tier Minimax AI bots, Ranked & Casual online matchmaking, Seasonal Battle Pass, Cosmetics Store, Daily Login Streak & Lucky Spin Wheel, and Firebase Auth + Cloud Firestore persistence.

---

## 1. Environment & Prerequisites

Before deploying to **Google Cloud Run**, ensure you have the following installed and configured:

1. **Google Cloud SDK (`gcloud` CLI)** and **Firebase CLI (`firebase-tools`)** installed locally.
2. Enable the required Google Cloud APIs for your project:

```bash
gcloud config set project YOUR_PROJECT_ID

gcloud services enable \
  run.googleapis.com \
  cloudbuild.googleapis.com \
  secretmanager.googleapis.com \
  firestore.googleapis.com
```

---

## 2. Secret Management Setup (Zero-Hardcoding Hygiene)

All sensitive API keys and runtime secrets are managed through **Google Cloud Secret Manager** and environment variables—never hardcoded in client or server code.

```bash
# Create and populate the secret
gcloud secrets create GEMINI_API_KEY --replication-policy="automatic"
echo -n "YOUR_API_KEY" | gcloud secrets versions add GEMINI_API_KEY --data-file=-

# Optional: Store Firebase Web API Key in Secret Manager
gcloud secrets create FIREBASE_API_KEY --replication-policy="automatic"
echo -n "YOUR_FIREBASE_API_KEY" | gcloud secrets versions add FIREBASE_API_KEY --data-file=-

# Grant the default Cloud Run service account access to read the secret
gcloud secrets add-iam-policy-binding GEMINI_API_KEY \
  --member="serviceAccount:YOUR_PROJECT_NUMBER-compute@developer.gserviceaccount.com" \
  --role="roles/secretmanager.secretAccessor"

gcloud secrets add-iam-policy-binding FIREBASE_API_KEY \
  --member="serviceAccount:YOUR_PROJECT_NUMBER-compute@developer.gserviceaccount.com" \
  --role="roles/secretmanager.secretAccessor"
```

For Python or backend microservices retrieving secrets dynamically via Google Cloud Secret Manager:

```python
from google.cloud import secretmanager

def access_secret(secret_id: str, version_id: str = "latest") -> str:
    client = secretmanager.SecretManagerServiceClient()
    name = f"projects/your-project-id/secrets/{secret_id}/versions/{version_id}"
    response = client.access_secret_version(request={"name": name})
    return response.payload.data.decode("UTF-8")
```

---

## 3. Database Security Configuration (Cloud Firestore)

Provision Cloud Firestore in Native Mode and deploy owner-bound security rules (`firestore.rules`). Zero insecure defaults (`allow read, write: if true;`) are permitted.

### Core User Data Isolation Rules (`firestore.rules`)

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /users/{userId}/interactions/{interactionId} {
      allow read, write: if request.auth != null && request.auth.uid == userId;
    }
    match /users/{userId} {
      allow read: if request.auth != null;
      allow create, update: if request.auth != null && request.auth.uid == userId;
    }
  }
}
```

Deploy rules via the Firebase CLI:

```bash
firebase deploy --only firestore:rules
```

---

## 4. Cloud Run Deployment Flow

Run the application locally on port `3000`:

```bash
npm install
npm run dev
```

Deploy directly from source to **Google Cloud Run**:

```bash
gcloud run deploy futecx-chess-v3 \
  --source . \
  --region us-central1 \
  --platform managed \
  --allow-unauthenticated \
  --port 3000 \
  --set-secrets="GEMINI_API_KEY=GEMINI_API_KEY:latest,FIREBASE_API_KEY=FIREBASE_API_KEY:latest" \
  --set-env-vars="FIREBASE_PROJECT_ID=futecx-chess,FIREBASE_AUTH_DOMAIN=futecx-chess.firebaseapp.com"
```

---

## 5. Required Campaign Verification Labeling

Apply the mandatory resource label to register the Cloud Run service for automated challenge verification:

```bash
gcloud run services update futecx-chess-v3 \
  --update-labels=dev-tutorial=cloud-run-ai-challenge \
  --region=us-central1
```