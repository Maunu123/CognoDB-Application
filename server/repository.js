const integer = value => typeof value?.toNumber === 'function' ? value.toNumber() : value;

export class CareerRepository {
  constructor(driver, database) {
    this.driver = driver;
    this.database = database;
  }

  async roles() {
    const { records } = await this.driver.executeQuery(`
      MATCH (r:Role)
      OPTIONAL MATCH (r)-[:REQUIRES]->(s:Skill)
      RETURN r { .id, .name, .category, .summary, .demand, skills: collect(s.name) } AS role
      ORDER BY role.name`, {}, { database: this.database });
    return records.map(record => record.get('role'));
  }

  async paths(from, to) {
    const { records } = await this.driver.executeQuery(`
      MATCH path = (start:Role {id: $from})-[:CAN_TRANSITION_TO*1..4]->(target:Role {id: $to})
      WITH path, relationships(path) AS rels
      RETURN [node IN nodes(path) | node { .id, .name, .category, .summary, .demand }] AS roles,
             [rel IN rels | { months: rel.months, advice: rel.advice }] AS steps,
             reduce(total = 0, rel IN rels | total + rel.months) AS totalMonths
      ORDER BY totalMonths ASC LIMIT 3`, { from, to }, { database: this.database });
    return records.map(record => ({ roles: record.get('roles'), steps: record.get('steps').map(step => ({ ...step, months: integer(step.months) })), totalMonths: integer(record.get('totalMonths')) }));
  }

  async mentors(roleId) {
    const { records } = await this.driver.executeQuery(`
      MATCH (target:Role {id: $roleId})-[:REQUIRES]->(skill:Skill)<-[:HAS_SKILL]-(mentor:Mentor)
      OPTIONAL MATCH (mentor)-[:MENTORS_FOR]->(target)
      WITH mentor, collect(DISTINCT skill.name) AS matchSkills, count(target) > 0 AS directMatch
      RETURN mentor { .name, .title, .company, .availability, matchSkills: matchSkills, directMatch: directMatch } AS mentor
      ORDER BY directMatch DESC, size(matchSkills) DESC`, { roleId }, { database: this.database });
    return records.map(record => record.get('mentor'));
  }
}
