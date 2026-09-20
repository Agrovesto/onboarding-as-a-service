using NomaOS.Onboarding.Core.Enums;

namespace NomaOS.Onboarding.Core.Exceptions
{
    [Serializable]
    public class AlreadyExistException : BaseException
    {
        public AlreadyExistException()
            : base(ExceptionType.OPERATION_FAILED)
        {
        }
        public AlreadyExistException(string message)
            : base(ExceptionType.OPERATION_FAILED, message)
        {
        }
    }
}
