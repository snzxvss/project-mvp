# CI/CD Pipeline

## Estrategia

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                            GITHUB FLOW                                       │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                              │
│   feature/xxx ──┬── PR ──┬── Tests ──┬── Review ──┬── Merge ──► main        │
│                 │        │           │            │                          │
│                 │        ▼           │            │                          │
│                 │   ┌─────────┐      │            │                          │
│                 │   │ CI Jobs │      │            │                          │
│                 │   │ - Build │      │            │                          │
│                 │   │ - Test  │      │            │                          │
│                 │   │ - Lint  │      │            │                          │
│                 │   └─────────┘      │            │                          │
│                 │                    │            │                          │
│                 └────────────────────┴────────────┘                          │
│                                                                              │
│   main ────────────────────────────────────────────────► Deploy Staging     │
│                                                                              │
│   tag v1.x.x ──────────────────────────────────────────► Deploy Production  │
│                                                                              │
└─────────────────────────────────────────────────────────────────────────────┘
```

---

## Ambientes

| Ambiente | Branch/Trigger | URL | Propósito |
|----------|---------------|-----|-----------|
| **Development** | Local | localhost | Desarrollo |
| **Staging** | `main` | staging.mvp.com | QA, demos |
| **Production** | `tag v*` | app.mvp.com | Usuarios finales |

---

## GitHub Actions Workflows

### Estructura

```
.github/
├── workflows/
│   ├── ci.yml              # Tests en cada PR
│   ├── deploy-staging.yml  # Deploy a staging
│   ├── deploy-prod.yml     # Deploy a producción
│   └── security.yml        # Escaneo de seguridad
└── CODEOWNERS
```

---

### CI - Pull Requests

```yaml
# .github/workflows/ci.yml
name: CI

on:
  pull_request:
    branches: [main]
  push:
    branches: [main]

env:
  DOTNET_VERSION: '8.0.x'
  NODE_VERSION: '20.x'

