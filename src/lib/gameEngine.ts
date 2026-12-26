import { KeystrokeDataPoint } from '@/types';
import { generateRandomCombinations } from '@/lib/randomCombinations';


const RANDOM_STAGES: GameStageConfig[] = Array.from({ length: 10 }, (_, idx) => {
  const stageNum = idx + 1;
  const isBossStage = stageNum === 5 || stageNum === 10;
  return {
    stage: stageNum,
    title: isBossStage
      ? `⚡ BOSS ${stageNum}: Rare Combo Gauntlet`
      : `Stage ${stageNum}: Rare Key Combos`,
    targetWpm: 18 + stageNum * 3,
    targetAccuracy: Math.min(95, 88 + Math.floor(stageNum * 0.7)),
    maxAllowedErrors: stageNum <= 3 ? 6 : stageNum <= 7 ? 5 : 4,
    isBossStage,
    description:
      'Unpredictable rare digrams, shifted symbols, brackets, and numeric transitions to eliminate weak spots.',
    content: generateRandomCombinations(3 + Math.floor(stageNum / 2), 7),
  };
});



export type ArcadeCategory = 'general' | 'syntax' | 'prose' | 'reports' | 'random';

export interface GameStageConfig {
  stage: number;
  title: string;
  targetWpm: number;
  targetAccuracy: number;
  maxAllowedErrors: number;
  description: string;
  content: string;
  isBossStage?: boolean;
  sourceTrack?: string;
}

