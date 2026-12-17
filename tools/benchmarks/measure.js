// Keep the last result observable, without assertions, hashing or logging
// inside the measured operation. Only use this for synchronous workloads.
export async function measure(bench, name, operation) {
  let result;
  await bench(name, () => {
    result = operation();
  }).run();
  return result;
}
