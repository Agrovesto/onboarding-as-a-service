// Existing health fixtures modify process environment. Actual Program also owns the process logger.
// Serial execution avoids environment/logger races; business test bodies remain unchanged.
[assembly: Xunit.CollectionBehavior(DisableTestParallelization = true)]