const SYNTAX_STAGES: GameStageConfig[] = [
  {
    stage: 1,
    title: 'Stage 1: Two-Pointer Array Utilities',
    targetWpm: 22,
    targetAccuracy: 90,
    maxAllowedErrors: 6,
    description: 'Warmup with clean in-place array reversal and palindrome checking.',
    content:
      'function reverseArray<T>(items: T[]): T[] {\n  let left = 0;\n  let right = items.length - 1;\n  while (left < right) {\n    const temp = items[left];\n    items[left] = items[right];\n    items[right] = temp;\n    left++;\n    right--;\n  }\n  return items;\n}\n\nfunction isPalindrome(text: string): boolean {\n  let left = 0;\n  let right = text.length - 1;\n  while (left < right) {\n    if (text[left] !== text[right]) return false;\n    left++;\n    right--;\n  }\n  return true;\n}',
  },
  {
    stage: 2,
    title: 'Stage 2: Hash Map Two-Sum & Frequency',
    targetWpm: 26,
    targetAccuracy: 91,
    maxAllowedErrors: 6,
    description: 'Single-pass O(n) complement lookup and character frequency counter.',
    content:
      'function twoSum(nums: number[], target: number): [number, number] | [] {\n  const seen = new Map<number, number>();\n  for (let i = 0; i < nums.length; i++) {\n    const complement = target - nums[i];\n    if (seen.has(complement)) {\n      return [seen.get(complement)!, i];\n    }\n    seen.set(nums[i], i);\n  }\n  return [];\n}\n\nfunction countChars(input: string): Record<string, number> {\n  const counts: Record<string, number> = {};\n  for (const ch of input) {\n    counts[ch] = (counts[ch] || 0) + 1;\n  }\n  return counts;\n}',
  },
  {
    stage: 3,
    title: 'Stage 3: Binary Search & Insertion Bound',
    targetWpm: 30,
    targetAccuracy: 92,
    maxAllowedErrors: 5,
    description: 'Overflow-safe midpoint calculation and lower-bound search.',
    content:
      'export function binarySearch(arr: number[], target: number): number {\n  let low = 0;\n  let high = arr.length - 1;\n  while (low <= high) {\n    const mid = low + Math.floor((high - low) / 2);\n    if (arr[mid] === target) return mid;\n    if (arr[mid] < target) low = mid + 1;\n    else high = mid - 1;\n  }\n  return -1;\n}\n\nexport function lowerBound(arr: number[], target: number): number {\n  let low = 0;\n  let high = arr.length;\n  while (low < high) {\n    const mid = low + Math.floor((high - low) / 2);\n    if (arr[mid] < target) low = mid + 1;\n    else high = mid;\n  }\n  return low;\n}',
  },
  {
    stage: 4,
    title: 'Stage 4: Async Retry with Exponential Backoff',
    targetWpm: 34,
    targetAccuracy: 92,
    maxAllowedErrors: 5,
    description: 'Resilient promise wrapper with delay doubling and timeout guard.',
    content:
      'function sleep(ms: number): Promise<void> {\n  return new Promise((resolve) => setTimeout(resolve, ms));\n}\n\nexport async function fetchWithRetry<T>(\n  fn: () => Promise<T>,\n  retries = 3,\n  delayMs = 200\n): Promise<T> {\n  let attempt = 0;\n  while (true) {\n    try {\n      return await fn();\n    } catch (err) {\n      attempt++;\n      if (attempt > retries) throw err;\n      await sleep(delayMs * Math.pow(2, attempt - 1));\n    }\n  }\n}',
  },
  {
    stage: 5,
    title: '⚡ BOSS I: Sliding Window & Kadane DP',
    targetWpm: 38,
    targetAccuracy: 93,
    maxAllowedErrors: 4,
    isBossStage: true,
    description: 'BOSS CHECKPOINT: Maximum subarray sum and longest unique substring.',
    content:
      'export function maxSubArray(nums: number[]): number {\n  let bestSum = nums[0];\n  let currentSum = nums[0];\n  for (let i = 1; i < nums.length; i++) {\n    currentSum = Math.max(nums[i], currentSum + nums[i]);\n    bestSum = Math.max(bestSum, currentSum);\n  }\n  return bestSum;\n}\n\nexport function lengthOfLongestSubstring(s: string): number {\n  const lastSeen = new Map<string, number>();\n  let start = 0;\n  let maxLen = 0;\n  for (let end = 0; end < s.length; end++) {\n    const ch = s[end];\n    if (lastSeen.has(ch) && lastSeen.get(ch)! >= start) {\n      start = lastSeen.get(ch)! + 1;\n    }\n    lastSeen.set(ch, end);\n    maxLen = Math.max(maxLen, end - start + 1);\n  }\n  return maxLen;\n}',
  },
  {
    stage: 6,
    title: 'Stage 6: Debounce & Throttle Schedulers',
    targetWpm: 40,
    targetAccuracy: 93,
    maxAllowedErrors: 4,
    description: 'Timer management and generic variadic closure typing.',
    content:
      'export function debounce<T extends (...args: unknown[]) => void>(\n  fn: T,\n  waitMs: number\n) {\n  let timer: ReturnType<typeof setTimeout> | null = null;\n  return (...args: Parameters<T>) => {\n    if (timer) clearTimeout(timer);\n    timer = setTimeout(() => fn(...args), waitMs);\n  };\n}\n\nexport function throttle<T extends (...args: unknown[]) => void>(\n  fn: T,\n  limitMs: number\n) {\n  let lastRun = 0;\n  return (...args: Parameters<T>) => {\n    const now = Date.now();\n    if (now - lastRun >= limitMs) {\n      lastRun = now;\n      fn(...args);\n    }\n  };\n}',
  },
  {
    stage: 7,
    title: 'Stage 7: Stack Parser & Min-Stack Class',
    targetWpm: 43,
    targetAccuracy: 94,
    maxAllowedErrors: 4,
    description: 'Heavy bracket matching and constant-time minimum tracking.',
    content:
      'function isValidBrackets(s: string): boolean {\n  const stack: string[] = [];\n  const pairs: Record<string, string> = { ")": "(", "]": "[", "}": "{" };\n  for (const ch of s) {\n    if (ch in pairs) {\n      if (stack.pop() !== pairs[ch]) return false;\n    } else {\n      stack.push(ch);\n    }\n  }\n  return stack.length === 0;\n}\n\nclass MinStack {\n  private values: number[] = [];\n  private mins: number[] = [];\n\n  push(val: number): void {\n    this.values.push(val);\n    const prevMin = this.mins.length > 0 ? this.mins[this.mins.length - 1] : val;\n    this.mins.push(Math.min(val, prevMin));\n  }\n\n  pop(): number | undefined {\n    this.mins.pop();\n    return this.values.pop();\n  }\n\n  getMin(): number | undefined {\n    return this.mins[this.mins.length - 1];\n  }\n}',
  },
  {
    stage: 8,
    title: 'Stage 8: BFS & DFS Graph Traversals',
    targetWpm: 46,
    targetAccuracy: 94,
    maxAllowedErrors: 3,
    description: 'Adjacency-list queue and recursive depth-first traversal.',
    content:
      'function bfsTraversal(graph: Map<string, string[]>, start: string): string[] {\n  const visited = new Set<string>([start]);\n  const queue: string[] = [start];\n  const order: string[] = [];\n  while (queue.length > 0) {\n    const node = queue.shift()!;\n    order.push(node);\n    for (const next of graph.get(node) ?? []) {\n      if (!visited.has(next)) {\n        visited.add(next);\n        queue.push(next);\n      }\n    }\n  }\n  return order;\n}\n\nfunction dfsTraversal(graph: Map<string, string[]>, start: string): string[] {\n  const visited = new Set<string>();\n  const order: string[] = [];\n  const visit = (node: string) => {\n    if (visited.has(node)) return;\n    visited.add(node);\n    order.push(node);\n    for (const next of graph.get(node) ?? []) visit(next);\n  };\n  visit(start);\n  return order;\n}',
  },
  {
    stage: 9,
    title: 'Stage 9: Merge Intervals & Top-K Frequent',
    targetWpm: 50,
    targetAccuracy: 95,
    maxAllowedErrors: 3,
    description: 'Comparator sorting, tuple boundary merging, and map ranking.',
    content:
      'function mergeIntervals(intervals: [number, number][]): [number, number][] {\n  if (intervals.length <= 1) return intervals;\n  intervals.sort((a, b) => a[0] - b[0]);\n  const merged: [number, number][] = [intervals[0]];\n  for (const [start, end] of intervals.slice(1)) {\n    const last = merged[merged.length - 1];\n    if (start <= last[1]) last[1] = Math.max(last[1], end);\n    else merged.push([start, end]);\n  }\n  return merged;\n}\n\nfunction topKFrequent(nums: number[], k: number): number[] {\n  const freq = new Map<number, number>();\n  for (const n of nums) freq.set(n, (freq.get(n) || 0) + 1);\n  return Array.from(freq.entries())\n    .sort((a, b) => b[1] - a[1])\n    .slice(0, k)\n    .map(([value]) => value);\n}',
  },
  {
    stage: 10,
    title: '👑 GRANDMASTER BOSS: LRU Cache & Event Bus',
    targetWpm: 55,
    targetAccuracy: 96,
    maxAllowedErrors: 3,
    isBossStage: true,
    description: 'FINAL BOSS: Full O(1) LRU Cache with typed event emission hooks.',
    content:
      'class LRUCache<K, V> {\n  private map = new Map<K, V>();\n  constructor(private capacity: number) {}\n\n  get(key: K): V | undefined {\n    if (!this.map.has(key)) return undefined;\n    const val = this.map.get(key)!;\n    this.map.delete(key);\n    this.map.set(key, val);\n    return val;\n  }\n\n  put(key: K, value: V): void {\n    if (this.map.has(key)) {\n      this.map.delete(key);\n    } else if (this.map.size >= this.capacity) {\n      const oldest = this.map.keys().next().value;\n      if (oldest !== undefined) this.map.delete(oldest);\n    }\n    this.map.set(key, value);\n  }\n\n  has(key: K): boolean {\n    return this.map.has(key);\n  }\n\n  clear(): void {\n    this.map.clear();\n  }\n}',
  },
];

