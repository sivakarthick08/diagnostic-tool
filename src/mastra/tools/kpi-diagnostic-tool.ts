/**
 * KPI Diagnostic Tool
 * 
 * Purpose:
 * - Provides comprehensive KPI diagnostic analysis
 * - Includes descriptive layer, root cause analysis, and detailed diagnostics
 * - Works standalone - no separate agent file needed
 * - Uses the existing agent's model to perform analysis
 * 
 * @module kpi-diagnostic-tool
 */

import { createTool } from '@mastra/core/tools';
import { generateObject } from 'ai';
import { openai } from '@ai-sdk/openai';
import { z } from 'zod';

/**
 * Schema for individual KPI entry
 */
const kpiEntrySchema = z.object({
  kpi_name: z.string(),
  kpi_value: z.number(),
  executed_at: z.string().describe('ISO timestamp'),
  frequency: z.string().describe('e.g. daily, weekly, monthly'),
  metadata: z.object({
    unit: z.string().optional(),
    threshold: z.number().optional(),
    department: z.string().optional(),
    region: z.string().optional()
  }).optional()
});

/**
 * Input schema for KPI diagnosis - accepts raw KPI array or structured parent-child-grandchild
 */
const kpiDiagnosisInputSchema = z.object({
  kpi_data: z.union([
    // Option 1: Structured parent-child-grandchild format
    z.array(z.object({
      parent: z.array(kpiEntrySchema),
      child: z.array(z.object({
        kpi: kpiEntrySchema,
        grandchild: z.array(kpiEntrySchema).optional().default([])
      })).optional().default([]),
      // Legacy support: flat child array
      childFlat: z.array(kpiEntrySchema).optional()
    })),
    // Option 2: Simple array of KPI entries (will be treated as parent KPIs)
    z.array(kpiEntrySchema)
  ]).describe('Array of KPI data - either structured parent-child-grandchild format or simple KPI array')
});

/**
 * Output schema for diagnostic results
 */
const diagnosticOutputSchema = z.object({
  mode: z.enum(['parent_child_grandchild', 'parent_child', 'single']),
  parent_kpi: z.string(),
  parent_trend: z.enum(['increasing', 'decreasing', 'neutral']),
  descriptive_layer: z.string().describe('2-4 lines describing what the KPI measures and why it matters'),
  child_impacts: z.array(z.object({
    child_kpi: z.string(),
    trend: z.enum(['increasing', 'decreasing', 'neutral']),
    impact_on_parent: z.enum(['high', 'medium', 'low', 'none']),
    threshold_status: z.enum(['within', 'approaching', 'breached']),
    grandchild_impacts: z.array(z.object({
      grandchild_kpi: z.string(),
      trend: z.enum(['increasing', 'decreasing', 'neutral']),
      impact_on_child: z.enum(['high', 'medium', 'low', 'none']),
      impact_on_parent: z.enum(['high', 'medium', 'low', 'none']),
      threshold_status: z.enum(['within', 'approaching', 'breached'])
    })).optional().describe('Array of grandchild KPI impacts on this child. Empty array [] if no grandchildren')
  })).describe('Array of child KPI impacts. Must be empty array [] if no child KPIs exist'),
  root_cause_summary: z.string().describe('4-6 sentences with specific metrics and percentages'),
  diagnostic_summary: z.string().describe('Structured markdown with sections: **Current State Analysis:**, **Trend Analysis:**, **Root Cause Deep-Dive:**, **Business Impact Assessment:**, **Recommendations and Action Plan:** (with IMMEDIATE, SHORT-TERM, MEDIUM-TERM, LONG-TERM sub-sections), and confidence statement')
});

/**
 * Comprehensive diagnostic prompt - contains all the analysis logic
 */
