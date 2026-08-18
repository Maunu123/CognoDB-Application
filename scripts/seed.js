import neo4j from 'neo4j-driver';
import { config, hasDatabaseConfig } from '../server/config.js';
import { roles, transitions, mentors } from '../server/demo-data.js';

if (!hasDatabaseConfig) {
  console.error('Missing COGNODB_URI or COGNODB_PASSWORD. Copy .env.example to .env and add your credentials.');
  process.exit(1);
}

const driver = neo4j.driver(config.uri, neo4j.auth.basic(config.username, config.password));
try {
  await driver.executeQuery('CREATE CONSTRAINT role_id IF NOT EXISTS FOR (r:Role) REQUIRE r.id IS UNIQUE', {}, { database: config.database });
  await driver.executeQuery('CREATE CONSTRAINT skill_name IF NOT EXISTS FOR (s:Skill) REQUIRE s.name IS UNIQUE', {}, { database: config.database });
  await driver.executeQuery(`
    UNWIND $roles AS role
    MERGE (r:Role {id: role.id})
    SET r.name = role.name, r.category = role.category, r.summary = role.summary, r.demand = role.demand
    WITH r, role UNWIND role.skills AS skillName
    MERGE (s:Skill {name: skillName}) MERGE (r)-[:REQUIRES]->(s)`, { roles }, { database: config.database });
  await driver.executeQuery(`
    UNWIND $items AS item MATCH (a:Role {id: item.from}), (b:Role {id: item.to})
    MERGE (a)-[rel:CAN_TRANSITION_TO]->(b) SET rel.months = item.months, rel.advice = item.advice`, {
      items: transitions.map(([from, to, months, advice]) => ({ from, to, months, advice }))
    }, { database: config.database });
  await driver.executeQuery(`
    UNWIND $mentors AS item MERGE (m:Mentor {name: item.name})
    SET m.title = item.title, m.company = item.company, m.availability = item.availability
    WITH m, item UNWIND item.skills AS skillName MATCH (s:Skill {name: skillName}) MERGE (m)-[:HAS_SKILL]->(s)`, { mentors }, { database: config.database });
  await driver.executeQuery(`
    UNWIND $mentors AS item MATCH (m:Mentor {name: item.name})
    UNWIND item.roles AS roleId MATCH (r:Role {id: roleId}) MERGE (m)-[:MENTORS_FOR]->(r)`, { mentors }, { database: config.database });
  console.log(`Seeded ${roles.length} roles, ${transitions.length} transitions, and ${mentors.length} mentors.`);
} finally { await driver.close(); }
