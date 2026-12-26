# FROM node:22-alpine AS build
# WORKDIR /app
# COPY package*.json ./
# RUN npm install
# COPY . .
# ARG VITE_OTEL_TRACE_ENDPOINT=http://localhost:4318/v1/traces
# ARG VITE_API_URL=http://localhost:8080
# ENV VITE_OTEL_TRACE_ENDPOINT=$VITE_OTEL_TRACE_ENDPOINT
# ENV VITE_API_URL=$VITE_API_URL
# RUN npm run build

# FROM nginx:1.27-alpine
# COPY --from=build /app/dist /usr/share/nginx/html
# EXPOSE 80

FROM node:22-alpine AS build

WORKDIR /app

COPY package*.json ./
RUN npm install

COPY . .

ARG VITE_OTEL_TRACE_ENDPOINT=http://otel-collector-opentelemetry-collector.monitoring.svc.cluster.local:4318/v1/traces
ARG VITE_API_URL=http://order-service.default.svc.cluster.local:8080

ENV VITE_OTEL_TRACE_ENDPOINT=${VITE_OTEL_TRACE_ENDPOINT}
ENV VITE_API_URL=${VITE_API_URL}

RUN npm run build

FROM nginx:1.27-alpine

COPY --from=build /app/dist /usr/share/nginx/html

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]