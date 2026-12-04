

using IPCS_Model.Identity;
using IPCS_Service.Interfaces;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.IdentityModel.Tokens;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using System.Text.RegularExpressions;


namespace IPCS_Service.Implementation
{
    /// <summary>
    /// Service responsible for managing user accounts, authentication, and roles.
    /// </summary>
    public class AccountService : IAccountService
    {
        private readonly UserManager<User> _userManager;
        private readonly RoleManager<IdentityRole> _roleManager;
        private readonly IConfiguration _configuration;


        public AccountService(UserManager<User> userManager, RoleManager<IdentityRole> roleManager, IConfiguration configuration)
        {
            _userManager = userManager;
            _roleManager = roleManager;
            _configuration = configuration;
        }


        /// <summary>
        /// Registers a new user in the system.
        /// </summary>
        public async Task<IdentityResult> RegisterAsync(User user, string password, string roleName)
        {
            try
            {
                if (user == null)
                {
                    throw new ArgumentNullException("Please Enter User Information");
                }

                if (string.IsNullOrEmpty(roleName))
                {
                    throw new ArgumentNullException("Role is required");
                }

                // Provided role exist checking
                if (!await _roleManager.RoleExistsAsync(roleName))
                {
                    throw new Exception($"Role '{roleName}' does not exist");
                }

                // 1. User creating
                var result = await _userManager.CreateAsync(user, password);
                if (!result.Succeeded)
                {
                    return result;
                }

                // 2.assign provided role to  User
                await _userManager.AddToRoleAsync(user, roleName);

                return IdentityResult.Success;
            }
            catch (Exception ex)
            {
                throw new Exception(" Error Registration..!" + ex.Message);
            }
        }

        /// <summary>
        /// Public self-signup (no admin needed).
        /// Email AND mobile are both required and must be unique.
        /// First public signup becomes SuperAdmin; everyone after that gets
        /// no role and stays "pending approval" until an admin assigns one.
        /// Returns true when the new user was made SuperAdmin.
        /// Note: the startup-seeded superadmin@ipcs.com account does not
        /// count as a signup — the first real person to sign up still gets
        /// SuperAdmin even though that system account already exists.
        /// </summary>
        public async Task<bool> PublicRegisterAsync(User user, string password)
        {
            const string seededSuperAdminEmail = "superadmin@ipcs.com";
            const string superAdminRole = "SuperAdmin";

            if (user == null)
            {
                throw new ArgumentNullException("Please Enter User Information");
            }

            user.Email = user.Email!.Trim();
            user.UserName = user.Email;
            user.PhoneNumber = NormalizeMobile(user.PhoneNumber);

            // 1. Duplicate email?
            if (await _userManager.FindByEmailAsync(user.Email) != null)
            {
                throw new Exception("An account with this email already exists.");
            }

            // 2. Mobile must be a Bangladeshi number, and unique.
            if (string.IsNullOrWhiteSpace(user.PhoneNumber)
                || !Regex.IsMatch(user.PhoneNumber, @"^(\+8801|01)[3-9]\d{8}$"))
            {
                throw new Exception("Please enter a valid Bangladeshi mobile number (e.g. 01XXXXXXXXX).");
            }
            if (await _userManager.Users.AnyAsync(u => u.PhoneNumber == user.PhoneNumber))
            {
                throw new Exception("An account with this mobile number already exists.");
            }

            // 3. Is this the first real person to sign up? (Checked BEFORE
            // creating the user — after creation the check would always be true.)
            var isFirstPublicSignup = !await _userManager.Users
                .AnyAsync(u => u.Email != seededSuperAdminEmail);

            // 4. Create the user (Identity enforces the password rules:
            // 6+ chars, digit, upper- and lower-case letter).
            var result = await _userManager.CreateAsync(user, password);
            if (!result.Succeeded)
            {
                throw new Exception(string.Join("; ", result.Errors.Select(e => e.Description)));
            }

            // 5. First public signup = auto SuperAdmin, the rest = pending.
            if (isFirstPublicSignup)
            {
                if (!await _roleManager.RoleExistsAsync(superAdminRole))
                {
                    await _roleManager.CreateAsync(new IdentityRole(superAdminRole));
                }
                await _userManager.AddToRoleAsync(user, superAdminRole);
                return true;
            }

            return false;
        }

