import 'dotenv/config';

export const config = {
  port: Number(process.env.PORT || 3000),
  uri: process.env.COGNODB_URI,
  username: process.env.COGNODB_USERNAME || 'cognodb',
  password: process.env.COGNODB_PASSWORD,
  database: process.env.COGNODB_DATABASE || 'neo4j',
  demoMode: process.env.DEMO_MODE !== 'false'
};

export const hasDatabaseConfig = Boolean(config.uri && config.password);
