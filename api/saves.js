'use strict';
const { handler } = require('../server/saves.js');
const { privateStore } = require('../server/private-store.js');
module.exports=handler(privateStore());
