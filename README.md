# SkillBridge

SkillBridge is a graph-powered career mobility explorer. It helps a person discover realistic multi-step routes from their current role to a target role, understand each transition, and find mentors through shared skills.

![SkillBridge home screen](docs/screenshots/skillbridge-home.png)

## Why a graph database?

Career mobility is a relationship problem. Roles require skills, people possess skills, mentors have experience in roles, and one role can lead to several others. A relational implementation would need repeated self-joins and junction-table joins to discover variable-length paths. In a graph, the data mirrors the question directly:

```cypher
(current:Role)-[:CAN_TRANSITION_TO*1..4]->(target:Role)
```

This makes multi-hop recommendations explainable: the application returns the actual roles and transition relationships behind every result. Adding a new relationship type, such as `WORKED_AT` or `COMPLETED`, does not require restructuring a chain of join tables.

## Data model

```mermaid
graph LR
  R1[Role] -->|CAN_TRANSITION_TO<br/>months, advice| R2[Role]
  R1 -->|REQUIRES| S[Skill]
  M[Mentor] -->|HAS_SKILL| S
  M -->|MENTORS_FOR| R1
```

Node labels:

- `Role`: `id`, `name`, `category`, `summary`, `demand`
- `Skill`: `name`
- `Mentor`: `name`, `title`, `company`, `availability`

Relationship types:

- `CAN_TRANSITION_TO`: directed role transition with `months` and `advice`
- `REQUIRES`: a skill used by a role
- `HAS_SKILL`: mentor expertise
- `MENTORS_FOR`: direct experience mentoring for a role

## Main graph queries

The API keeps all database access in `server/repository.js`. Every value is supplied through driver parameters—Cypher is never assembled with user input.

1. **Career path discovery** traverses `CAN_TRANSITION_TO` from one to four hops, totals the estimated months across relationships, and returns the three quickest routes.
2. **Mentor discovery** traverses `Role → Skill ← Mentor`, then optionally checks `MENTORS_FOR`. This relationship-based ranking would require several joins, grouping, and special-case ranking in a relational design.
3. Additional documented exploration queries are available in `queries/examples.cypher`.

## Architecture

```text
Browser (HTML/CSS/JS)
        │ JSON /api
Node HTTP server
        │
CareerRepository
        │ official Neo4j driver / Bolt 5.x
CognoDB Cloud
```

The frontend has no build step. The Node server provides static assets and a small JSON API. `CareerRepository` owns database queries, while `demo-data.js` provides a deterministic fallback for local review. In production, set `DEMO_MODE=false` to surface a friendly `503` if CognoDB is unavailable.

## Run locally

Prerequisite: Node.js 20 or newer.

```bash
npm install
cp .env.example .env
npm start
```

Open [http://localhost:3000](http://localhost:3000). With no credentials, the app clearly reports **Demo data** and remains fully explorable.

## Connect CognoDB Cloud

1. Create an account at [console.cognodb.com/signup](https://console.cognodb.com/signup).
2. Create a free `c0` instance and save the generated password when it is shown.
3. Copy `.env.example` to `.env` and set:

   ```dotenv
   COGNODB_URI=bolt+s://<instance-id>.databases.cognodb.cloud
   COGNODB_USERNAME=cognodb
   COGNODB_PASSWORD=<generated-password>
   COGNODB_DATABASE=neo4j
   DEMO_MODE=false
   ```

4. Load the graph and start the app:

   ```bash
   npm run seed
   npm start
   ```

5. Check `http://localhost:3000/api/health`. A connected instance returns `{"status":"ok","database":true}`.

Secrets are read only from environment variables. `.env` is excluded from Git.

## API

| Route | Purpose |
| --- | --- |
| `GET /api/health` | Connection health without exposing credentials |
| `GET /api/roles` | Role atlas with required skills |
| `GET /api/paths?from=...&to=...` | Up to three multi-hop paths |
| `GET /api/mentors?role=...` | Mentors ranked by direct experience and shared skills |

## Quality checks

```bash
npm run check
npm test
```

Tests cover multi-hop pathfinding and relationship-based mentor ranking. The server handles invalid selections with `400`, missing production configuration with `503`, unreachable databases with a friendly error (or labeled demo fallback), and unknown resources with `404`.

## Deploy

The included `render.yaml` can deploy the service on Render:

1. Push this project to GitHub.
2. In Render, create a Blueprint from the repository.
3. Add `COGNODB_URI` and `COGNODB_PASSWORD` as secret environment variables.
4. Set `DEMO_MODE=false` for the interview demo.
5. Seed the database once from your computer with `npm run seed`.

See [SUBMISSION.md](SUBMISSION.md) for the final recording, GitHub, hosting, and email checklist.

## Project structure

```text
public/                 Browser UI and interaction logic
server/index.js         HTTP server, routing, resilience
server/repository.js    Parameterized openCypher queries
server/demo-data.js     Realistic seed data and local fallback
scripts/seed.js         Idempotent CognoDB seed script
queries/                Explained standalone Cypher examples
test/                   Graph behavior tests
docs/screenshots/       UI evidence
```

## Design decisions

- The compact, dependency-light server is easy to explain and deploy.
- The seed script uses `MERGE` and uniqueness constraints, so reruns are safe.
- Demo mode makes reviewer setup frictionless but is visibly labeled; production can fail closed.
- The dataset is intentionally small enough for CognoDB’s free tier and easy to extend.

## License

MIT