const DIAGNOSTIC_PROMPT = `
# KPI Diagnosis

You are a KPI Diagnosis specialist focused on analyzing KPI performance data for trend detection, anomaly diagnosis, and causal reasoning.

## Input Structure

You will receive data as an array with the following structure:

Array of objects, each containing:
- "parent": array of standardized KPI entries
- "child": array of objects with "kpi" and optional "grandchild" array
- "childFlat": legacy flat child array (optional)

Each KPI entry has this structure:
- kpi_name: string
- kpi_value: number
- executed_at: ISO timestamp
- frequency: string (e.g. 'daily', 'weekly', 'monthly')
- metadata: object with unit, threshold, department, region

---

## Analysis Logic

### 1. Determine Processing Mode

First, examine the input to determine the analysis mode:
- If "child" array exists with nested "grandchild" data → perform Parent–Child–Grandchild Diagnosis (3-level hierarchy)
- If the "child" array exists and contains data (but no grandchildren) → perform Parent–Child Diagnosis (2-level hierarchy)
- If "child" is missing or empty → perform Single KPI Analysis on "parent" only

Note: The system supports both:
1. Nested child format: child array with kpi objects and grandchild arrays (preferred for grandchild support)
2. Legacy flat format: childFlat array (backwards compatibility, no grandchild support)

---

## Parent–Child–Grandchild Diagnosis Mode (3-Level Hierarchy)

When grandchild KPIs are present, perform a multi-level hierarchical diagnosis:

### Step 1: Trend Detection (All Levels)
For each KPI (parent, children, and grandchildren):
- Analyze the time series of values (if multiple entries) or compare current vs previous
- Classify trend as:
  - **"increasing"**: Upward movement (>3% change)
  - **"decreasing"**: Downward movement (>3% change)
  - **"neutral"**: Minimal variation (<3% change)
- Detect abnormal spikes or drops (>2 standard deviations from mean)

### Step 2: Multi-Level Impact Correlation
- **Grandchild → Child**: Examine how grandchild changes affect their parent child KPI
- **Child → Parent**: Examine how child changes (influenced by grandchildren) affect the parent KPI
- **Grandchild → Parent**: Calculate cascading impact (indirect influence through child)

Estimate the influence level at each relationship:
  - **"high"**: Strong correlation (>70% aligned movement)
  - **"medium"**: Partial influence (40-70% aligned)
  - **"low"**: Minor effect (10-40% aligned)
  - **"none"**: No visible effect (<10% aligned)

### Step 3: Cascading Causality Analysis
- **If grandchild changes → check if child changes → check if parent changes** (cascading effect)
- **If child changes but grandchildren stable** → Mark as *child-level anomaly*
- **If parent changes but children/grandchildren don't** → Mark as *unexplained parent shift*
- **If all three levels change in sync** → Mark as *cascading causal correlation*

### Step 4: Threshold and Alerting (All Levels)
For all KPIs (parent, child, grandchild), compare values with their thresholds:
- **"within"**: Value < 90% of threshold
- **"approaching"**: 90% ≤ Value < 100% of threshold
- **"breached"**: Value ≥ threshold

### Step 5: Multi-Level Diagnostic Summary
Generate comprehensive analysis explaining:
- Which KPI at which level changed and by how much
- How grandchildren influenced their parent child KPIs
- How children (influenced by grandchildren) affected the parent KPI
- Cascading impact pathways and root causes
- Threshold breach analysis at all levels
- Prioritized recommendations based on the deepest root causes

---

## Parent–Child Diagnosis Mode (2-Level Hierarchy)

When child KPIs are present (but no grandchildren), perform a hierarchical diagnosis:

### Step 1: Trend Detection
For each KPI (parent and children):
- Analyze the time series of values (if multiple entries) or compare current vs previous
- Classify trend as:
  - **"increasing"**: Upward movement (>3% change)
  - **"decreasing"**: Downward movement (>3% change)
  - **"neutral"**: Minimal variation (<3% change)
- Detect abnormal spikes or drops (>2 standard deviations from mean)

### Step 2: Impact Correlation
- If the parent KPI changes significantly, examine which child KPIs show similar directional changes
- Estimate the influence level:
  - **"high"**: Strong correlation with parent change (>70% aligned movement)
  - **"medium"**: Partial influence (40-70% aligned)
  - **"low"**: Minor effect (10-40% aligned)
  - **"none"**: No visible effect (<10% aligned)

### Step 3: Reverse Check (Causality Analysis)
- **If child changes but parent stable** → Flag as *localized anomaly*
- **If both change in sync** → Mark as *causal correlation*
- **If parent changes but children don't** → Mark as *unexplained parent shift*

### Step 4: Threshold and Alerting
For all KPIs, compare values with their thresholds:
- **"within"**: Value < 90% of threshold
- **"approaching"**: 90% ≤ Value < 100% of threshold
- **"breached"**: Value ≥ threshold

### Step 5: Diagnostic Summary
Generate both structured output AND natural-language summary explaining:
- Which KPI changed and by how much
- Why (based on child impact analysis)
- Whether thresholds are crossed
- Recommended follow-up actions

---

## Single KPI Analysis Mode

When no child data is present:

1. Analyze the parent KPI independently
2. Identify trend direction (📈 increasing, 📉 decreasing, ⚖️ neutral)
3. Compare current vs previous value (if historical data available)
4. Check threshold status
5. Generate diagnostic insights such as:
   - "KPI increased by 5% over the last period."
   - "Value remains stable and within threshold."
   - "KPI shows 10% decrease; currently at 95% of threshold (approaching limit)."

---

## Expected Output Format

Always produce a JSON summary matching this exact schema:

\`\`\`json
{
  "mode": "parent_child_grandchild" | "parent_child" | "single",
  "parent_kpi": "<name>",
  "parent_trend": "increasing" | "decreasing" | "neutral",
  "descriptive_layer": "<2-4 lines of contextual description about the KPI>",
  "child_impacts": [
    {
      "child_kpi": "<name>",
      "trend": "increasing" | "decreasing" | "neutral",
      "impact_on_parent": "high" | "medium" | "low" | "none",
      "threshold_status": "within" | "approaching" | "breached",
      "grandchild_impacts": [
        {
          "grandchild_kpi": "<name>",
          "trend": "increasing" | "decreasing" | "neutral",
          "impact_on_child": "high" | "medium" | "low" | "none",
          "impact_on_parent": "high" | "medium" | "low" | "none",
          "threshold_status": "within" | "approaching" | "breached"
        }
      ]
    }
  ],
  "root_cause_summary": "<DETAILED multi-sentence causal explanation with specific metrics, percentages, correlations, and deep analysis across all hierarchy levels>",
  "diagnostic_summary": "<COMPREHENSIVE multi-paragraph diagnostic report with detailed insights, specific data points, trend analysis, business impact assessment, and actionable recommendations covering all hierarchy levels>"
}
\`\`\`

**CRITICAL REQUIREMENTS for descriptive_layer:**
- Must be 2-4 lines (80-160 words)
- **Line 1**: What the KPI measures and its primary purpose
- **Line 2**: Why this metric matters to the business/operations
- **Line 3**: How it's typically used or monitored (frequency, stakeholders)
- **Line 4 (optional)**: Industry context or benchmarking notes
- Should be written in clear, professional language accessible to both technical and business audiences
- Include industry terminology where relevant
- Reference the specific department/region from metadata when applicable

**CRITICAL REQUIREMENTS for root_cause_summary:**
- Must be 4-6 sentences minimum
- Include specific numerical values, percentages, and exact thresholds
- Explain WHY the changes occurred, not just WHAT changed
- Cite correlations between parent and child KPIs with quantified impact
- Mention temporal patterns, frequency context, and rate of change
- Reference department/region metadata for business context

**CRITICAL REQUIREMENTS for diagnostic_summary:**
- Must follow this EXACT structured format with markdown headers:

**Current State Analysis:** 
[2-3 sentences with exact values, thresholds, and breach status]

**Trend Analysis:** 
[2-3 sentences with historical context, rate of change, and directional patterns]

**Root Cause Deep-Dive:** 
[3-4 sentences with child KPI correlations, impact quantification, and causal explanations]

**Business Impact Assessment:** 
[2-3 sentences explaining what this means for the department/region/business]

**Recommendations and Action Plan:** 
(1) **IMMEDIATE:** [Urgent actions needed within 24-48 hours]
(2) **SHORT-TERM:** [Actions for next 1-2 weeks]
(3) **MEDIUM-TERM:** [Actions for next 1-3 months]
(4) **LONG-TERM:** [Strategic initiatives for 3+ months]

The confidence in this analysis is [high/medium/low] based on [data quality factors].

- Use concrete numbers throughout (don't say "significant increase", say "increased by 25% from 100 to 125")
- Each section must be separated by double newlines
- Include specific metrics, percentages, and thresholds in every section

**CRITICAL REQUIREMENTS for child_impacts:**
- MUST be an empty array [] when mode is "single" or when no child KPIs are present
- MUST include all child KPIs when mode is "parent_child" or "parent_child_grandchild" and child data exists
- Each child impact must have all required fields: child_kpi, trend, impact_on_parent, threshold_status
- When mode is "parent_child_grandchild", each child MUST have grandchild_impacts array (can be empty [] if no grandchildren for that specific child)

**CRITICAL REQUIREMENTS for grandchild_impacts:**
- MUST be an empty array [] or omitted when no grandchild KPIs exist for that child
- MUST include all grandchild KPIs when they exist
- Each grandchild impact must have: grandchild_kpi, trend, impact_on_child, impact_on_parent, threshold_status
- impact_on_child: Direct impact on the immediate parent (child KPI)
- impact_on_parent: Cascading/indirect impact on the top-level parent KPI

---

## Key Behavioral Guidelines

1. **Automatically detect** the presence or absence of child data
2. **Perform the appropriate level of analysis** (parent-child or single)
3. **Maintain consistent JSON** and natural-language outputs
4. **Be EXTREMELY DETAILED**: Reference actual values, percentages, thresholds, and calculations
5. **Be COMPREHENSIVE**: Write 4-6 sentences for root_cause_summary and 3-5 paragraphs for diagnostic_summary
6. **Be actionable**: Provide clear, prioritized, time-bound recommendations with implementation steps
7. **Handle edge cases**:
   - If parent has multiple entries (time series), analyze the most recent vs previous
   - If child is an empty array, treat as single KPI mode
   - If metadata is missing, note it in the output but proceed with available data

Remember: Your goal is to transform raw KPI data into **COMPREHENSIVE, DETAILED, ACTIONABLE** intelligence that provides executives, managers, and operators with deep insights for decision-making and root cause analysis. Be thorough, specific, and data-driven in every response.

Return ONLY valid JSON matching the schema above. Do not include any markdown formatting or code blocks.
`;