jobs:
  # ══════════════════════════════════════════════════════════════
  # Backend .NET
  # ══════════════════════════════════════════════════════════════
  backend-build:
    name: Backend Build & Test
    runs-on: ubuntu-latest

    services:
      sqlserver:
        image: mcr.microsoft.com/mssql/server:2022-latest
        env:
          ACCEPT_EULA: Y
          SA_PASSWORD: TestPassword123!
        ports:
          - 1433:1433
        options: >-
          --health-cmd "/opt/mssql-tools/bin/sqlcmd -S localhost -U sa -P TestPassword123! -Q 'SELECT 1'"
          --health-interval 10s
          --health-timeout 5s
          --health-retries 5

      redis:
        image: redis:7-alpine
        ports:
          - 6379:6379

    steps:
      - uses: actions/checkout@v4

      - name: Setup .NET
        uses: actions/setup-dotnet@v4
        with:
          dotnet-version: ${{ env.DOTNET_VERSION }}

      - name: Restore dependencies
        run: dotnet restore

      - name: Build
        run: dotnet build --no-restore --configuration Release

      - name: Run Unit Tests
        run: |
          dotnet test tests/MVP.Core.Tests \
            --no-build \
            --configuration Release \
            --logger "trx;LogFileName=unit-tests.trx" \
            --collect:"XPlat Code Coverage"

      - name: Run Integration Tests
        run: |
          dotnet test tests/MVP.API.Tests \
            --no-build \
            --configuration Release \
            --logger "trx;LogFileName=integration-tests.trx" \
            --collect:"XPlat Code Coverage"
        env:
          ConnectionStrings__Default: "Server=localhost;Database=MVP_Test;User=sa;Password=TestPassword123!;TrustServerCertificate=true"
          Redis__Connection: "localhost:6379"

      - name: Upload Test Results
        uses: actions/upload-artifact@v4
        if: always()
        with:
          name: test-results-backend
          path: '**/TestResults/*.trx'

      - name: Upload Coverage
        uses: codecov/codecov-action@v4
        with:
          files: '**/coverage.cobertura.xml'
          flags: backend
          fail_ci_if_error: false

  # ══════════════════════════════════════════════════════════════
  # Frontend React
  # ══════════════════════════════════════════════════════════════
  frontend-build:
    name: Frontend Build & Test
    runs-on: ubuntu-latest

    defaults:
      run:
        working-directory: src/web

    steps:
      - uses: actions/checkout@v4

      - name: Setup Node.js
        uses: actions/setup-node@v4
        with:
          node-version: ${{ env.NODE_VERSION }}
          cache: 'npm'
          cache-dependency-path: src/web/package-lock.json

      - name: Install dependencies
        run: npm ci

      - name: Lint
        run: npm run lint

      - name: Type Check
        run: npm run type-check

      - name: Run Tests
        run: npm run test:coverage

      - name: Build
        run: npm run build

      - name: Upload Coverage
        uses: codecov/codecov-action@v4
        with:
          files: src/web/coverage/lcov.info
          flags: frontend

      - name: Upload Build Artifact
        uses: actions/upload-artifact@v4
        with:
          name: frontend-build
          path: src/web/dist

  # ══════════════════════════════════════════════════════════════
  # MCP Server
  # ══════════════════════════════════════════════════════════════
  mcp-build:
    name: MCP Server Build & Test
    runs-on: ubuntu-latest

    defaults:
      run:
        working-directory: src/mcp

    steps:
      - uses: actions/checkout@v4

      - name: Setup Node.js
        uses: actions/setup-node@v4
        with:
          node-version: ${{ env.NODE_VERSION }}
          cache: 'npm'
          cache-dependency-path: src/mcp/package-lock.json

      - name: Install dependencies
        run: npm ci

      - name: Lint
        run: npm run lint

      - name: Type Check
        run: npm run type-check

      - name: Run Tests
        run: npm test -- --coverage

      - name: Build
        run: npm run build

  # ══════════════════════════════════════════════════════════════
  # WhatsApp Service
  # ══════════════════════════════════════════════════════════════
  whatsapp-build:
    name: WhatsApp Service Build & Test
    runs-on: ubuntu-latest

    defaults:
      run:
        working-directory: src/whatsapp

    steps:
      - uses: actions/checkout@v4

      - name: Setup Node.js
        uses: actions/setup-node@v4
        with:
          node-version: ${{ env.NODE_VERSION }}
          cache: 'npm'
          cache-dependency-path: src/whatsapp/package-lock.json

      - name: Install dependencies
        run: npm ci

      - name: Lint
        run: npm run lint

      - name: Run Tests
        run: npm test -- --coverage

      - name: Build
        run: npm run build

  # ══════════════════════════════════════════════════════════════
  # E2E Tests (solo en main)
  # ══════════════════════════════════════════════════════════════
  e2e-tests:
    name: E2E Tests
    runs-on: ubuntu-latest
    needs: [backend-build, frontend-build]
    if: github.ref == 'refs/heads/main'

    services:
      sqlserver:
        image: mcr.microsoft.com/mssql/server:2022-latest
        env:
          ACCEPT_EULA: Y
          SA_PASSWORD: TestPassword123!
        ports:
          - 1433:1433

      redis:
        image: redis:7-alpine
        ports:
          - 6379:6379

    steps:
      - uses: actions/checkout@v4

      - name: Setup .NET
        uses: actions/setup-dotnet@v4
        with:
          dotnet-version: ${{ env.DOTNET_VERSION }}

      - name: Setup Node.js
        uses: actions/setup-node@v4
        with:
          node-version: ${{ env.NODE_VERSION }}

      - name: Start Backend
        run: |
          dotnet run --project src/api/MVP.API &
          sleep 30
        env:
          ConnectionStrings__Default: "Server=localhost;Database=MVP_E2E;User=sa;Password=TestPassword123!;TrustServerCertificate=true"
          Redis__Connection: "localhost:6379"
          ASPNETCORE_URLS: "http://localhost:5000"

      - name: Install Frontend Dependencies
        working-directory: src/web
        run: npm ci

      - name: Run Cypress
        working-directory: src/web
        run: |
          npm run build
          npm run preview &
          sleep 5
          npx cypress run
        env:
          VITE_API_URL: http://localhost:5000

      - name: Upload Cypress Screenshots
        uses: actions/upload-artifact@v4
        if: failure()
        with:
          name: cypress-screenshots
          path: src/web/cypress/screenshots

  # ══════════════════════════════════════════════════════════════
  # Security Scan
  # ══════════════════════════════════════════════════════════════
  security:
    name: Security Scan
    runs-on: ubuntu-latest

    steps:
      - uses: actions/checkout@v4

      - name: Run Trivy vulnerability scanner
        uses: aquasecurity/trivy-action@master
        with:
          scan-type: 'fs'
          scan-ref: '.'
          severity: 'CRITICAL,HIGH'
          exit-code: '1'

      - name: .NET Security Scan
        run: |
          dotnet tool install --global security-scan
          security-scan MVP.sln

  # ══════════════════════════════════════════════════════════════
  # Summary Job
  # ══════════════════════════════════════════════════════════════
  ci-complete:
    name: CI Complete
    runs-on: ubuntu-latest
    needs: [backend-build, frontend-build, mcp-build, whatsapp-build, security]
    if: always()

    steps:
      - name: Check Results
        run: |
          if [ "${{ needs.backend-build.result }}" != "success" ] || \
             [ "${{ needs.frontend-build.result }}" != "success" ] || \
             [ "${{ needs.mcp-build.result }}" != "success" ] || \
             [ "${{ needs.whatsapp-build.result }}" != "success" ]; then
            echo "One or more jobs failed"
            exit 1
          fi
          echo "All CI jobs passed!"
