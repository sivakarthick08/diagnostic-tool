/**
 * KPI Analysis Tools
 * ===================
 * Tools that the diagnostic agent uses to analyze KPI data:
 * - fetchHistoricalData: Retrieve past KPI values from database
 * - calculateStatistics: Compute statistical metrics
 * - checkThresholdBreach: Monitor threshold violations
 * 
 * These tools extend the agent's capabilities beyond language understanding
 * by providing structured data processing and analysis functions.
 * 
 * @module kpi-tools
 */

import { createTool } from '@mastra/core/tools';
import { z } from 'zod';
import { dbClient, KPI_EXECUTION_HISTORY_TABLE_NAME } from '../../databases/db';

/**
 * Tool: Fetch Historical KPI Data
 * ================================
 * Retrieves historical KPI values for trend analysis from the database.
 * 
 * CONNECTED TO REAL DATABASE:
 * - Queries kpi_execution_history table
 * - Returns actual KPI execution values over time
 * - Supports multi-tenant isolation
 */
export const fetchHistoricalData = createTool({
  id: 'fetch-historical-data',
  description: 'Fetch historical KPI data from PostgreSQL database',
  
  // Input parameters the agent must provide
  inputSchema: z.object({
    kpiName: z.string().describe('Name of the KPI to fetch'),
    days: z.number().describe('Number of days of historical data'),
    tenantId: z.string().optional().describe('Tenant ID for multi-tenant isolation'),
    applicationId: z.string().optional().describe('Application ID for filtering')
  }),
  
  // Output structure returned to the agent
  outputSchema: z.object({
    data: z.array(z.object({
      timestamp: z.string(),
      value: z.number()
    })),
    metadata: z.record(z.any()).optional()
  }),
  
  // Execution logic
  execute: async ({ context, runtimeContext }) => {
    const { kpiName, days } = context;
    
    // Get tenant context from runtime or input
    const tenantId = context.tenantId || runtimeContext?.get?.('tenantId') as string;
    const applicationId = context.applicationId || runtimeContext?.get?.('applicationId') as string;
    
    try {
      // Check if kpi_execution_history table exists
      const tableExists = await dbClient.executeQuery(`
        SELECT EXISTS (
          SELECT FROM information_schema.tables 
          WHERE table_name = $1
        )
      `, [KPI_EXECUTION_HISTORY_TABLE_NAME]);

      if (!tableExists[0]?.exists) {
        console.warn(`⚠️  Table ${KPI_EXECUTION_HISTORY_TABLE_NAME} does not exist. Returning mock data.`);
        
        // Fallback to mock data if table doesn't exist yet
        const mockData = Array.from({ length: days }, (_, i) => ({
          timestamp: new Date(Date.now() - (days - i) * 24 * 60 * 60 * 1000).toISOString(),
          value: Math.random() * 100
        }));

        return {
          data: mockData,
          metadata: {
            kpiName,
            source: 'mock (table not found)',
            fetchedAt: new Date().toISOString(),
            note: 'Using mock data - kpi_execution_history table not found'
          }
        };
      }

      // Build query with optional tenant/app filtering
      let query = `
        SELECT 
          executed_at as timestamp,
          kpi_value as value
        FROM ${KPI_EXECUTION_HISTORY_TABLE_NAME}
        WHERE kpi_name = $1
          AND executed_at >= NOW() - INTERVAL '${days} days'
      `;
      const queryParams: any[] = [kpiName];

      if (tenantId) {
        query += ` AND tenant_id = $${queryParams.length + 1}`;
        queryParams.push(tenantId);
      }

      if (applicationId) {
        query += ` AND application_id = $${queryParams.length + 1}`;
        queryParams.push(applicationId);
      }

      query += ` ORDER BY executed_at ASC`;

      // Execute query
      const results = await dbClient.executeQuery(query, queryParams);

      // Format results
      const data = results.map((row: any) => ({
        timestamp: new Date(row.timestamp).toISOString(),
        value: parseFloat(row.value)
      }));

      // If no historical data found, return mock data with warning
      if (data.length === 0) {
        console.warn(`⚠️  No historical data found for KPI: ${kpiName}. Returning mock data.`);
        
        const mockData = Array.from({ length: days }, (_, i) => ({
          timestamp: new Date(Date.now() - (days - i) * 24 * 60 * 60 * 1000).toISOString(),
          value: Math.random() * 100
        }));

        return {
          data: mockData,
          metadata: {
            kpiName,
            source: 'mock (no data found)',
            fetchedAt: new Date().toISOString(),
            note: `No historical data found for KPI: ${kpiName}`
          }
        };
      }

      return {
        data,
        metadata: {
          kpiName,
          source: 'database',
          fetchedAt: new Date().toISOString(),
          recordCount: data.length,
          tenantId,
          applicationId
        }
      };
    } catch (error) {
      console.error('❌ Failed to fetch historical KPI data:', error);
      
      // Fallback to mock data on error
      const mockData = Array.from({ length: days }, (_, i) => ({
        timestamp: new Date(Date.now() - (days - i) * 24 * 60 * 60 * 1000).toISOString(),
        value: Math.random() * 100
      }));

      return {
        data: mockData,
        metadata: {
          kpiName,
          source: 'mock (database error)',
          fetchedAt: new Date().toISOString(),
          error: error instanceof Error ? error.message : 'Unknown error'
        }
      };
    }
  }
});

