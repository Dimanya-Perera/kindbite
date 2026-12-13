const path = require('node:path');
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);
const design = path.resolve(__dirname, '../design');
config.watchFolders = [...new Set([...config.watchFolders, design])];

module.exports = config;
