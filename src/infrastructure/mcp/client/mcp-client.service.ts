/**
 * MCP Client Service
 *
 * WHY: Enables integration with Model Context Protocol (MCP) servers.
 * Provides architecture for AI provider abstraction, tool registry,
 * and prompt management.
 *
 * ARCHITECTURE:
 * - MCP Client Layer: Manages connections to MCP servers
 * - Tool Registry: Registers and discovers available tools
 * - Prompt Registry: Manages prompt templates for AI interactions
 * - AI Provider Abstraction: Supports multiple AI providers (OpenAI, Anthropic, etc.)
 */
import { Injectable, Logger } from '@nestjs/common';

export interface IMcpTool {
  name: string;
  description: string;
  inputSchema: Record<string, any>;
  handler: (input: any) => Promise<any>;
}

export interface IMcpPrompt {
  name: string;
  description: string;
  template: string;
  variables: string[];
}

@Injectable()
export class McpClientService {
  private readonly logger = new Logger(McpClientService.name);
  private readonly tools = new Map<string, IMcpTool>();
  private readonly prompts = new Map<string, IMcpPrompt>();

  registerTool(tool: IMcpTool): void {
    this.tools.set(tool.name, tool);
    this.logger.log(`MCP tool registered: ${tool.name}`);
  }

  registerPrompt(prompt: IMcpPrompt): void {
    this.prompts.set(prompt.name, prompt);
    this.logger.log(`MCP prompt registered: ${prompt.name}`);
  }

  getTool(name: string): IMcpTool | undefined {
    return this.tools.get(name);
  }

  getPrompt(name: string): IMcpPrompt | undefined {
    return this.prompts.get(name);
  }

  listTools(): IMcpTool[] {
    return Array.from(this.tools.values());
  }

  listPrompts(): IMcpPrompt[] {
    return Array.from(this.prompts.values());
  }

  async executeTool(name: string, input: any): Promise<any> {
    const tool = this.tools.get(name);
    if (!tool) throw new Error(`MCP tool not found: ${name}`);
    return tool.handler(input);
  }
}
