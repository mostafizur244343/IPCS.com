using System.ComponentModel.DataAnnotations;

namespace IPCS_Model.DTOs
{
    /// <summary>
    /// Public self-signup input model (lightweight).
    /// Unlike the admin RegisterModel, this needs no role, address or branch —
    /// only name, email AND mobile, plus password. Email and mobile are both
    /// mandatory; after signup the user can log in with either one.
    /// </summary>
    public class PublicRegisterModel
    {
        [Required(ErrorMessage = "Full Name is Required")]
        public string FullName { get; set; } = string.Empty;

        [Required(ErrorMessage = "Email is required")]
        [EmailAddress(ErrorMessage = "Invalid email format")]
        public string Email { get; set; } = string.Empty;

        [Required(ErrorMessage = "Mobile Number is Required")]
        [Phone(ErrorMessage = "Invalid phone number format")]
        public string MobileNumber { get; set; } = string.Empty;

        [Required(ErrorMessage = "Password is Required")]
        [MinLength(6, ErrorMessage = "Password must be at least 6 characters")]
        [DataType(DataType.Password)]
        public string Password { get; set; } = string.Empty;

        [Required(ErrorMessage = "Confirm Password is Required")]
        [Compare("Password", ErrorMessage = "Password and Confirm Password must match")]
        [DataType(DataType.Password)]
        public string ConfirmPassword { get; set; } = string.Empty;
    }
}
