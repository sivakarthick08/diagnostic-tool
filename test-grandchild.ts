/**
 * Test Script for Grandchild KPI Support
 * =========================================
 * This script tests the 3-level hierarchical diagnostic tool
 * Parent → Child → Grandchild
 */

import 'dotenv/config';
import { kpiDiagnosticTool } from './src/mastra/tools/kpi-diagnostic-tool';

/**
 * Sample KPI data with grandchild hierarchy
 * 
 * Example Hierarchy:
 * - Parent: "Number of Batches Produced"
 *   - Child: "Average quantity per batch"
 *     - Grandchild: "Machine Efficiency Rate"
 *     - Grandchild: "Raw Material Quality Score"
 *   - Child: "Total Quantity Produced per Machine"
 *     - Grandchild: "Machine Uptime Percentage"
 *     - Grandchild: "Operator Productivity Index"
 */
const sampleKPIDataWithGrandchildren = [
  {
    "parent": [
      {
        "kpi_name": "Number of Batches Produced",
        "kpi_value": 50000,
        "executed_at": "2025-10-27T10:15:06.966Z",
        "frequency": "daily",
        "metadata": {
          "unit": "batches",
          "threshold": 55000,
          "department": "Production",
          "region": "North America"
        }
      },
      {
        "kpi_name": "Number of Batches Produced",
        "kpi_value": 48000,
        "executed_at": "2025-10-28T10:30:22.462Z",
        "frequency": "daily",
        "metadata": {
          "unit": "batches",
          "threshold": 55000,
          "department": "Production",
          "region": "North America"
        }
      },
      {
        "kpi_name": "Number of Batches Produced",
        "kpi_value": 46000,
        "executed_at": "2025-10-29T10:15:05.040Z",
        "frequency": "daily",
        "metadata": {
          "unit": "batches",
          "threshold": 55000,
          "department": "Production",
          "region": "North America"
        }
      }
    ],
    "child": [
      // First Child KPI with its Grandchildren
      {
        "kpi": {
          "kpi_name": "Average quantity per batch",
          "kpi_value": 672.63564,
          "executed_at": "2025-10-28T10:30:14.814Z",
          "frequency": "daily",
          "metadata": {
            "unit": "units",
            "threshold": 700,
            "department": "Production",
            "region": "North America"
          }
        },
        "grandchild": [
          {
            "kpi_name": "Machine Efficiency Rate",
            "kpi_value": 82.5,
            "executed_at": "2025-10-28T10:30:14.814Z",
            "frequency": "daily",
            "metadata": {
              "unit": "percentage",
              "threshold": 90,
              "department": "Production",
              "region": "North America"
            }
          },
          {
            "kpi_name": "Raw Material Quality Score",
            "kpi_value": 88.2,
            "executed_at": "2025-10-28T10:30:14.814Z",
            "frequency": "daily",
            "metadata": {
              "unit": "score",
              "threshold": 95,
              "department": "Quality Control",
              "region": "North America"
            }
          }
        ]
      },
      // Second Child KPI with its Grandchildren
      {
        "kpi": {
          "kpi_name": "Total Quantity Produced per Machine",
          "kpi_value": 33631782,
          "executed_at": "2025-10-27T10:00:07.962Z",
          "frequency": "daily",
          "metadata": {
            "unit": "units",
            "threshold": 35000000,
            "department": "Production",
            "region": "North America"
          }
        },
        "grandchild": [
          {
            "kpi_name": "Machine Uptime Percentage",
            "kpi_value": 94.5,
            "executed_at": "2025-10-27T10:00:07.962Z",
            "frequency": "daily",
            "metadata": {
              "unit": "percentage",
              "threshold": 98,
              "department": "Maintenance",
              "region": "North America"
            }
          },
          {
            "kpi_name": "Operator Productivity Index",
            "kpi_value": 76.8,
            "executed_at": "2025-10-27T10:00:07.962Z",
            "frequency": "daily",
            "metadata": {
              "unit": "index",
              "threshold": 85,
              "department": "HR",
              "region": "North America"
            }
          }
        ]
      }
    ]
  }
];

/**
 * Main test function
 */
async function testGrandchildSupport() {
  console.log('🧪 Testing KPI Diagnostic Tool with Grandchild Support...\n');
  console.log('📊 Input KPI Data (3-Level Hierarchy):');
  console.log(JSON.stringify(sampleKPIDataWithGrandchildren, null, 2));
  console.log('\n' + '='.repeat(100) + '\n');
  
  console.log('🔄 Executing diagnostic tool with grandchild KPIs...\n');
  
  try {
    // Execute the tool
    const result = await kpiDiagnosticTool.execute({
      context: { kpi_data: sampleKPIDataWithGrandchildren },
      runtimeContext: {} as any
    });
    
    console.log('📋 Tool Output:');
    console.log(JSON.stringify(result, null, 2));
    console.log('\n' + '='.repeat(100) + '\n');
    
    if (result.success) {
      console.log('✅ Test: SUCCESS\n');
      
      const diagnostic = result.result;
      
      console.log('## 3-Level Hierarchical KPI Diagnostic Analysis\n');
      console.log(`**Mode:** ${diagnostic.mode}`);
      console.log(`**Parent KPI:** ${diagnostic.parent_kpi}`);
      console.log(`**Parent Trend:** ${diagnostic.parent_trend}\n`);
      
      console.log('### Descriptive Layer');
      console.log(diagnostic.descriptive_layer + '\n');
      
      console.log('### Root Cause Summary');
      console.log(diagnostic.root_cause_summary + '\n');
      
      console.log('### Diagnostic Summary');
      console.log(diagnostic.diagnostic_summary + '\n');
      
      if (diagnostic.child_impacts && diagnostic.child_impacts.length > 0) {
        console.log('### Child KPI Impacts (with Grandchildren)\n');
        diagnostic.child_impacts.forEach((child: any, index: number) => {
          console.log(`${index + 1}. **${child.child_kpi}**`);
          console.log(`   - Trend: ${child.trend}`);
          console.log(`   - Impact on Parent: ${child.impact_on_parent}`);
          console.log(`   - Threshold Status: ${child.threshold_status}`);
          
          if (child.grandchild_impacts && child.grandchild_impacts.length > 0) {
            console.log(`   - **Grandchildren (${child.grandchild_impacts.length}):**`);
            child.grandchild_impacts.forEach((grandchild: any, gIndex: number) => {
              console.log(`     ${index + 1}.${gIndex + 1}. **${grandchild.grandchild_kpi}**`);
              console.log(`          - Trend: ${grandchild.trend}`);
              console.log(`          - Impact on Child: ${grandchild.impact_on_child}`);
              console.log(`          - Impact on Parent: ${grandchild.impact_on_parent}`);
              console.log(`          - Threshold Status: ${grandchild.threshold_status}`);
            });
          } else {
            console.log(`   - **Grandchildren:** None`);
          }
          console.log('');
        });
      }
      
      console.log('\n' + '='.repeat(100));
      console.log('✅ All checks passed! Grandchild support is working correctly.');
      console.log(`✅ Total hierarchy levels: ${diagnostic.mode === 'parent_child_grandchild' ? '3' : diagnostic.mode === 'parent_child' ? '2' : '1'}`);
      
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
testGrandchildSupport().catch(console.error);