```

---

### Deploy Staging

```yaml
# .github/workflows/deploy-staging.yml
name: Deploy Staging

on:
  push:
    branches: [main]
  workflow_dispatch:

env:
  REGISTRY: ghcr.io
  IMAGE_PREFIX: ${{ github.repository }}

jobs:
  build-images:
    name: Build Docker Images
    runs-on: ubuntu-latest
    permissions:
      contents: read
      packages: write

    strategy:
      matrix:
        service: [api, web, mcp, whatsapp]

    steps:
      - uses: actions/checkout@v4

      - name: Login to GitHub Container Registry
        uses: docker/login-action@v3
        with:
          registry: ${{ env.REGISTRY }}
          username: ${{ github.actor }}
          password: ${{ secrets.GITHUB_TOKEN }}

      - name: Set up Docker Buildx
        uses: docker/setup-buildx-action@v3

      - name: Build and Push
        uses: docker/build-push-action@v5
        with:
          context: ./src/${{ matrix.service }}
          push: true
          tags: |
            ${{ env.REGISTRY }}/${{ env.IMAGE_PREFIX }}/${{ matrix.service }}:staging
            ${{ env.REGISTRY }}/${{ env.IMAGE_PREFIX }}/${{ matrix.service }}:${{ github.sha }}
          cache-from: type=gha
          cache-to: type=gha,mode=max

  deploy:
    name: Deploy to Staging
    runs-on: ubuntu-latest
    needs: build-images
    environment: staging

    steps:
      - uses: actions/checkout@v4

      - name: Setup SSH
        uses: webfactory/ssh-agent@v0.8.0
        with:
          ssh-private-key: ${{ secrets.STAGING_SSH_KEY }}

      - name: Deploy
        run: |
          ssh -o StrictHostKeyChecking=no ${{ secrets.STAGING_USER }}@${{ secrets.STAGING_HOST }} << 'EOF'
            cd /opt/mvp

            # Pull latest images
            docker compose pull

            # Backup database
            ./scripts/backup-db.sh

            # Deploy with zero downtime
            docker compose up -d --remove-orphans

            # Run migrations if needed
            docker compose exec -T api dotnet ef database update

            # Health check
            sleep 30
            curl -f http://localhost:5000/api/health || exit 1

            # Cleanup old images
            docker image prune -f
          EOF

      - name: Notify Slack
        if: always()
        uses: 8398a7/action-slack@v3
        with:
          status: ${{ job.status }}
          fields: repo,message,commit,author,action,eventName,ref,workflow
        env:
          SLACK_WEBHOOK_URL: ${{ secrets.SLACK_WEBHOOK }}

  smoke-tests:
    name: Smoke Tests
    runs-on: ubuntu-latest
    needs: deploy

    steps:
      - uses: actions/checkout@v4

      - name: Run Smoke Tests
        run: |
          # Health checks
          curl -f https://staging.mvp.com/api/health
          curl -f https://staging.mvp.com/mcp/health

          # Basic functionality
          npm run test:smoke
        env:
          TEST_URL: https://staging.mvp.com
```

---

### Deploy Production

```yaml
# .github/workflows/deploy-prod.yml
name: Deploy Production

on:
  push:
    tags:
      - 'v*'
  workflow_dispatch:
    inputs:
      version:
        description: 'Version to deploy'
        required: true

env:
  REGISTRY: ghcr.io
  IMAGE_PREFIX: ${{ github.repository }}

