# 🤖 Chatbot Integration API (Qiscus x WABA)

Backend service for integrating WhatsApp Business API (WABA) with Qiscus Chatbot to enable interactive messaging and automated conversation flows.

---

## 📖 Description

This API bridges **Qiscus Chatbot** and **WhatsApp Business API (WABA)**, enabling interactive messages, structured WhatsApp flows, and real-time communication between users and backend systems.

---

## 🚀 Features

* 💬 Interactive Message Integration (WABA Chatbot)
* 🔄 WhatsApp Flow Automation (WA Flow)
* 🔗 Qiscus Chatbot Integration
* 📊 Real-time message processing
* 📝 Logging system (MongoDB)
* ⚡ Redis caching for performance
* ☁️ Media storage using AWS S3

---

## 🛠️ Tech Stack

* NestJS
* PostgreSQL
* MongoDB
* Redis
* AWS S3

---

## ⚙️ Installation

```bash
git clone <your-repo-url>
cd chatbot-integration-api
npm install
```

---

## ▶️ Running the App

```bash
# development
npm run start:dev

# production
npm run build
npm run start:prod
```

---

## 🔑 Environment Variables

Create a `.env` file based on the following configuration:

```env
# GENERAL
APP_PORT=5004
NODE_ENV=development
APP_VERSION=0.1
NAME_PROGRAM=
PROGRAM_ID=
KEYWORD=
DOMAIN_APP=
API_USER=
API_KEY=
VALIDATION_SERVICE_URL=

# QISCUS
QISCUS_WA_GATEWAY_NUMBER=
QISCUS_APP_ID=
QISCUS_SECRET_KEY=
QISCUS_CHANNEL_ID=
QISCUS_TOKEN_UPLOAD=

QISCUS_TEMPLATE_NAMESPACE=
QISCUS_TEMPLATE_NAME_APPROVED_WA=
QISCUS_TEMPLATE_NAME_REJECT_WA=

QISCUS_SEND_MESSAGE_URL=
QISCUS_UPLOAD_URL=

# DATABASE (PostgreSQL)
DB_PROJECT_HOST=
DB_PROJECT_USER=
DB_PROJECT_PORT=
DB_PROJECT_PASS=
DB_PROJECT_NAME=

# LOGGING (MongoDB)
DB_LOGS_URI=

# AWS S3
AWS_BUCKET_NAME=
AWS_BUCKET_REGION=
AWS_BUCKET_URL=
AWS_ACCESS_KEY=
AWS_SECRET_ACCESS_KEY=
```

---

## 📌 Main Responsibilities

* Handle incoming/outgoing WhatsApp messages via webhook
* Process interactive message payloads
* Integrate chatbot responses via Qiscus
* Store logs and message history
* Manage media uploads to S3
* Improve performance using Redis caching

---

## 🔄 Message Flow

```
User (WhatsApp)
      ↓
WABA Webhook
      ↓
Chatbot Integration API
      ↓
Qiscus Chatbot
      ↓
Response → User
```

---

## 📂 Project Structure

```
src/
├── modules/
│   ├── chatbot/
│   ├── webhook/
│   ├── message/
│   ├── flow/
├── common/
├── config/
└── main.ts
```

---

## 📄 License

MIT License
