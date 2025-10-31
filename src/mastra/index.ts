/**
 * Main Mastra Configuration
 * ===========================
 * This is the entry point for the Mastra framework configuration.
 * It initializes and exports the Mastra instance with all registered
 * agents, workflows, logging, and observability settings.
 * 
 * What is Mastra?
 * - Mastra is a framework for building AI agents and workflows
 * - It handles agent orchestration, memory management, and tool execution
 * - Provides a playground UI for testing at http://localhost:4111
 * 
 * @module mastra
 */

import { Mastra } from '@mastra/core/mastra';
import { PinoLogger } from '@mastra/loggers';

/**
 * Main Mastra instance configuration
 * 
 * Components:
 * - agents: AI agents that can perform complex reasoning and use tools
 * - workflows: Multi-step processes that orchestrate agent actions
 * - logger: Pino logger for structured logging
 * - observability: Monitoring and tracing for debugging
 */
export const mastra = new Mastra({
  
  // Logger configuration using Pino (high-performance JSON logger)
  logger: new PinoLogger({
    name: 'Mastra Diagnostic',
    // Use 'info' level in production to reduce log volume
    // Use 'debug' level in development for detailed debugging
    level: process.env.NODE_ENV === 'production' ? 'info' : 'debug',
  }),
  
  // Observability settings for monitoring and tracing
  observability: {
    default: {
      enabled: true, // Enable tracing and monitoring
    },
  },
});
