# React + OpenTelemetry Browser Telemetry Demo

A GitHub-ready React frontend demo with OpenTelemetry browser tracing:
- Document-load instrumentation
- Fetch/XHR request tracing via Fetch instrumentation
- Manual spans around UI actions
- OTLP HTTP trace export
- W3C Trace Context and Baggage propagators
- Dockerfile for container deployment

## Run locally

```bash
npm install
cp .env.example .env
npm run dev
```

Open the Vite address (normally http://localhost:5173).

## Connect to Collector in AKS

For local testing, port-forward the Collector OTLP HTTP service:

```bash
kubectl port-forward svc/otel-collector-opentelemetry-collector 4318:4318 -n monitoring
```

If the backend is in AKS, port-forward its Service in another terminal or use a browser-reachable ingress:

```bash
kubectl port-forward svc/order-service 8080:8080 -n default
```

Set `.env` values to browser-reachable endpoints:

```env
VITE_OTEL_TRACE_ENDPOINT=http://localhost:4318/v1/traces
VITE_API_URL=http://localhost:8080
```

## Collector CORS

Add CORS settings to the Collector OTLP HTTP receiver (merge with your existing receiver config):

```yaml
receivers:
  otlp:
    protocols:
      http:
        endpoint: 0.0.0.0:4318
        cors:
          allowed_origins:
            - http://localhost:5173
          allowed_headers:
            - "*"
          max_age: 7200
```

For AKS production, set the exact frontend origin, enable HTTPS, and expose OTLP HTTP through a protected Ingress/reverse proxy. Do not expose the Collector openly to the internet or use Kubernetes service DNS in browser config.

## Backend integration

The demo calls these example routes:
- `GET /actuator/health`
- `GET /api/orders/{id}`
- `POST /api/orders`

Change them in `src/main.jsx` to match your Spring Boot API. Enable OpenTelemetry Java agent or SDK instrumentation on the backend and ensure W3C `traceparent` propagation is enabled. Configure backend CORS to allow your frontend origin and required headers.

## Build Docker image

```bash
docker build \
  --build-arg VITE_OTEL_TRACE_ENDPOINT=https://YOUR_OTEL_INGRESS/v1/traces \
  --build-arg VITE_API_URL=https://YOUR_BACKEND_INGRESS \
  -t react-otel-frontend:1.0 .
docker run --rm -p 8081:80 react-otel-frontend:1.0
```

## Build and push to Azure Container Registry

```bash
az acr build --registry sriaksregistry --image react-otel-frontend:1.0 .
```

Then deploy `sriaksregistry.azurecr.io/react-otel-frontend:1.0` to AKS with a Deployment, Service, and Ingress.

## Troubleshooting

- Browser Network tab should show POST requests to Collector `/v1/traces`; CORS/preflight errors block export.
- Collector logs should show receiver/export activity.
- For frontend/backend spans in one Jaeger trace, backend instrumentation and `traceparent` propagation are required.
- Kubernetes internal DNS (`*.svc.cluster.local`) is not reachable from the end user's browser.
- Browser SDK/instrumentation APIs evolve; check the OpenTelemetry JS docs if upgrading package versions.
