'use strict';
// npm test  ->  Practical 11 + Practical 12 (functional, EP, BVA) + regression
(async () => {
  const all = [];
  for (const file of ['./practical11', './practical12', './regression']) all.push(...(await require(file).run()));
  const passed = all.reduce((a, s) => a + s.passed, 0), total = all.reduce((a, s) => a + s.total, 0);
  console.log(`\n==== TOTAL: ${passed}/${total} test cases passed ====`);
  console.log('Tables saved in the test-results/ folder. For Load & Stress testing run: npm run test:load\n');
  process.exit(passed === total ? 0 : 1);
})();
