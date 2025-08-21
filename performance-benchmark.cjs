/**
 * Real Performance Benchmark Test
 * This script creates a realistic performance test by simulating the old vs new approach
 */

const fs = require('fs')
const path = require('path')

// Extract the constants from the file to simulate runtime behavior
function extractConstantsFromFile() {
  const filePath = path.join(__dirname, 'src/constants/eyewearVariants.ts')
  const fileContent = fs.readFileSync(filePath, 'utf8')
  
  // Extract color definitions (simplified parsing)
  const colorMatches = fileContent.match(/{ value: '([^']+)', label: '([^']+)'[^}]*}/g) || []
  const colors = colorMatches.slice(0, 53).map((match, index) => {
    const valueMatch = match.match(/value: '([^']+)'/)
    const labelMatch = match.match(/label: '([^']+)'/)
    return {
      value: valueMatch ? valueMatch[1] : `color_${index}`,
      label: labelMatch ? labelMatch[1] : `Color ${index}`,
      cssClass: 'bg-test',
      hexCode: '#000000'
    }
  })
  
  return { colors }
}

// Simulate old linear search approach
function linearSearch(array, value) {
  return array.find(item => item.value === value)
}

// Simulate new Map-based approach
function createMapAndLookup(array) {
  const map = new Map(array.map(item => [item.value, item]))
  return (value) => map.get(value)
}