        /// <summary>Strips spaces and dashes from a mobile number.</summary>
        private static string? NormalizeMobile(string? mobile)
        {
            if (string.IsNullOrWhiteSpace(mobile)) return mobile;
            return mobile.Replace(" ", string.Empty).Replace("-", string.Empty).Trim();
        }

        /// <summary>
        /// Authenticates a user using Email or Mobile Number.
        /// If login is successful, returns a JWT token.
        /// Mobile input is normalized (spaces/dashes stripped) the same way
        /// signup stores it, so "0171 234 5678" logs in like "01712345678".
        /// </summary>
        public async Task<string?> LoginAsync(string emailOrMobile, string password)
        {
            try
            {
                User? user = null;

                // 1. Try to find user by Email
                if (emailOrMobile.Contains("@"))
                {
                    user = await _userManager.FindByEmailAsync(emailOrMobile);
                }

                // 2. If not found by email or no '@', try searching by Phone Number
                if (user == null)
                {
                    var normalizedMobile = NormalizeMobile(emailOrMobile);
                    user = _userManager.Users.FirstOrDefault(u => u.PhoneNumber == normalizedMobile);
                }

                if (user == null)
                {
                    throw new Exception("User Not Found with this Email or Mobile Number");
                }

                // 3. Check if User is Active (Admin deactivation check)
                if (!user.IsActive)
                {
                    throw new Exception("Your account is deactivated. Please contact Admin.");
                }

                // 4. Check if User is Locked Out (5 wrong attempts)
                if (await _userManager.IsLockedOutAsync(user))
                {
                    var lockoutEnd = await _userManager.GetLockoutEndDateAsync(user);
                    var timeLeft = lockoutEnd.Value - DateTimeOffset.UtcNow;
                    throw new Exception($"Account is locked. Please try again after {Math.Ceiling(timeLeft.TotalMinutes)} minutes.");
                }

                // 5. Validate Password
                if (!await _userManager.CheckPasswordAsync(user, password))
                {
                    // Increment failed attempt counter
                    await _userManager.AccessFailedAsync(user);
                    
                    var failedCount = await _userManager.GetAccessFailedCountAsync(user);
                    int attemptsLeft = 5 - failedCount;

                    if (attemptsLeft <= 0)
                        throw new Exception("Account is locked due to 5 failed attempts. Please try again after 5 minutes.");
                    
                    throw new Exception($"Incorrect Password! You have {attemptsLeft} attempts left.");
                }

                // 6. Reset access fail count on successful login
                await _userManager.ResetAccessFailedCountAsync(user);

                // 5. Check if User has any Role (Waiting System)
                var userRoles = await _userManager.GetRolesAsync(user);
                if (userRoles == null || userRoles.Count == 0)
                {
                    // User is registered but Admin hasn't assigned a role yet
                    throw new Exception("Your account is pending approval. Please wait for Admin to assign a role.");
                }

                // 6. Generate JWT Claims
                var authClaims = new List<Claim>
                {
                    new Claim(ClaimTypes.NameIdentifier, user.Id),
                    new Claim(ClaimTypes.Name, user.UserName!),
                    new Claim(ClaimTypes.Email, user.Email!),
                    new Claim("BranchId", user.BranchId?.ToString() ?? ""),
                    new Claim(JwtRegisteredClaimNames.Jti, Guid.NewGuid().ToString())
                };

                foreach (var userRole in userRoles)
                {
                    authClaims.Add(new Claim(ClaimTypes.Role, userRole));
                }

                var authSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(_configuration["JwtSettings:SecurityKey"]!));

                var expiryMinutesStr = _configuration["JwtSettings:ExpiryInMinutes"];
                double expiryInMinutes = 240; // Default to 4 hours (240 minutes)
                if (!string.IsNullOrEmpty(expiryMinutesStr) && double.TryParse(expiryMinutesStr, out double parsedExpiry) && parsedExpiry > 0)
                {
                    expiryInMinutes = parsedExpiry;
                }
                
                // Ensure at least 4 hours (240 minutes)
                if (expiryInMinutes < 240)
                {
                    expiryInMinutes = 240;
                }

                var token = new JwtSecurityToken(
                    issuer: _configuration["JwtSettings:ValidIssuer"],
                    audience: _configuration["JwtSettings:ValidAudience"],
                    expires: DateTime.UtcNow.AddMinutes(expiryInMinutes),
                    claims: authClaims,
                    signingCredentials: new SigningCredentials(authSigningKey, SecurityAlgorithms.HmacSha256)
                );

                return new JwtSecurityTokenHandler().WriteToken(token);
            }
            catch (Exception ex)
            {
                throw new Exception(ex.Message);
            }
        }

