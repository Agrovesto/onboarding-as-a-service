using NomaOS.Onboarding.Core.Enums;

namespace NomaOS.Onboarding.Core.Exceptions
{
    [Serializable]
    public class NotFoundException : BaseException
    {
        public NotFoundException()
            : base(ExceptionType.NOTFOUND)
        {
        }

        public NotFoundException(string message)
            : base(ExceptionType.NOTFOUND, message)
        {
        }
    }
}