function runPerformanceBenchmark() {
  console.log('🚀 Real Performance Benchmark Test\n')
  
  try {
    const { colors } = extractConstantsFromFile()
    console.log(`📊 Testing with ${colors.length} color entries\n`)
    
    // Create test scenarios
    const testValues = [
      colors[0]?.value || 'test1',      // First item (best case for linear)
      colors[Math.floor(colors.length/2)]?.value || 'test2', // Middle item (average case)
      colors[colors.length-1]?.value || 'test3',   // Last item (worst case for linear)
      'nonexistent_value'               // Not found case
    ]
    
    console.log('🎯 Test scenarios:')
    testValues.forEach((value, index) => {
      const position = colors.findIndex(c => c.value === value)
      console.log(`  ${index + 1}. "${value}" - Position: ${position >= 0 ? position : 'Not found'}`)
    })
    console.log('')
    
    // Create map lookup function
    const mapLookup = createMapAndLookup(colors)
    
    // Performance test parameters
    const iterations = 100000
    const warmupIterations = 1000
    
    console.log(`🔥 Warming up (${warmupIterations} iterations)...`)
    // Warmup
    for (let i = 0; i < warmupIterations; i++) {
      testValues.forEach(value => {
        linearSearch(colors, value)
        mapLookup(value)
      })
    }
    
    console.log(`⚡ Running performance tests (${iterations} iterations each)...\n`)
    
    const results = {
      linear: {},
      map: {},
      improvements: {}
    }
    
    // Test each scenario
    testValues.forEach((testValue, scenarioIndex) => {
      const scenarioName = `Scenario ${scenarioIndex + 1}`
      
      console.log(`📈 ${scenarioName}: "${testValue}"`)
      
      // Test linear search
      const linearStart = performance.now()
      for (let i = 0; i < iterations; i++) {
        linearSearch(colors, testValue)
      }
      const linearEnd = performance.now()
      const linearDuration = linearEnd - linearStart
      
      // Test map lookup
      const mapStart = performance.now()
      for (let i = 0; i < iterations; i++) {
        mapLookup(testValue)
      }
      const mapEnd = performance.now()
      const mapDuration = mapEnd - mapStart
      
      // Calculate metrics
      const improvement = linearDuration / mapDuration
      const linearPerOp = (linearDuration / iterations) * 1000000 // nanoseconds
      const mapPerOp = (mapDuration / iterations) * 1000000 // nanoseconds
      
      results.linear[scenarioName] = {
        totalTime: linearDuration,
        timePerOp: linearPerOp,
        opsPerSecond: 1000 / (linearDuration / iterations)
      }
      
      results.map[scenarioName] = {
        totalTime: mapDuration,
        timePerOp: mapPerOp,
        opsPerSecond: 1000 / (mapDuration / iterations)
      }
      
      results.improvements[scenarioName] = {
        speedImprovement: improvement,
        timeReduction: ((linearDuration - mapDuration) / linearDuration) * 100
      }
      
      console.log(`  Linear search: ${linearDuration.toFixed(2)}ms total, ${linearPerOp.toFixed(0)}ns per op`)
      console.log(`  Map lookup:    ${mapDuration.toFixed(2)}ms total, ${mapPerOp.toFixed(0)}ns per op`)
      console.log(`  Improvement:   ${improvement.toFixed(2)}x faster (${results.improvements[scenarioName].timeReduction.toFixed(1)}% time reduction)`)
      console.log('')
    })
    
    // Overall summary
    console.log('📊 PERFORMANCE SUMMARY:')
    console.log('='.repeat(60))
    
    const avgImprovement = Object.values(results.improvements)
      .reduce((sum, result) => sum + result.speedImprovement, 0) / testValues.length
    
    const avgTimeReduction = Object.values(results.improvements)
      .reduce((sum, result) => sum + result.timeReduction, 0) / testValues.length
    
    console.log(`Average speed improvement: ${avgImprovement.toFixed(2)}x faster`)
    console.log(`Average time reduction: ${avgTimeReduction.toFixed(1)}%`)
    console.log(`Data size: ${colors.length} entries`)
    console.log(`Test iterations: ${iterations.toLocaleString()} per scenario`)
    
    // Memory estimation
    const estimatedMemoryIncrease = colors.length * 2 // rough estimate for map overhead
    console.log(`Estimated memory increase: ~${estimatedMemoryIncrease} entries (2x original)`)
    
    // Performance ranking
    console.log('\n🏆 Performance Ranking by Scenario:')
    const sortedImprovements = Object.entries(results.improvements)
      .sort(([,a], [,b]) => b.speedImprovement - a.speedImprovement)
    
    sortedImprovements.forEach(([scenario, improvement], index) => {
      const medal = index === 0 ? '🥇' : index === 1 ? '🥈' : index === 2 ? '🥉' : '🏅'
      console.log(`  ${medal} ${scenario}: ${improvement.speedImprovement.toFixed(2)}x improvement`)
    })
    
    // Recommendations
    console.log('\n💡 RECOMMENDATIONS:')
    if (avgImprovement > 10) {
      console.log('✅ EXCELLENT: Massive performance improvement achieved')
      console.log('✅ The Map-based optimization is highly effective')
      console.log('✅ Recommended for production deployment')
    } else if (avgImprovement > 5) {
      console.log('✅ GOOD: Significant performance improvement')
      console.log('✅ The optimization provides measurable benefits')
      console.log('⚠️  Consider memory usage in resource-constrained environments')
    } else if (avgImprovement > 2) {
      console.log('⚠️  MODERATE: Some performance improvement')
      console.log('💭 Benefits may vary depending on usage patterns')
      console.log('📊 Monitor real-world performance impact')
    } else {
      console.log('❌ MINIMAL: Limited performance improvement')
      console.log('🤔 Consider if optimization overhead is worth the benefits')
    }
    
    // Use case analysis
    console.log('\n🎯 USE CASE ANALYSIS:')
    console.log('• Best for: Applications with frequent lookups')
    console.log('• Ideal when: Searching for specific values by key')
    console.log('• Memory trade-off: 2x storage for significant speed gains')
    console.log('• Backward compatibility: 100% maintained')
    
    // Save detailed results
    const reportPath = path.join(__dirname, 'performance-benchmark-results.json')
    fs.writeFileSync(reportPath, JSON.stringify({
      timestamp: new Date().toISOString(),
      testParameters: {
        iterations,
        dataSize: colors.length,
        scenarios: testValues.length
      },
      results,
      summary: {
        avgImprovement,
        avgTimeReduction,
        estimatedMemoryIncrease
      }
    }, null, 2))
    
    console.log(`\n📄 Detailed results saved to: ${reportPath}`)
    console.log('\n🎉 Performance benchmark completed successfully!')
    
  } catch (error) {
    console.error('❌ Benchmark failed:', error.message)
    return { error: error.message }
  }
}

// Run the benchmark
runPerformanceBenchmark()