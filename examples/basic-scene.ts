import { quickAnimation } from "../src/index.js";

/**
 * Basic Scene Example
 * Creates a simple animation of a character waving with neutral emotion
 * Demonstrates the L0 quickAnimation API
 */

const result = quickAnimation("wave", "neutral");

process.stdout.write(result.html);
console.error("Generated basic-scene.html");