        /// <summary>
        /// Creates a new role in the system if it doesn't exist.
        /// </summary>
        public async Task<bool> CreateRoleAsync (string roleName)
        {
            try
            {
                if (string.IsNullOrEmpty(roleName))
                {
                    throw new Exception("Please Enter RoleName");
                }

                if (!await _roleManager.RoleExistsAsync(roleName))
                {
                    await _roleManager.CreateAsync(new IdentityRole(roleName));
                    return true;
                }
                // if role already exist
                return false;
            

            }

            catch (Exception ex)
            {
                throw new Exception("Error Creating Role...");
            }
        }

        /// <summary>
        /// Assigns a specific role to a user.
        /// </summary>
        public async Task<bool> AssignRoleAsync(string email, string roleName)
        {
            try
            {
                var user = await _userManager.FindByEmailAsync(email);
                if (user == null)
                {
                    throw new Exception("User Not Found");
                }

                if (!await _roleManager.RoleExistsAsync(roleName))
                {
                    throw new Exception("Role Not Found");
                }

                await _userManager.AddToRoleAsync(user, roleName);
                return true;
            }

            catch (Exception ex)
            {
                throw new Exception("Role Assigning Error: " + ex.Message);
            }
        }

        /// <summary>
        /// Removes a specific role from a user.
        /// </summary>
        public async Task<bool> RemoveRoleAsync(string email, string roleName)
        {
            try
            {
                var user = await _userManager.FindByEmailAsync(email);
                if (user == null) throw new Exception("User Not Found");

                var result = await _userManager.RemoveFromRoleAsync(user, roleName);
                return result.Succeeded;
            }
            catch (Exception ex)
            {
                throw new Exception("Role Removing Error: " + ex.Message);
            }
        }

        /// <summary>
        /// Toggles the IsActive status of a user (Deactivate/Activate).
        /// </summary>
        public async Task<bool> ToggleUserStatusAsync(string email)
        {
            try
            {
                var user = await _userManager.FindByEmailAsync(email);
                if (user == null) throw new Exception("User Not Found");

                user.IsActive = !user.IsActive;
                var result = await _userManager.UpdateAsync(user);
                return result.Succeeded;
            }
            catch (Exception ex)
            {
                throw new Exception("Error Toggling Status: " + ex.Message);
            }
        }

        public async Task<User?> GetUserByEmailOrMobileAsync(string emailOrMobile)
        {
            if (emailOrMobile.Contains("@"))
            {
                return await _userManager.FindByEmailAsync(emailOrMobile);
            }
            var normalizedMobile = NormalizeMobile(emailOrMobile);
            return _userManager.Users.FirstOrDefault(u => u.PhoneNumber == normalizedMobile);
        }

        public async Task<IList<string>> GetUserRolesAsync(string email)
        {
            var user = await _userManager.FindByEmailAsync(email);
            if (user == null) return new List<string>();
            return await _userManager.GetRolesAsync(user);
        }

        public async Task<IdentityResult> DeleteUserAsync(string userId, string currentUserId)
        {
            var user = await _userManager.FindByIdAsync(userId);
            if (user == null)
            {
                return IdentityResult.Failed(new IdentityError { Description = "User not found." });
            }

            var roles = await _userManager.GetRolesAsync(user);
            bool isTargetSuperAdmin = roles.Contains("SuperAdmin");

            if (isTargetSuperAdmin)
            {
                // Rule 1: Nobody else can delete a SuperAdmin
                if (userId != currentUserId)
                {
                    return IdentityResult.Failed(new IdentityError { Description = "Super Administrators cannot be deleted by others." });
                }

                // Rule 2: SuperAdmin can only delete themselves if another SuperAdmin exists
                var allSuperAdmins = await _userManager.GetUsersInRoleAsync("SuperAdmin");
                if (allSuperAdmins.Count <= 1)
                {
                    return IdentityResult.Failed(new IdentityError { Description = "You are the only Super Administrator. Please assign another Super Administrator before deleting your account." });
                }
            }

            // Remove the user from all roles first: deleting a user that still
            // holds roles fails on the AspNetUserRoles foreign key.
            if (roles.Count > 0)
            {
                await _userManager.RemoveFromRolesAsync(user, roles);
            }

            return await _userManager.DeleteAsync(user);
        }
    }
}

