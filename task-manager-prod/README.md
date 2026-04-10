# TaskFlow — Production-Ready Microservices

## Architecture

```
Browser → Nginx (80/443)
           ├── /api/* → API Gateway (:8080)
           │              ├── /api/users/*         → User Service (:3001) → mongo-users
           │              ├── /api/tasks/*         → Task Service (:3002) → mongo-tasks
           │              └── /api/notifications/* → Notification Service (:3003) → mongo-notifications
           │
           └── /*     → Frontend (:80)  [React SPA]

Task Service ──publishes──→ RabbitMQ ──consumes──→ Notification Service
```

## Services

| Service              | Port  | Description                              |
|----------------------|-------|------------------------------------------|
| nginx                | 80/443| Reverse proxy + SSL termination          |
| frontend             | -     | React + Vite SPA (served via nginx)      |
| api-gateway          | 8080  | Rate limiting, auth header injection     |
| user-service         | 3001  | Register, login, JWT auth                |
| task-service         | 3002  | CRUD tasks, publishes to RabbitMQ        |
| notification-service | 3003  | Consumes events, stores notifications    |
| mongo-users          | -     | Isolated MongoDB for users               |
| mongo-tasks          | -     | Isolated MongoDB for tasks               |
| mongo-notifications  | -     | Isolated MongoDB for notifications       |
| rabbitmq             | 15672 | Message broker (management UI on 15672)  |

## Quick Start (Local Dev)

```bash
# 1. Copy and fill env
cp .env.example .env

# 2. Start everything
docker compose up --build

# 3. Open browser
open http://localhost
```

## Production Deploy (VPS / Cloud)

### 1. Get a server
Any Ubuntu 22.04+ VPS (DigitalOcean, Hetzner, AWS EC2, etc.)

### 2. Install Docker
```bash
curl -fsSL https://get.docker.com | sh
sudo usermod -aG docker $USER && newgrp docker
```

### 3. Clone your repo
```bash
git clone <your-repo> taskflow && cd taskflow
```

### 4. Set environment variables
```bash
cp .env.example .env
nano .env   # fill in strong passwords, your domain, etc.
```

### 5. Add SSL certificates
```bash
mkdir -p nginx/certs
# Option A: Let's Encrypt (recommended)
sudo apt install certbot
sudo certbot certonly --standalone -d yourdomain.com
sudo cp /etc/letsencrypt/live/yourdomain.com/fullchain.pem nginx/certs/
sudo cp /etc/letsencrypt/live/yourdomain.com/privkey.pem nginx/certs/

# Option B: Self-signed (dev/testing only)
openssl req -x509 -nodes -days 365 -newkey rsa:2048 \
  -keyout nginx/certs/privkey.pem \
  -out nginx/certs/fullchain.pem \
  -subj "/CN=localhost"
```

### 6. Update nginx.conf domain
```bash
sed -i 's/yourdomain.com/YOUR_ACTUAL_DOMAIN/' nginx/nginx.conf
```

### 7. Deploy
```bash
docker compose up -d --build
docker compose logs -f   # watch logs
```

### 8. Check everything is healthy
```bash
docker compose ps
curl http://localhost/api/health
```

## API Reference

### Auth
| Method | Path                  | Auth | Body                        |
|--------|-----------------------|------|-----------------------------|
| POST   | /api/users/register   | No   | `{name, email, password}`   |
| POST   | /api/users/login      | No   | `{email, password}`         |
| GET    | /api/users/me         | JWT  | -                           |

### Tasks
| Method | Path              | Auth | Body/Query                      |
|--------|-------------------|------|---------------------------------|
| GET    | /api/tasks        | JWT  | `?status=todo&priority=high`    |
| POST   | /api/tasks        | JWT  | `{title, description, priority, dueDate}` |
| PUT    | /api/tasks/:id    | JWT  | `{title, status, priority, ...}`|
| DELETE | /api/tasks/:id    | JWT  | -                               |

### Notifications
| Method | Path                          | Auth |
|--------|-------------------------------|------|
| GET    | /api/notifications/:userId    | JWT  |
| PATCH  | /api/notifications/:id/read   | JWT  |

## Useful Commands

```bash
# View logs for a specific service
docker compose logs -f task-service

# Restart a single service without downtime
docker compose up -d --no-deps --build task-service

# Open MongoDB shell
docker compose exec mongo-tasks mongosh -u admin -p

# Scale a service (stateless services only)
docker compose up -d --scale task-service=3

# Stop everything
docker compose down

# Stop and remove all data (destructive!)
docker compose down -v
```

## What Changed from v1

- **Isolated databases**: Each service has its own MongoDB instance
- **JWT auth**: Register/login flow, tokens expire in 7 days  
- **API Gateway**: Single entry point, rate limiting, CORS
- **Frontend microservice**: React SPA with full task UI
- **Nginx**: Reverse proxy with HTTPS, security headers
- **Health checks**: All services report health, compose waits for them
- **Non-root Docker**: All containers run as unprivileged users
- **Persistent queues**: RabbitMQ queues are durable
- **Notifications stored**: Events saved to MongoDB, queryable via API
- **Task features**: Status, priority, due dates, filtering
