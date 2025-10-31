# KPI Diagnostic Tool

**A standalone, production-ready KPI diagnostic analysis tool for integration into Mastra agents.**

## 🎯 Overview

This tool provides comprehensive KPI diagnostic analysis with:
- **Descriptive Layer**: 2-4 lines explaining what the KPI measures and why it matters
- **Root Cause Analysis**: 4-6 sentences with specific metrics and percentages
- **Diagnostic Summary**: Comprehensive multi-paragraph analysis with business impact
- **Parent-Child KPI Analysis**: Identifies correlations and impact relationships
- **Threshold Detection**: Monitors breach status (within/approaching/breached)
- **Trend Analysis**: Detects increasing/decreasing/neutral patterns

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
      child?: [...]  // Optional child KPIs
    }
  ]
}
```

## 📋 Output Schema

```typescript
{
  success: true,
  result: {
    mode: "parent_child" | "single",
    parent_kpi: string,
    parent_trend: "increasing" | "decreasing" | "neutral",
    descriptive_layer: string,  // 2-4 lines
    child_impacts: [...],
    root_cause_summary: string,    // 4-6 sentences
    diagnostic_summary: string      // 3-5 paragraphs
  },
  metadata: {
    analysis_timestamp: string,
    kpis_analyzed: number,
    mode: string
  }
}
```

## ✅ Verified Features

```
✅ Mode detection (parent_child/single)
✅ Parent KPI analysis
✅ Trend detection
✅ Descriptive layer (2-4 lines)
✅ Root cause summary (4-6 sentences)
✅ Diagnostic summary (3-5 paragraphs)
✅ Child impact analysis
✅ Metadata tracking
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