const PROSE_STAGES: GameStageConfig[] = [
  {
    stage: 1,
    title: 'Stage 1: Morning at the Observatory',
    targetWpm: 30,
    targetAccuracy: 92,
    maxAllowedErrors: 6,
    description: 'Establish calm, even keystroke cadence across two narrative paragraphs.',
    content:
      'Every October, when the monsoon clouds finally retreated beyond the northern ridge, Arthur climbed the spiral iron staircase of the old observatory with a brass thermos and a leather-bound ledger. Built in 1894 by a retired cartographer, the dome still turned on greased iron rollers whenever the wind shifted off the river valley.\n\nInside, the air smelled faintly of cedar oil, damp stone, and cold brass. Arthur wiped condensation from the primary lens, adjusted the counterweight by half a turn, and waited for Saturn to clear the silhouette of the banyan trees.',
  },
  {
    stage: 2,
    title: 'Stage 2: The Coastal Beacon',
    targetWpm: 35,
    targetAccuracy: 93,
    maxAllowedErrors: 6,
    description: 'Maintain smooth rhythm across punctuation and compound clauses.',
    content:
      'For thirty-two winters, Clara maintained the Fresnel lens at Point Sable without missing a single rotation of the clockwork drive. Every evening at dusk, she wound the heavy iron weights by hand, trimmed the wicks, and checked the brass barometer mounted beside the narrow salt-streaked window.\n\nShips passing through the outer channel knew the rhythm of her lamp by heart: two long white flashes followed by ten seconds of darkness. Harbor masters petitioned to keep the tower lit by hand, arguing that no machine could read an approaching squall the way Clara read the swell.',
  },
  {
    stage: 3,
    title: 'Stage 3: Shifting River Channels',
    targetWpm: 40,
    targetAccuracy: 93,
    maxAllowedErrors: 5,
    description: 'Flowing descriptive prose testing mid-sentence pace control.',
    content:
      'Before satellite altimetry mapped every tributary across the Gangetic plain, river surveyors traveled by flat-bottomed wooden skiff with sounding poles, brass compasses, and waterproof ink. Each July, heavy rains reshaped sandbars overnight, erasing islands that had stood for a decade and carving fresh channels through silt and bamboo groves.\n\nRohan spent six seasons charting those shifting waterways, anchoring at dusk beside brick ghats where ferrymen traded news of upstream floods over clay cups of spiced tea. Every margin carried dated annotations noting current velocity, bank erosion, and exact channel depth.',
  },
  {
    stage: 4,
    title: 'Stage 4: The Watchmaker Bench',
    targetWpm: 44,
    targetAccuracy: 94,
    maxAllowedErrors: 5,
    description: 'Precision vocabulary with semicolons and fine rhythmic shifts.',
    content:
      'At the back of the workshop on Karlova Street, seventeen pendulum clocks ticked out of phase, filling the room with a shifting polyrhythm that sounded like rain striking copper gutters. Master Novak never allowed digital timers near his bench; accuracy, he insisted, was a matter of balance and patience.\n\nEach evening, he opened his velvet-lined tray of miniature screwdrivers, oiled brass pivots with a single droplet on the tip of a needle, and listened for the quiet click that told him an escapement had found its true beat again.',
  },
  {
    stage: 5,
    title: '⚡ BOSS I: Acoustic Stillness',
    targetWpm: 48,
    targetAccuracy: 95,
    maxAllowedErrors: 4,
    isBossStage: true,
    description: 'BOSS CHECKPOINT: Three-paragraph analytical prose with tighter error limits.',
    content:
      'Modern cities are engineered for velocity rather than contemplation, layering concrete, glass, and steel into vertical corridors that amplify every footstep and distant siren. Yet across centuries of civic design, the most enduring public spaces have always been those that deliberately carved out pockets of stillness.\n\nConsider the proportions of a traditional reading room: high vaulted ceilings that dissipate ambient murmur, thick oak tables that absorb vibration, and tall clerestory windows angled to admit diffused northern light without harsh glare.\n\nTo design a quiet space is not merely to exclude noise; it is to construct an atmosphere where thought can hear itself unfold without interruption, honoring the slow cadence required for genuine mastery.',
  },
  {
    stage: 6,
    title: 'Stage 6: Silverpoint & Starlight',
    targetWpm: 52,
    targetAccuracy: 95,
    maxAllowedErrors: 4,
    description: 'High-speed descriptive endurance across longer sentences.',
    content:
      'Each drawing required forty minutes of motionless concentration as the Earth rotated beneath the crosshair eyepiece. He recorded atmospheric banding, shadow angles across the Cassini division, and subtle shifts in moon positions with a sharpened silverpoint pencil that never smudged against damp rag paper.\n\nWhile younger astronomers down at the university relied on automated arrays and fiber-optic spectrometers, Arthur preferred sketching the rings by hand under the glow of a red-filtered lantern, trusting patience and direct observation above glowing monitors.',
  },
  {
    stage: 7,
    title: 'Stage 7: Winter Gale Watch',
    targetWpm: 56,
    targetAccuracy: 95,
    maxAllowedErrors: 4,
    description: 'Crisp consonant clusters and rapid word transitions.',
    content:
      'During December gales, spray broke sixty feet high against the granite gallery, coating the storm panes in translucent rime that had to be scraped clear every two hours with a copper blade. Down in the watch room, a cast-iron stove crackled with driftwood planks while the anemometer spun outside.\n\nIn calmer hours between watches, Clara cataloged sea glass by hue, pressed coastal wildflowers between sheets of blotting paper, and kept detailed weather chronicles in bound folio notebooks that oceanographers still consult decades later.',
  },
  {
    stage: 8,
    title: 'Stage 8: Field Bearings by Lamplight',
    targetWpm: 60,
    targetAccuracy: 96,
    maxAllowedErrors: 3,
    description: 'Complex geographic terms and hyphenated compound modifiers.',
    content:
      'At night, by the steady flame of a hurricane lamp, Rohan transferred raw field bearings onto linen-backed vellum sheets, cross-hatching shoals in red ink and deep water in cobalt wash. Local river pilots relied on his seasonal folio updates to guide grain barges safely past submerged timber and shifting mudflats.\n\nYears later, when civil engineers laid foundations for new railway bridges across the delta, they discovered that his hand-drawn soundings predicted seasonal scour patterns with uncanny precision across nearly every bend.',
  },
  {
    stage: 9,
    title: 'Stage 9: The Anatomy of Deep Focus',
    targetWpm: 64,
    targetAccuracy: 96,
    maxAllowedErrors: 3,
    description: 'Sustained cognitive endurance across dense analytical prose.',
    content:
      'Acoustic engineers point out that true quietude is rarely total silence; rather, it is the absence of abrupt, unpredictable transients. A steady background cadence—the rustle of turning pages, the faint tick of a wall regulator, or rain against leaded glass—creates an auditory horizon that anchors focus.\n\nConversely, contemporary open-plan workspaces treat human attention as an inexhaustible utility, exposing cognitive work to constant visual motion and unbuffered conversation. When every peripheral movement triggers an involuntary orienting reflex, deep analytical synthesis becomes difficult to sustain.',
  },
  {
    stage: 10,
    title: '👑 GRANDMASTER BOSS: Dawn Over the Ridge',
    targetWpm: 70,
    targetAccuracy: 97,
    maxAllowedErrors: 3,
    isBossStage: true,
    description: 'FINAL BOSS: Three-paragraph literary finale at 70 WPM and 97% accuracy.',
    content:
      'Around two in the morning, a freight train always rumbled through the gorge three miles east, vibrating the floorboards just enough to blur a star trail into a tiny comma of light. Arthur would pause, pour half a cup of spiced tea from his thermos, and listen to the owls calling across the cedar grove.\n\nAn hour later, the lantern wick burned down to a warm amber bead, casting long lattice shadows across the plaster wall. He closed his brass dividers carefully beside the open chart, satisfied that the night had yielded another clean page of measurements.\n\nBy dawn, mist crept across the courtyard below, swallowing the gravel path and paling the eastern horizon to slate gray. Up beneath the open shutter, however, the sky remained crisp as cut crystal, and every line recorded in his ledger felt like a quiet conversation across centuries.',
  },
];

