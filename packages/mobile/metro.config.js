// @valubakery/shared se instala como copia en node_modules (file: + --install-links),
// así Metro lo resuelve nativamente. Config default de Expo.
const { getDefaultConfig } = require("expo/metro-config");

const config = getDefaultConfig(__dirname);

module.exports = config;
