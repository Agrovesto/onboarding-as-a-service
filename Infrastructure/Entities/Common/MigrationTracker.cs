using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;
using System.Text;

namespace Infrastructure.Entities.Common
{
    public class MigrationTracker
    {
        [Key]
        [DatabaseGenerated(DatabaseGeneratedOption.Identity)]
        public long Id { get; set; }
        public long BusinessId { get; set; }
        public string Name { get; set; }
        public bool Completed { get; set; }
        public DateTimeOffset RunOn { get; set; }
    }

}