const REPORT_STAGES: GameStageConfig[] = [
  {
    stage: 1,
    title: 'Stage 1: Incident Executive Summary',
    targetWpm: 30,
    targetAccuracy: 92,
    maxAllowedErrors: 6,
    description: 'Crisp postmortem briefing with timestamps and latency metrics.',
    content:
      '1. EXECUTIVE SUMMARY\nAt 03:14 UTC on Tuesday, automated health probes detected a 420ms p99 latency spike across the ap-south-1 edge routing tier. The degradation persisted for eighteen minutes and impacted approximately 14 percent of authenticated API requests before traffic was drained to healthy secondary zones.\n\n2. CUSTOMER IMPACT\nRead-only dashboard queries remained available with minor delays, while write mutations experienced intermittent gateway timeouts until automatic retry policies absorbed the queue backlog.',
  },
  {
    stage: 2,
    title: 'Stage 2: Telemetry Study Overview',
    targetWpm: 35,
    targetAccuracy: 93,
    maxAllowedErrors: 6,
    description: 'Technical research abstract with numerical findings.',
    content:
      '1. STUDY OVERVIEW\nBetween October and December, our telemetry pipeline captured 4,200 complete typing sessions across software engineers, technical writers, and undergraduate computer science cohorts. Each session logged sub-millisecond inter-key intervals and sustained fatigue drift.\n\n2. OBSERVED BASELINES\nPlain English prose consistently produced 28 percent higher peak throughput than source code blocks containing nested brackets, shift-key symbols, and frequent newline indentation jumps.',
  },
  {
    stage: 3,
    title: 'Stage 3: Root Cause Correlation',
    targetWpm: 40,
    targetAccuracy: 93,
    maxAllowedErrors: 5,
    description: 'Database and cache invalidation diagnostics.',
    content:
      '2. ROOT CAUSE ANALYSIS\nPost-incident log correlation traced the bottleneck to a misconfigured TTL override deployed during routine schema migration. Instead of staggering key expirations across edge nodes, the override invalidated 1.4 million cached session profiles simultaneously.\n\n3. CASCADING EFFECT\nThe resulting thundering herd saturated primary database connection pools within forty-two seconds, elevating CPU utilization from 34 percent to 98 percent across both active writer replicas.',
  },
  {
    stage: 4,
    title: 'Stage 4: Consensus Election Stability',
    targetWpm: 44,
    targetAccuracy: 94,
    maxAllowedErrors: 5,
    description: 'Distributed systems timing and failover analysis.',
    content:
      '2. LEADER ELECTION STABILITY\nRandomized election timeouts configured between 150ms and 300ms prevented split-brain oscillations during transient packet drops while maintaining sub-second leader failover when the primary node was completely partitioned.\n\n3. HEARTBEAT TUNING\nReducing heartbeat intervals to 40ms cut failure detection latency in half with less than 1.2 percent additional control-plane bandwidth overhead across five-node clusters.',
  },
  {
    stage: 5,
    title: '⚡ BOSS I: Quantized Inference Profile',
    targetWpm: 48,
    targetAccuracy: 95,
    maxAllowedErrors: 4,
    isBossStage: true,
    description: 'BOSS CHECKPOINT: GPU memory bandwidth and VRAM telemetry report.',
    content:
      '2. MEMORY FOOTPRINT REDUCTION\nApplying group-wise 4-bit quantization reduced static model weight footprint by 3.4x without measurable degradation in downstream reasoning or code synthesis accuracy. Once context windows expanded past 8,192 tokens, dynamic key-value cache allocation accounted for 68 percent of VRAM.\n\n3. THROUGHPUT BENCHMARK\nWith continuous batching enabled on 24GB hardware, median token generation throughput rose from 46 to 118 tokens per second while keeping tail latency under 290ms.',
  },
  {
    stage: 6,
    title: 'Stage 6: Token Rotation Audit',
    targetWpm: 52,
    targetAccuracy: 95,
    maxAllowedErrors: 4,
    description: 'Security compliance findings with hyphenated HTTP headers.',
    content:
      '2. TOKEN LIFETIME AND STORAGE COMPLIANCE\nAll 34 audited services confirmed full adoption of short-lived JWT access tokens paired with HTTP-only, Secure, SameSite-Strict refresh cookies. Average access token lifetime was reduced from 24 hours to 15 minutes.\n\n3. REVOCATION VERIFICATION\nAutomated staging tests verified that compromised refresh tokens triggered immediate family-wide revocation within 120ms across every regional authentication gateway.',
  },
  {
    stage: 7,
    title: 'Stage 7: Replication Throughput Analysis',
    targetWpm: 56,
    targetAccuracy: 95,
    maxAllowedErrors: 4,
    description: 'High-density storage and RPC batching benchmarks.',
    content:
      '3. REPLICATION THROUGHPUT AND STORAGE BOTTLENECKS\nUnder peak write contention of 9,200 committed log entries per second, batched AppendEntries RPCs reduced network serialization overhead by 61 percent compared to unbatched replication on NVMe nodes.\n\n4. DISK FLUSH LATENCY\nGrouping write-ahead log fsync calls across 4ms windows stabilized p99 commit latency at 11.4ms during sustained compaction cycles.',
  },
  {
    stage: 8,
    title: 'Stage 8: Paged Attention Scaling',
    targetWpm: 60,
    targetAccuracy: 96,
    maxAllowedErrors: 3,
    description: 'Batch concurrency metrics under heavy numerical density.',
    content:
      '3. PAGED ATTENTION AND BATCH SCALING\nReplacing contiguous tensor pre-allocation with paged attention blocks eliminated external memory fragmentation across variable-length prompts. Concurrent batch capacity increased from 16 to 64 active streams on a single 24GB GPU.\n\n4. CACHE HIT EFFICIENCY\nShared prefix caching further lowered redundant prefill computation by 44 percent on multi-turn assistant workloads with repeating system instructions.',
  },
  {
    stage: 9,
    title: 'Stage 9: Preventive Safeguards',
    targetWpm: 64,
    targetAccuracy: 96,
    maxAllowedErrors: 3,
    description: 'Action items and automated circuit-breaker thresholds.',
    content:
      '4. PREVENTIVE ACTION ITEMS\nPermanent safeguards now enforce randomized jitter on cache TTL windows, automated circuit-breaker thresholds whenever origin CPU utilization exceeds 75 percent for ninety seconds, and mandatory staging load tests prior to global configuration rollouts.\n\n5. ROLLOUT VERIFICATION\nCanary deployments will progress through 5 percent, 25 percent, and 100 percent traffic gates with automated rollback hooks tied directly to p99 latency alarms.',
  },
  {
    stage: 10,
    title: '👑 GRANDMASTER BOSS: Full Incident Briefing',
    targetWpm: 70,
    targetAccuracy: 97,
    maxAllowedErrors: 3,
    isBossStage: true,
    description: 'FINAL BOSS: Three-section engineering postmortem at 70 WPM and 97% accuracy.',
    content:
      '3. MITIGATION AND RECOVERY\nOn-call engineers isolated the faulty configuration flag at 03:22 UTC and shifted read-heavy endpoints to dedicated replica pools. Baseline throughput of 14,500 requests per second was fully restored by 03:32 UTC with zero data loss.\n\n4. DEPLOYMENT SUMMARY\nEnd-to-end time-to-first-token dropped from 310ms to 94ms on 2,048-token prompts, and steady-state decode throughput reached 142 tokens per second across all production inference nodes.\n\n5. SIGN-OFF STATUS\nAll remediation tickets are verified in production telemetry, alert thresholds have been calibrated, and follow-up resilience drills are scheduled for the next quarterly review cycle.',
  },
];