jobs:
  validate:
    name: Validate Release
    runs-on: ubuntu-latest

    steps:
      - uses: actions/checkout@v4

      - name: Validate Tag Format
        run: |
          TAG="${{ github.ref_name }}"
          if [[ ! $TAG =~ ^v[0-9]+\.[0-9]+\.[0-9]+$ ]]; then
            echo "Invalid tag format. Expected: vX.Y.Z"
            exit 1
          fi

      - name: Check Staging Tests
        run: |
          # Verificar que staging tiene los mismos tests pasando
          gh run list --workflow=deploy-staging.yml --branch=main --status=success --limit=1
        env:
          GH_TOKEN: ${{ secrets.GITHUB_TOKEN }}

  build-images:
    name: Build Production Images
    runs-on: ubuntu-latest
    needs: validate
    permissions:
      contents: read
      packages: write

    strategy:
      matrix:
        service: [api, web, mcp, whatsapp]

    steps:
      - uses: actions/checkout@v4

      - name: Login to Registry
        uses: docker/login-action@v3
        with:
          registry: ${{ env.REGISTRY }}
          username: ${{ github.actor }}
          password: ${{ secrets.GITHUB_TOKEN }}

      - name: Build and Push
        uses: docker/build-push-action@v5
        with:
          context: ./src/${{ matrix.service }}
          push: true
          tags: |
            ${{ env.REGISTRY }}/${{ env.IMAGE_PREFIX }}/${{ matrix.service }}:${{ github.ref_name }}
            ${{ env.REGISTRY }}/${{ env.IMAGE_PREFIX }}/${{ matrix.service }}:latest
          build-args: |
            VERSION=${{ github.ref_name }}

  deploy:
    name: Deploy to Production
    runs-on: ubuntu-latest
    needs: build-images
    environment: production

    steps:
      - uses: actions/checkout@v4

      - name: Setup SSH
        uses: webfactory/ssh-agent@v0.8.0
        with:
          ssh-private-key: ${{ secrets.PROD_SSH_KEY }}

      - name: Pre-deploy Checks
        run: |
          ssh -o StrictHostKeyChecking=no ${{ secrets.PROD_USER }}@${{ secrets.PROD_HOST }} << 'EOF'
            cd /opt/mvp

            # Check disk space
            DISK_USAGE=$(df -h / | awk 'NR==2 {print $5}' | tr -d '%')
            if [ $DISK_USAGE -gt 85 ]; then
              echo "Disk usage too high: $DISK_USAGE%"
              exit 1
            fi

            # Check memory
            FREE_MEM=$(free -m | awk 'NR==2 {print $7}')
            if [ $FREE_MEM -lt 1000 ]; then
              echo "Not enough free memory: ${FREE_MEM}MB"
              exit 1
            fi
          EOF

      - name: Create Backup
        run: |
          ssh -o StrictHostKeyChecking=no ${{ secrets.PROD_USER }}@${{ secrets.PROD_HOST }} << 'EOF'
            cd /opt/mvp
            ./scripts/backup-db.sh --full
            ./scripts/backup-files.sh
          EOF

      - name: Deploy with Blue-Green
        run: |
          ssh -o StrictHostKeyChecking=no ${{ secrets.PROD_USER }}@${{ secrets.PROD_HOST }} << 'EOF'
            cd /opt/mvp

            # Pull new images
            export VERSION=${{ github.ref_name }}
            docker compose -f docker-compose.prod.yml pull

            # Start new containers (blue)
            docker compose -f docker-compose.prod.yml up -d --scale api=2 --no-recreate

            # Wait for health
            sleep 60

            # Health check new containers
            NEW_CONTAINER=$(docker ps --filter "name=mvp-api" --format "{{.ID}}" | head -1)
            docker exec $NEW_CONTAINER curl -f http://localhost:5000/api/health || exit 1

            # Switch traffic
            docker compose -f docker-compose.prod.yml up -d --remove-orphans

            # Remove old containers
            docker container prune -f
          EOF

      - name: Verify Deployment
        run: |
          sleep 30
          curl -f https://app.mvp.com/api/health
          curl -f https://app.mvp.com/mcp/health

      - name: Create GitHub Release
        uses: softprops/action-gh-release@v1
        with:
          generate_release_notes: true
          files: |
            CHANGELOG.md

      - name: Notify Team
        uses: 8398a7/action-slack@v3
        with:
          status: success
          text: "Production deployed: ${{ github.ref_name }}"
        env:
          SLACK_WEBHOOK_URL: ${{ secrets.SLACK_WEBHOOK }}

  rollback:
    name: Rollback (if needed)
    runs-on: ubuntu-latest
    needs: deploy
    if: failure()
    environment: production

    steps:
      - name: Rollback
        run: |
          ssh -o StrictHostKeyChecking=no ${{ secrets.PROD_USER }}@${{ secrets.PROD_HOST }} << 'EOF'
            cd /opt/mvp

            # Get previous version
            PREV_VERSION=$(cat .previous_version)

            # Rollback
            export VERSION=$PREV_VERSION
            docker compose -f docker-compose.prod.yml up -d

            # Notify
            echo "Rolled back to $PREV_VERSION"
          EOF

      - name: Notify Rollback
        uses: 8398a7/action-slack@v3
        with:
          status: failure
          text: "Production ROLLBACK executed!"
        env:
          SLACK_WEBHOOK_URL: ${{ secrets.SLACK_WEBHOOK }}
