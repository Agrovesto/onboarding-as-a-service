using NomaOS.Onboarding.Core.Models.Common;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace NomaOS.Onboarding.Core.Interfaces.Services
{
    public interface INotificationService
    {
        Task<(TermiiResponse response, bool status)> HandleTermiiSMS(TermiiSmsRequest request,string businessCode);
        Task<(SMSResponseModel response, bool status)> HandleWhisperSMS(WhisperSMSModel request);
        Task SendEmailAsync(string destination, string subject, string message);
        Task SendSmsAsync(string destination, string message, string businessCode);
    }
}