/**
 * Central registry of all concrete category campaigns.
 * Adding a new category here automatically includes it in the 'general' mixed bag.
 */
export const STAGE_REGISTRY: Record<string, GameStageConfig[]> = {
  syntax: SYNTAX_STAGES,
  prose: PROSE_STAGES,
  reports: REPORT_STAGES,
  random: RANDOM_STAGES,
};

/**
 * Builds a 10-stage jumbled campaign by randomly picking a stage from any
 * registered category at each difficulty tier (1..10).
 */
export function buildGeneralStages(): GameStageConfig[] {
  const trackEntries = Object.entries(STAGE_REGISTRY);
  const maxStages = Math.max(...trackEntries.map(([, list]) => list.length));

  const mixed: GameStageConfig[] = [];

  for (let i = 0; i < maxStages; i++) {
    const candidates = trackEntries
      .filter(([, list]) => Boolean(list[i]))
      .map(([trackName, list]) => ({ trackName, config: list[i] }));

    const picked =
      candidates[Math.floor(Math.random() * candidates.length)] || candidates[0];

    const cleanName =
      picked.config.title.split(':')[1]?.trim() || picked.config.title;

    mixed.push({
      ...picked.config,
      stage: i + 1,
      sourceTrack: picked.trackName,
      title: picked.config.isBossStage
        ? `⚡ BOSS ${i + 1} [${picked.trackName.toUpperCase()}]: ${cleanName}`
        : `Stage ${i + 1} [${picked.trackName.toUpperCase()}]: ${cleanName}`,
    });
  }

  return mixed;
}

