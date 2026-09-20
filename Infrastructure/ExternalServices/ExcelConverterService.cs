using NomaOS.Onboarding.Core.Exceptions;
using NomaOS.Onboarding.Core.Interfaces.Repositories;
using NomaOS.Onboarding.Core.Interfaces.Services;
using NomaOS.Onboarding.Core.Models.Businesses;
using NomaOS.Onboarding.Core.Models.Common;
using NomaOS.Onboarding.Core.V2.Onboarding;
using NomaOS.Onboarding.Infrastructure.Entities.Common;
using NomaOS.Onboarding.Infrastructure.Logic.Repositories;
using ClosedXML.Excel;
using DocumentFormat.OpenXml.Spreadsheet;
using iTextSharp.text;
using iTextSharp.text.pdf;
using Microsoft.AspNetCore.Http;
using OfficeOpenXml;
using Document = iTextSharp.text.Document;

namespace NomaOS.Onboarding.Infrastructure.ExternalServices
{
    public class ExcelConverterService : IExcelConverterService
    {
        public List<BulkOnboardingExcelRow> BulkParseExcel(Stream fileStream)
        {
            throw new NotImplementedException();
        }

        public byte[] ConvertFarmerDetailsToExcel(IEnumerable<FarmerModel> farmers)
        {
            throw new NotImplementedException();
        }

        public byte[] ConvertFarmerDetailsToPdf(IEnumerable<FarmerModel> farmers)
        {
            throw new NotImplementedException();
        }

        public byte[] ConvertFarmerTransactionsToExcel(IEnumerable<FarmerSalesTrackerModel> farmers)
        {
            throw new NotImplementedException();
        }

        public byte[] ConvertFarmerTransactionsToPdf(IEnumerable<FarmerSalesTrackerModel> farmers)
        {
            throw new NotImplementedException();
        }

        public byte[] ConvertSubscriptionToExcel(IEnumerable<BundleSubscriptionInterestModel> farmers)
        {
            throw new NotImplementedException();
        }

        public byte[] ConvertSubscriptionToPDF(IEnumerable<BundleSubscriptionInterestModel> farmers)
        {
            throw new NotImplementedException();
        }

        public Task<(List<UserModel> ValidItems, List<(int Row, string ErrorMessage)> Errors)> ExtractFarmersFromExcel(Stream content, BusinessRegistrationArgs args)
        {
            throw new NotImplementedException();
        }

        public Task<byte[]> GenerateFarmerExcel(List<FarmerDetailDto> farmers)
        {
            throw new NotImplementedException();
        }

        public List<BulkOnboardingExcelRow> ParseExcel(Stream fileStream)
        {
            throw new NotImplementedException();
        }
    }
}
