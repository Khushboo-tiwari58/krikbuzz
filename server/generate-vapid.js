import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const webPush = require('web-push');

console.log(JSON.stringify(webPush.generateVAPIDKeys(), null, 2));