export function getStagesForCategory(category?: string): GameStageConfig[] {
  if (category === 'general') return buildGeneralStages();
  if (category && STAGE_REGISTRY[category]) return STAGE_REGISTRY[category];
  return SYNTAX_STAGES;
}

export const STAGE_CONFIGS: GameStageConfig[] = SYNTAX_STAGES;

export function identifyWeakDigrams(
  telemetry: KeystrokeDataPoint[],
  topN: number = 4
): string[] {
  if (!telemetry || telemetry.length < 2) return ['th', 'er', 'in', 'st'];

  const digramStats: Record<
    string,
    { totalLatency: number; count: number; errors: number }
  > = {};

  for (let i = 1; i < telemetry.length; i++) {
    const prevPoint = telemetry[i - 1] as any;
    const currPoint = telemetry[i] as any;

    const prevChar: string =
      prevPoint.expectedChar || prevPoint.expected || prevPoint.char || '';
    const currChar: string =
      currPoint.expectedChar || currPoint.expected || currPoint.char || '';
    const typedChar: string = typedCharFromPoint(currPoint);

    if (
      !prevChar ||
      !currChar ||
      !/[a-zA-Z]/.test(prevChar) ||
      !/[a-zA-Z]/.test(currChar)
    ) {
      continue;
    }

    const digram = (prevChar + currChar).toLowerCase();
    const latency = Math.min(currPoint.timestamp - prevPoint.timestamp, 1500);

    if (!digramStats[digram]) {
      digramStats[digram] = { totalLatency: 0, count: 0, errors: 0 };
    }

    digramStats[digram].totalLatency += latency;
    digramStats[digram].count += 1;

    if (typedChar !== currChar) {
      digramStats[digram].errors += 1;
    }
  }

  const rankedDigrams = Object.entries(digramStats)
    .map(([digram, stat]) => {
      const avgLatency = stat.totalLatency / stat.count;
      const penaltyScore = avgLatency + (stat.errors / stat.count) * 250;
      return { digram, penaltyScore };
    })
    .sort((a, b) => b.penaltyScore - a.penaltyScore);

  const topWeak = rankedDigrams.slice(0, topN).map((d) => d.digram);
  return topWeak.length > 0 ? topWeak : ['th', 'in', 're', 'st'];
}

