// 1. Shortest viable career paths (multi-hop, parameterized in the application)
MATCH path = (start:Role {id: $from})-[:CAN_TRANSITION_TO*1..4]->(target:Role {id: $to})
RETURN [node IN nodes(path) | node.name] AS roles,
       reduce(months = 0, rel IN relationships(path) | months + rel.months) AS totalMonths
ORDER BY totalMonths LIMIT 3;

// 2. Mentors connected through skills—a pattern cumbersome in a normalized relational model
MATCH (target:Role {id: $roleId})-[:REQUIRES]->(skill:Skill)<-[:HAS_SKILL]-(mentor:Mentor)
OPTIONAL MATCH (mentor)-[:MENTORS_FOR]->(target)
RETURN mentor.name, collect(DISTINCT skill.name) AS sharedSkills, count(target) > 0 AS directRoleExperience
ORDER BY directRoleExperience DESC, size(sharedSkills) DESC;

// 3. Skills that unlock the most neighboring roles
MATCH (skill:Skill)<-[:REQUIRES]-(role:Role)-[:CAN_TRANSITION_TO]->(next:Role)
RETURN skill.name, count(DISTINCT next) AS rolesUnlocked
ORDER BY rolesUnlocked DESC;
