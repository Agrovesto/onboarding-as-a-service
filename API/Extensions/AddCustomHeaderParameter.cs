

// This file adds a Swagger operation filter when Swashbuckle & Microsoft.OpenApi are available.
// It is excluded from the build by default to avoid requiring those optional packages.
#if SWAGGER
using System.Collections.Generic;
using Microsoft.OpenApi.Models;
using Swashbuckle.AspNetCore.SwaggerGen;

namespace NomaOS.Onboarding.API.Extensions
{
    public class AddCustomHeaderParameter : IOperationFilter
    {
        public void Apply(OpenApiOperation operation, OperationFilterContext context)
        {
            if (operation.Parameters == null)
                operation.Parameters = new List<OpenApiParameter>();

            operation.Parameters.Add(new OpenApiParameter
            {
                Name = "Domain",
                In = ParameterLocation.Header,
                Required = false,
                Schema = new OpenApiSchema
                {
                    Type = "string"
                },
                Description = "Your custom header description"
            });
        }
    }
}
#endif