/**
 * Tool: Calculate KPI Statistics
 * ================================
 * Computes statistical metrics for KPI trend analysis:
 * - Mean (average)
 * - Median (middle value)
 * - Standard deviation (variability)
 * - Min/Max (range)
 * - Trend direction (increasing/decreasing/stable)
 */
export const calculateStatistics = createTool({
  id: 'calculate-statistics',
  description: 'Calculate statistical metrics for KPI data',
  
  // Input: Array of time-series data points
  inputSchema: z.object({
    data: z.array(z.object({
      timestamp: z.string(),
      value: z.number()
    }))
  }),
  
  // Output: Statistical metrics
  outputSchema: z.object({
    mean: z.number(),
    median: z.number(),
    std: z.number(),
    min: z.number(),
    max: z.number(),
    trend: z.string()
  }),
  
  execute: async ({ context }) => {
    const { data } = context;
    const values = data.map(d => d.value);
    
    // Calculate mean (average)
    const mean = values.reduce((a, b) => a + b, 0) / values.length;
    
    // Calculate median (middle value when sorted)
    const sorted = [...values].sort((a, b) => a - b);
    const median = sorted[Math.floor(sorted.length / 2)];
    
    // Calculate standard deviation (measure of variability)
    const variance = values.reduce((a, b) => a + Math.pow(b - mean, 2), 0) / values.length;
    const std = Math.sqrt(variance);
    
    // Find minimum and maximum values
    const min = Math.min(...values);
    const max = Math.max(...values);
    
    // Trend detection: Compare first half vs second half
    const firstHalf = values.slice(0, Math.floor(values.length / 2));
    const secondHalf = values.slice(Math.floor(values.length / 2));
    const firstAvg = firstHalf.reduce((a, b) => a + b, 0) / firstHalf.length;
    const secondAvg = secondHalf.reduce((a, b) => a + b, 0) / secondHalf.length;
    
    // Classify trend based on 2% threshold
    const trend = secondAvg > firstAvg * 1.02 ? 'increasing' : 
                  secondAvg < firstAvg * 0.98 ? 'decreasing' : 'stable';

    return { mean, median, std, min, max, trend };
  }
});

/**
 * Tool: Check Threshold Breach
 * ==============================
 * Monitors whether a KPI has violated its defined threshold.
 * Categorizes severity and calculates breach percentage.
 */
export const checkThresholdBreach = createTool({
  id: 'check-threshold-breach',
  description: 'Check if KPI has breached defined thresholds',
  
  // Input parameters
  inputSchema: z.object({
    value: z.number().describe('Current KPI value'),
    threshold: z.number().describe('Threshold value'),
    data: z.array(z.object({
      timestamp: z.string(),
      value: z.number()
    })).optional()
  }),
  
  // Output structure
  outputSchema: z.object({
    isBreached: z.boolean(),
    severity: z.enum(['none', 'minor', 'major', 'critical']),
    breachPercentage: z.number(),
    breachTimestamp: z.string().optional(),
    message: z.string()
  }),
  
  execute: async ({ context }) => {
    const { value, threshold, data } = context;
    
    // Calculate how far the value is from the threshold
    const breachPercentage = ((value - threshold) / threshold) * 100;
    const isBreached = value > threshold;
    
    // Categorize severity based on breach magnitude
    let severity: 'none' | 'minor' | 'major' | 'critical' = 'none';
    if (isBreached) {
      if (breachPercentage > 50) severity = 'critical';      // >50% over threshold
      else if (breachPercentage > 20) severity = 'major';    // 20-50% over threshold
      else severity = 'minor';                                // 0-20% over threshold
    }
    
    // Find when the breach first occurred (if historical data provided)
    let breachTimestamp: string | undefined;
    if (data && isBreached) {
      const breachPoint = data.find(d => d.value > threshold);
      breachTimestamp = breachPoint?.timestamp;
    }
    
    // Generate human-readable message
    const message = isBreached 
      ? `Threshold breached by ${breachPercentage.toFixed(2)}% (${severity})`
      : `Within threshold (${breachPercentage.toFixed(2)}% below)`;

    return {
      isBreached,
      severity,
      breachPercentage,
      breachTimestamp,
      message
    };
  }
});