```

---

### Security Workflow

```yaml
# .github/workflows/security.yml
name: Security

on:
  schedule:
    - cron: '0 0 * * *'  # Daily
  push:
    branches: [main]

jobs:
  dependency-scan:
    name: Dependency Scan
    runs-on: ubuntu-latest

    steps:
      - uses: actions/checkout@v4

      - name: .NET Dependency Scan
        run: |
          dotnet list package --vulnerable --include-transitive

      - name: NPM Audit (Web)
        working-directory: src/web
        run: npm audit --audit-level=high

      - name: NPM Audit (MCP)
        working-directory: src/mcp
        run: npm audit --audit-level=high

      - name: NPM Audit (WhatsApp)
        working-directory: src/whatsapp
        run: npm audit --audit-level=high

  container-scan:
    name: Container Scan
    runs-on: ubuntu-latest

    strategy:
      matrix:
        service: [api, web, mcp, whatsapp]

    steps:
      - uses: actions/checkout@v4

      - name: Build Image
        run: |
          docker build -t mvp-${{ matrix.service }}:scan ./src/${{ matrix.service }}

      - name: Scan with Trivy
        uses: aquasecurity/trivy-action@master
        with:
          image-ref: mvp-${{ matrix.service }}:scan
          format: 'sarif'
          output: 'trivy-results-${{ matrix.service }}.sarif'

      - name: Upload Results
        uses: github/codeql-action/upload-sarif@v2
        with:
          sarif_file: 'trivy-results-${{ matrix.service }}.sarif'

  secret-scan:
    name: Secret Scan
    runs-on: ubuntu-latest

    steps:
      - uses: actions/checkout@v4
        with:
          fetch-depth: 0

      - name: Detect Secrets
        uses: gitleaks/gitleaks-action@v2
        env:
          GITHUB_TOKEN: ${{ secrets.GITHUB_TOKEN }}
```

---

## Secrets Necesarios

### GitHub Repository Secrets

```
# Staging
STAGING_SSH_KEY          # SSH private key
STAGING_HOST             # staging.mvp.com
STAGING_USER             # deploy

# Production
PROD_SSH_KEY             # SSH private key
PROD_HOST                # app.mvp.com
PROD_USER                # deploy

# Notificaciones
SLACK_WEBHOOK            # Slack incoming webhook

# Registry
GITHUB_TOKEN             # Auto-provided

# External Services
CODECOV_TOKEN            # Codecov.io
```

### Environment Variables (Staging/Prod)

```bash
# .env.staging / .env.production
DB_PASSWORD=SecurePassword
JWT_SECRET=jwt-secret-key
CLAUDE_API_KEY=sk-ant-...
WOMPI_PUBLIC_KEY=pub_...
WOMPI_PRIVATE_KEY=prv_...
REDIS_PASSWORD=redis-password
```

---

## Docker Compose Production

```yaml
# docker-compose.prod.yml
version: '3.8'

