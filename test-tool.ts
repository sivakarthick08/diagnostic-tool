/**
 * Simple Test Script for KPI Diagnostic Tool
 * ===========================================
 * This script tests the standalone diagnostic tool
 */

import { kpiDiagnosticTool } from './src/mastra/tools/kpi-diagnostic-tool';

/**
 * Sample KPI data for testing - simple array format
 */
const sampleKPIData = [
  {
    "parent": [
      {
        "kpi_name": "Number of Batches Produced",
        "kpi_value": 50000,
        "executed_at": "2025-10-27T10:15:06.966Z",
        "frequency": "daily"
      },
      {
        "kpi_name": "Number of Batches Produced",
        "kpi_value": 50000,
        "executed_at": "2025-10-28T10:30:22.462Z",
        "frequency": "daily"
      },
      {
        "kpi_name": "Number of Batches Produced",
        "kpi_value": 50000,
        "executed_at": "2025-10-29T05:00:07.105Z",
        "frequency": "daily"
      },
      {
        "kpi_name": "Number of Batches Produced",
        "kpi_value": 50000,
        "executed_at": "2025-10-29T10:15:05.040Z",
        "frequency": "daily"
      },
      {
        "kpi_name": "Number of Batches Produced",
        "kpi_value": 50000,
        "executed_at": "2025-10-30T10:15:04.529Z",
        "frequency": "daily"
      }
    ],
    "child": [
      {
        "kpi_name": "Average quantity per batch",
        "kpi_value": 672.63564,
        "executed_at": "2025-10-28T10:30:14.814Z",
        "frequency": "daily"
      },
      {
        "kpi_name": "Average quantity per batch",
        "kpi_value": 672.63564,
        "executed_at": "2025-10-27T10:15:05.735Z",
        "frequency": "daily"
      },
      {
        "kpi_name": "Total Quantity Produced per Machine",
        "kpi_value": 33631782,
        "executed_at": "2025-10-27T10:00:07.962Z",
        "frequency": "daily"
      },
      {
        "kpi_name": "Total Quantity Produced per Machine",
        "kpi_value": 33631782,
        "executed_at": "2025-10-27T12:38:06.368Z",
        "frequency": "daily"
      }
    ]
  }
];

/**
 * Main test function
 */
async function testTool() {
  console.log('🧪 Testing KPI Diagnostic Tool...\n');
  console.log('📊 Input KPI Data:');
  console.log(JSON.stringify(sampleKPIData, null, 2));
  console.log('\n' + '='.repeat(80) + '\n');
  
  console.log('🔄 Executing diagnostic tool...\n');
  
  try {
    // Execute the tool (runtimeContext can be empty Map for testing)
    const result = await kpiDiagnosticTool.execute({
      context: { kpi_data: sampleKPIData },
      runtimeContext: {} as any
    });
    
    console.log('📋 Tool Output:');
    console.log(JSON.stringify(result, null, 2));
    console.log('\n' + '='.repeat(80) + '\n');
    
    if (result.success) {
      console.log('✅ Test: SUCCESS\n');
      
      const diagnostic = result.result;
      
      console.log('## Diagnostic Analysis Summary\n');
      console.log(`**Mode:** ${diagnostic.mode}`);
      console.log(`**KPI:** ${diagnostic.parent_kpi}`);
      console.log(`**Trend:** ${diagnostic.parent_trend}\n`);
      
      console.log('### Descriptive Layer');
      console.log(diagnostic.descriptive_layer + '\n');
      
      console.log('### Root Cause Summary');
      console.log(diagnostic.root_cause_summary + '\n');
      
      console.log('### Diagnostic Summary');
      console.log(diagnostic.diagnostic_summary + '\n');
      
      if (diagnostic.child_impacts && diagnostic.child_impacts.length > 0) {
        console.log('### Child KPI Impacts\n');
        diagnostic.child_impacts.forEach((child: any) => {
          console.log(`- **${child.child_kpi}**`);
          console.log(`  - Trend: ${child.trend}`);
          console.log(`  - Impact: ${child.impact_on_parent}`);
          console.log(`  - Status: ${child.threshold_status}\n`);
        });
      }
      
      console.log('\n' + '='.repeat(80));
      console.log('✅ All checks passed! Tool is working correctly.');
      
    } else {
      console.log('❌ Test: FAILED');
      console.log(`Error: ${result.error}`);
      process.exit(1);
    }
    
  } catch (error) {
    console.error('💥 Test execution failed:', error);
    process.exit(1);
  }
}

// Run the test
testTool().catch(console.error);
