# Handshake Flow — Take-Home Notes

## How to run

**Prerequisites:** Node.js 18+, MongoDB running locally (default port 27017).

```bash
# 1. Install dependencies
npm install

# 2. Copy env file
cp .env.example .env

# 3. Start the server
npm run dev
```

Both the gRPC server (port 50051) and the GraphQL gateway (port 4000) start together.  
Open `http://localhost:4000/graphql` in a browser to use Apollo Sandbox.

```bash
# Run tests
npm test
```

---

## Project layout

```
proto/
  handshake.proto              gRPC service contract

src/
  main.ts                      entry point — starts gRPC + HTTP together
  app.module.ts                root NestJS module
  handshake/
    handshake.module.ts        wires up providers, gRPC client, Mongoose
    handshake.service.ts       business logic (duplicate check, ack flag, DB write)
    handshake.resolver.ts      GraphQL resolver → gRPC client call
    handshake.grpc.controller  gRPC handler → service call
    dto/
      handshake.response.ts    GraphQL @ObjectType response shape
    schemas/
      handshake.schema.ts      Mongoose schema + candidateId index

test/
  handshake.service.spec.ts    unit tests for service logic
  handshake.resolver.spec.ts   unit tests for GraphQL resolver
```

---

## How the flow works

```
GraphQL mutation
  → HandshakeResolver (src/handshake/handshake.resolver.ts)
    → gRPC client call
      → HandshakeGrpcController (src/handshake/handshake.grpc.controller.ts)
        → HandshakeService (src/handshake/handshake.service.ts)
          → MongoDB (src/handshake/schemas/handshake.schema.ts)
```

### Conditional persistence logic

`HandshakeService.process` only writes to MongoDB when both are true:

1. The `candidateId` does **not** already exist in the collection.
2. The `acknowledge` flag is `true`.

If either check fails the function returns early with `persisted: false`.

---

## Example GraphQL request

```graphql
mutation {
  takeHomeHandshake(
    candidateId: "CAND-001"
    name: "Ravi Kumar"
    email: "ravi@example.com"
    acknowledge: true
  ) {
    success
    message
    candidateId
    persisted
  }
}
```

**First call** (new candidate, acknowledge: true):
```json
{
  "data": {
    "takeHomeHandshake": {
      "success": true,
      "message": "Handshake acknowledged and recorded successfully",
      "candidateId": "CAND-001",
      "persisted": true
    }
  }
}
```

**Second call** (same candidateId):
```json
{
  "data": {
    "takeHomeHandshake": {
      "success": true,
      "message": "Candidate has already completed the handshake",
      "candidateId": "CAND-001",
      "persisted": false
    }
  }
}
```

**With acknowledge: false**:
```json
{
  "data": {
    "takeHomeHandshake": {
      "success": true,
      "message": "Handshake received but not acknowledged; no record saved",
      "candidateId": "CAND-002",
      "persisted": false
    }
  }
}
```

---

## Assumptions

- **Single process for local dev.** NestJS runs as a hybrid app — one process hosts both the GraphQL HTTP server and the gRPC microservice. In production they'd be separate deployed services.
- **candidateId is caller-provided.** Assumed to come from an upstream service. In a real system you'd validate it before processing.
- **No auth.** Out of scope per the brief. Production would add JWT validation at the GraphQL layer and mTLS between services.
- **acknowledge: false is valid.** Represents a candidate who hasn't confirmed yet — processed cleanly and returned with `persisted: false`.

---

## Challenges

The main thing to get right was the proto path. When running with `nest start --watch`, `__dirname` is inside `src/handshake/` (TypeScript source). When compiled, it's inside `dist/handshake/`. Using `join(__dirname, '../../proto/handshake.proto')` resolves correctly in both cases since `proto/` stays at the project root.

Naming also needed some attention — proto uses `snake_case` (`candidate_id`) while the rest of the codebase is `camelCase` (`candidateId`). The two conversion points are the gRPC controller handler and the GraphQL resolver.