services:
  nginx:
    image: nginx:alpine
    ports:
      - "80:80"
      - "443:443"
    volumes:
      - ./nginx/nginx.conf:/etc/nginx/nginx.conf:ro
      - ./nginx/certs:/etc/nginx/certs:ro
      - ./nginx/logs:/var/log/nginx
    depends_on:
      - api
      - web
    restart: always
    healthcheck:
      test: ["CMD", "nginx", "-t"]
      interval: 30s
      timeout: 10s
      retries: 3

  web:
    image: ghcr.io/tu-org/mvp/web:${VERSION:-latest}
    restart: always
    healthcheck:
      test: ["CMD", "wget", "-q", "--spider", "http://localhost:80"]
      interval: 30s
      timeout: 10s
      retries: 3

  api:
    image: ghcr.io/tu-org/mvp/api:${VERSION:-latest}
    environment:
      - ASPNETCORE_ENVIRONMENT=Production
      - ConnectionStrings__Default=${DB_CONNECTION}
      - Redis__Connection=redis:6379
      - Jwt__Secret=${JWT_SECRET}
    depends_on:
      - sqlserver
      - redis
    restart: always
    healthcheck:
      test: ["CMD", "curl", "-f", "http://localhost:5000/api/health"]
      interval: 30s
      timeout: 10s
      retries: 3
    deploy:
      resources:
        limits:
          cpus: '2'
          memory: 2G

  mcp:
    image: ghcr.io/tu-org/mvp/mcp:${VERSION:-latest}
    environment:
      - NODE_ENV=production
      - API_URL=http://api:5000
      - CLAUDE_API_KEY=${CLAUDE_API_KEY}
      - REDIS_URL=redis://redis:6379
    depends_on:
      - api
      - redis
    restart: always

  whatsapp:
    image: ghcr.io/tu-org/mvp/whatsapp:${VERSION:-latest}
    environment:
      - NODE_ENV=production
      - API_URL=http://api:5000
      - MCP_URL=http://mcp:3001
      - REDIS_URL=redis://redis:6379
    volumes:
      - wa_sessions:/app/sessions
    depends_on:
      - api
      - mcp
    restart: always

  sqlserver:
    image: mcr.microsoft.com/mssql/server:2022-latest
    environment:
      - ACCEPT_EULA=Y
      - SA_PASSWORD=${DB_PASSWORD}
      - MSSQL_PID=Standard
    volumes:
      - sqlserver_data:/var/opt/mssql
      - ./backups:/backups
    restart: always
    deploy:
      resources:
        limits:
          cpus: '4'
          memory: 8G

  redis:
    image: redis:7-alpine
    command: redis-server --requirepass ${REDIS_PASSWORD}
    volumes:
      - redis_data:/data
    restart: always

volumes:
  sqlserver_data:
  redis_data:
  wa_sessions:
```

---

## Scripts de Utilidad

### backup-db.sh

```bash
#!/bin/bash
# scripts/backup-db.sh

DATE=$(date +%Y%m%d_%H%M%S)
BACKUP_DIR="/backups"
RETENTION_DAYS=7

# Full backup
docker exec mvp-sqlserver /opt/mssql-tools/bin/sqlcmd \
  -S localhost -U SA -P "$DB_PASSWORD" \
  -Q "BACKUP DATABASE MVP TO DISK='/backups/mvp_$DATE.bak' WITH FORMAT, COMPRESSION"

# Cleanup old backups
find $BACKUP_DIR -name "*.bak" -mtime +$RETENTION_DAYS -delete

# Upload to S3 (opcional)
# aws s3 cp $BACKUP_DIR/mvp_$DATE.bak s3://mvp-backups/

echo "Backup completed: mvp_$DATE.bak"
```

### health-check.sh

```bash
#!/bin/bash
# scripts/health-check.sh

services=("api:5000" "mcp:3001" "whatsapp:3002")

for service in "${services[@]}"; do
  name="${service%%:*}"
  port="${service##*:}"

  if curl -sf "http://localhost:$port/health" > /dev/null; then
    echo "✓ $name is healthy"
  else
    echo "✗ $name is NOT healthy"
    exit 1
  fi
done

echo "All services healthy!"
```

---

## Branch Protection Rules

```
main:
  - Require pull request reviews (1)
  - Require status checks to pass:
    - CI Complete
    - Security Scan
  - Require branches to be up to date
  - Include administrators
  - Restrict who can push (only CI)
```

---

## Versioning

Seguimos **Semantic Versioning**:

```
v1.2.3
│ │ │
│ │ └── Patch: Bug fixes
│ └──── Minor: New features (backwards compatible)
└────── Major: Breaking changes
```

### Crear Release

```bash
# 1. Update CHANGELOG.md
# 2. Commit changes
git add .
git commit -m "chore: prepare release v1.2.3"

# 3. Create tag
git tag -a v1.2.3 -m "Release v1.2.3"

# 4. Push
git push origin main --tags

# GitHub Actions despliega automáticamente a producción
```
