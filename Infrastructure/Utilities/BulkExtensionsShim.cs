using Microsoft.EntityFrameworkCore;
using System;
using System.Collections.Generic;
using System.Threading;
using System.Threading.Tasks;

namespace EFCore.BulkExtensions
{
    // Minimal shim for BulkConfig used in the project.
    public class BulkConfig
    {
        public int BatchSize { get; set; } = 1000;
        public int BulkCopyTimeout { get; set; } = 30;
        public bool UseTempDB { get; set; } = false;
        public bool SetOutputIdentity { get; set; } = false;
    }

    public static class BulkExtensions
    {
        // Minimal BulkInsertAsync shim that falls back to AddRange + SaveChanges.
        public static async Task BulkInsertAsync<T>(this DbContext context, IList<T> entities, BulkConfig config, CancellationToken cancellationToken = default)
            where T : class
        {
            if (entities == null || entities.Count == 0)
                return;

            // If batch size is set, insert in chunks to avoid large change sets.
            var batchSize = Math.Max(1, config?.BatchSize ?? 1000);

            for (int i = 0; i < entities.Count; i += batchSize)
            {
                var batch = new List<T>();
                for (int j = i; j < i + batchSize && j < entities.Count; j++)
                    batch.Add(entities[j]);

                context.Set<T>().AddRange(batch);
                await context.SaveChangesAsync(cancellationToken).ConfigureAwait(false);
            }
        }
    }
}
