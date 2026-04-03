#!/usr/bin/env node

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { registerTools as registerL0Tools } from "./tools-l0.js";
import { registerTools as registerL1Tools } from "./tools-l1.js";
import { registerTools as registerL2Tools } from "./tools-l2.js";

const server = new McpServer({
  name: "stickmotion",
  version: "0.1.0",
});

// Register all tools
registerL0Tools(server);
registerL1Tools(server);
registerL2Tools(server);

const transport = new StdioServerTransport();
await server.connect(transport);