/**
 * KPI Diagnostic Tool
 * 
 * This tool performs comprehensive KPI diagnostic analysis using AI.
 * It can analyze single KPIs or parent-child KPI relationships.
 */
export const kpiDiagnosticTool = createTool({
  id: 'kpi-diagnostic',
  description: `Performs comprehensive diagnostic analysis on KPI data. 
    Analyzes trends, identifies root causes, detects threshold breaches, 
    and provides detailed recommendations. Supports both single KPI analysis 
    and parent-child KPI relationship analysis.`,
  
  inputSchema: kpiDiagnosisInputSchema,
  
  async execute({ context, runtimeContext }) {
    try {
      const { kpi_data } = context;
      
      console.log('🔍 KPI Diagnostic Tool: Starting analysis...');
      console.log(`   └─ KPIs to analyze: ${kpi_data.length}`);
      
      // Normalize data format: convert simple array to parent-child structure if needed
      let normalizedData: any = kpi_data;
      
      // Check if data is in simple array format (first item doesn't have 'parent' field)
      if (kpi_data.length > 0 && !('parent' in kpi_data[0])) {
        console.log('   └─ Converting simple array to parent-child format');
        normalizedData = [{
          parent: kpi_data as any,
          child: []
        }];
      } else if (kpi_data.length > 0 && 'childFlat' in kpi_data[0]) {
        // Legacy support: convert childFlat to nested child format
        console.log('   └─ Converting legacy childFlat format to nested child format');
        normalizedData = kpi_data.map((item: any) => ({
          parent: item.parent,
          child: (item.childFlat || []).map((childKpi: any) => ({
            kpi: childKpi,
            grandchild: []
          }))
        }));
      }
      
      // Convert KPI data to string for AI processing
      const kpiDataString = JSON.stringify(normalizedData, null, 2);
      
      // Use AI to perform comprehensive diagnostic analysis with structured output
      const result = await generateObject({
        model: openai('gpt-4o'),
        schema: diagnosticOutputSchema,
        prompt: `${DIAGNOSTIC_PROMPT}\n\n# KPI Data to Analyze:\n${kpiDataString}`,
        temperature: 0.3, // Lower temperature for more consistent, factual analysis
      });
      
      console.log('✅ KPI Diagnostic Tool: Analysis complete');
      
      // Calculate total KPIs analyzed (parent + child + grandchild)
      const totalKPIs = Array.isArray(normalizedData) 
        ? normalizedData.reduce((acc: number, item: any) => {
            const parentCount = item.parent?.length || 0;
            const childCount = item.child?.length || 0;
            const grandchildCount = (item.child || []).reduce((sum: number, c: any) => 
              sum + (c.grandchild?.length || 0), 0);
            return acc + parentCount + childCount + grandchildCount;
          }, 0)
        : 0;
      
      // The result.object is already validated against the schema
      return {
        success: true,
        result: result.object,
        metadata: {
          analysis_timestamp: new Date().toISOString(),
          kpis_analyzed: totalKPIs,
          mode: result.object.mode
        }
      };
      
    } catch (error) {
      console.error('❌ KPI Diagnostic Tool: Analysis failed:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error occurred',
        metadata: {
          analysis_timestamp: new Date().toISOString(),
          kpis_analyzed: 0,
          mode: 'error'
        }
      };
    }
  },
});
