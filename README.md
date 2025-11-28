# KPI Diagnostic Tool

**A standalone, production-ready KPI diagnostic analysis tool for integration into Mastra agents.**

## 🎯 Overview

This tool provides comprehensive KPI diagnostic analysis with:
- **Descriptive Layer**: 2-4 lines explaining what the KPI measures and why it matters
- **Root Cause Analysis**: 4-6 sentences with specific metrics and percentages
- **Diagnostic Summary**: Comprehensive multi-paragraph analysis with business impact
- **Multi-Level Hierarchy Analysis**: Supports Parent → Child → Grandchild KPI relationships (3 levels)
- **Parent-Child KPI Analysis**: Identifies correlations and impact relationships (2 levels)
- **Cascading Impact Analysis**: Tracks how grandchildren affect children, and children affect parents
- **Threshold Detection**: Monitors breach status (within/approaching/breached) at all hierarchy levels
- **Trend Analysis**: Detects increasing/decreasing/neutral patterns across all levels

## 📁 Project Structure

```
diaganosis-experiment/
├── src/
│   ├── databases/
│   │   └── db.ts                          # PostgreSQL database client
│   └── mastra/
│       ├── index.ts                       # Mastra configuration
│       └── tools/
│           ├── index.ts                   # Tools export
│           ├── kpi-diagnostic-tool.ts     # 🎯 MAIN TOOL (standalone)
│           └── kpi-tools.ts               # Helper tools (optional)
├── .env.example                           # Environment variables template
├── package.json                           # Dependencies
└── README.md                              # This file
```

## ✅ Key Features

### Standalone Design
- **No separate agent file needed** - All logic embedded in the tool
- **Self-contained** - Uses AI SDK's `generateObject` for structured output
- **Zero dependencies** on external agents

### Production Ready
- **Guaranteed valid JSON** output using Zod schemas
- **Comprehensive error handling**
- **PostgreSQL integration** for historical data (optional)
- **Type-safe** with TypeScript

### Easy Integration
- Drop-in replacement for existing KPI tools
- Compatible with any Mastra agent
- Can be added to agent's tools array directly

## 📦 Integration into mastra-agent

### Step 1: Copy the Main Tool

```bash
cp src/mastra/tools/kpi-diagnostic-tool.ts ../mastra-agent/src/mastra/tools/
```

### Step 2: Add to Your Agent

In `mastra-agent/src/mastra/agents/deepspot.ts`:

```typescript
import { kpiDiagnosticTool } from '../tools/kpi-diagnostic-tool';

export const deepspotAgent = new Agent({
  name: "Deepspot",
  // ... other config
  tools: { 
    kpiDiagnosticTool,  // ← Add this
    // ... other tools
  },
});
```

That's it! Your agent can now perform KPI diagnostics.

## 🔧 Environment Variables

```bash
# Required: OpenAI API Key
OPENAI_API_KEY=your-openai-api-key

# Optional: PostgreSQL (if using kpi-tools.ts for historical data)
DB_HOST=your-db-host
DB_PORT=5432
DB_NAME=your-database
DB_USER=your-username
DB_PASSWORD=your-password
```

## 📊 Input Schema

### Option 1: 3-Level Hierarchy (Parent → Child → Grandchild)

```typescript
{
  kpi_data: [
    {
      parent: [
        {
          kpi_name: string,
          kpi_value: number,
          executed_at: string,  // ISO timestamp
          frequency: string,    // e.g., "daily", "weekly"
          metadata: {
            unit: string,
            threshold: number,
            department: string,
            region: string
          }
        }
      ],
      child: [
        {
          kpi: {
            kpi_name: string,
            kpi_value: number,
            executed_at: string,
            frequency: string,
            metadata: { ... }
          },
          grandchild: [
            {
              kpi_name: string,
              kpi_value: number,
              executed_at: string,
              frequency: string,
              metadata: { ... }
            }
          ]
        }
      ]
    }
  ]
}
```

### Option 2: Legacy 2-Level (Parent → Child) - Backwards Compatible

```typescript
{
  kpi_data: [
    {
      parent: [...],
      childFlat: [...]  // Flat child array (no grandchildren)
    }
  ]
}
```

### Option 3: Single KPI Analysis

```typescript
{
  kpi_data: [
    {
      parent: [...],
      child: []  // Empty or omitted
    }
  ]
}
```

## 📋 Output Schema

```typescript
{
  success: true,
  result: {
    mode: "parent_child_grandchild" | "parent_child" | "single",
    parent_kpi: string,
    parent_trend: "increasing" | "decreasing" | "neutral",
    descriptive_layer: string,  // 2-4 lines
    child_impacts: [
      {
        child_kpi: string,
        trend: "increasing" | "decreasing" | "neutral",
        impact_on_parent: "high" | "medium" | "low" | "none",
        threshold_status: "within" | "approaching" | "breached",
        grandchild_impacts: [  // NEW: Grandchild support
          {
            grandchild_kpi: string,
            trend: "increasing" | "decreasing" | "neutral",
            impact_on_child: "high" | "medium" | "low" | "none",
            impact_on_parent: "high" | "medium" | "low" | "none",
            threshold_status: "within" | "approaching" | "breached"
          }
        ]
      }
    ],
    root_cause_summary: string,    // 4-6 sentences
    diagnostic_summary: string      // 3-5 paragraphs
  },
  metadata: {
    analysis_timestamp: string,
    kpis_analyzed: number,  // Total count: parent + child + grandchild
    mode: string
  }
}
```

## ✅ Verified Features

```
✅ Mode detection (parent_child_grandchild/parent_child/single)
✅ Parent KPI analysis
✅ Child KPI analysis (2-level)
✅ Grandchild KPI analysis (3-level) - NEW!
✅ Cascading impact tracking (grandchild → child → parent)
✅ Trend detection (all hierarchy levels)
✅ Descriptive layer (2-4 lines)
✅ Root cause summary (4-6 sentences)
✅ Diagnostic summary (3-5 paragraphs)
✅ Child impact analysis with grandchild support
✅ Metadata tracking (total KPI count across all levels)
✅ Backwards compatibility (legacy childFlat format)
```

## 🧪 Testing

### Test 2-Level Hierarchy (Parent → Child)
```bash
npm run test
# or
tsx test-tool.ts
```

### Test 3-Level Hierarchy (Parent → Child → Grandchild)
```bash
tsx test-grandchild.ts
```

## 🛠 Dependencies

```json
{
  "@ai-sdk/openai": "^1.3.24",
  "@mastra/core": "latest",
  "zod": "^3.25.76"
}
```

## 📄 License

Internal use only - Deepspot AI
