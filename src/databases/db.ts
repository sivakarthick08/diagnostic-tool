/**
 * Database Client for KPI Diagnosis
 * ===================================
 * Provides a simple PostgreSQL connection for fetching KPI historical data.
 * Uses the same database as mastra-agent for shared KPI data.
 * 
 * @module db
 */

import pg from 'pg';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

const { Pool } = pg;

/**
 * PostgreSQL connection pool
 * Reuses connections for better performance
 */
const pool = new Pool({
  connectionString: process.env.POSTGRES_CONNECTION_STRING,
  max: 10, // Maximum number of connections in the pool
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 2000,
});

// Log successful connection
pool.on('connect', () => {
  console.log('✅ Connected to PostgreSQL for KPI diagnosis');
});

// Log errors
pool.on('error', (err) => {
  console.error('❌ PostgreSQL pool error:', err);
});

/**
 * Simple database client for executing queries
 */
export const dbClient = {
  /**
   * Execute a SQL query with parameters
   * @param query - SQL query string
   * @param params - Query parameters (optional)
   * @returns Query results
   */
  async executeQuery(query: string, params?: any[]): Promise<any[]> {
    const client = await pool.connect();
    try {
      const result = await client.query(query, params);
      return result.rows;
    } catch (error) {
      console.error('❌ Query execution failed:', error);
      throw error;
    } finally {
      client.release();
    }
  },

  /**
   * Close the connection pool
   */
  async close(): Promise<void> {
    await pool.end();
    console.log('🔌 PostgreSQL pool closed');
  }
};

/**
 * Table names used for KPI data
 */
export const KPI_ENTRIES_TABLE_NAME = 'kpi_entries';
export const KPI_EXECUTION_HISTORY_TABLE_NAME = 'kpi_execution_history';
