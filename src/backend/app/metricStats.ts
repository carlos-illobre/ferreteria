// One indicator's samples in one hour (ADR-0024 §2): count, sum, max and a histogram of fixed buckets for an
// approximate p95. Two buckets per power of two: bucket i (from 1) holds values below 2^(i/2), so a p95 read
// from them is off by less than 42 %; bucket 0 holds zero.
export interface MetricStats {
  count: number;
  sum: number;
  max: number;
  // Counts per bucket, up to the last one used.
  buckets: number[];
}

const bucketOf = (value: number): number => (value < 1 ? 0 : Math.floor(2 * Math.log2(value)) + 1);

const addBuckets = (a: number[], b: number[]): number[] =>
  Array.from({ length: Math.max(a.length, b.length) }, (_, i) => (a[i] ?? 0) + (b[i] ?? 0));

const merge = (a: MetricStats, b: MetricStats): MetricStats => ({
  count: a.count + b.count,
  sum: a.sum + b.sum,
  max: Math.max(a.max, b.max),
  buckets: addBuckets(a.buckets, b.buckets),
});

// The stats of one sample, rounded to an integer like the columns of metric_hour.
const ofSample = (sample: number): MetricStats => {
  const value = Math.round(sample);
  const buckets = Array.from({ length: bucketOf(value) + 1 }, (_, i) => (i === bucketOf(value) ? 1 : 0));
  return { count: 1, sum: value, max: value, buckets };
};

export const metricStats = { merge, ofSample };
