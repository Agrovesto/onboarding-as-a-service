using NomaOS.Onboarding.Core.Enums;

namespace NomaOS.Onboarding.Core.Exceptions
{
    public class ModelNullException : BaseException
    {
        public ModelNullException()
            : base(ExceptionType.NOTFOUND) 
        {
        }

        public ModelNullException(string message)
            : base(ExceptionType.NOTFOUND) 
        {
        }
    }
}