function typedCharFromPoint(point: any): string {
  return point.typedChar || point.actual || point.key || '';
}

const REAL_WORD_BANK = [
  'function', 'return', 'const', 'export', 'import', 'async', 'await', 'string',
  'number', 'boolean', 'interface', 'struct', 'vector', 'matrix', 'pointer',
  'binary', 'search', 'merge', 'sort', 'graph', 'queue', 'stack', 'cache',
  'memory', 'latency', 'throughput', 'cluster', 'packet', 'stream', 'socket',
  'thread', 'kernel', 'system', 'server', 'client', 'router', 'gateway',
  'observatory', 'lantern', 'horizon', 'current', 'channel', 'anchor', 'rhythm',
  'silence', 'balance', 'compass', 'ledger', 'chamber', 'granite', 'weather',
  'through', 'between', 'another', 'without', 'together', 'pattern', 'measure',
];

export function generateProceduralDrill(
  weakDigrams: string[],
  stage: number
): string {
  const matchedWords = new Set<string>();

  for (const digram of weakDigrams) {
    const matches = REAL_WORD_BANK.filter((w) => w.includes(digram));
    if (matches.length > 0) {
      matches.forEach((m) => matchedWords.add(m));
    } else {
      REAL_WORD_BANK.slice(0, 6).forEach((m) => matchedWords.add(m));
    }
  }

  const pool = Array.from(matchedWords);
  const drillLength = 18 + stage * 2;
  const result: string[] = [];

  for (let i = 0; i < drillLength; i++) {
    result.push(pool[i % pool.length]);
  }

  return result.sort(() => Math.random() - 0.5).join(' ');
}