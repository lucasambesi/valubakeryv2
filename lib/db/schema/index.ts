// Schema modular — un archivo por dominio. Cada track edita su archivo; este
// index sólo re-exporta (definido completo en Fase 0, read-only para los tracks).
export * from "./auth";
export * from "./supplies";
export * from "./recipes";
export * from "./products";
export * from "./events";
export * from "./orders";
export * from "./expenses";
