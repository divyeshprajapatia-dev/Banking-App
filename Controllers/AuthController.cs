using Microsoft.AspNetCore.Mvc;
using LocalBankingApp.Models;
using LocalBankingApp.Services;

namespace LocalBankingApp.Controllers;

[ApiController]
[Route("api/[controller]")]
public class AuthController : ControllerBase
{
    private readonly DatabaseService _dbService;

    public AuthController(DatabaseService dbService)
    {
        _dbService = dbService;
    }

    public class LoginRequest
    {
        public string Username { get; set; } = string.Empty;
        public string Password { get; set; } = string.Empty;
    }

    [HttpPost("login")]
    public IActionResult Login([FromBody] LoginRequest request)
    {
        var db   = _dbService.GetDatabase();
        var user = db.Users.FirstOrDefault(u =>
            u.Username == request.Username && u.Password == request.Password);

        if (user == null)
            return Unauthorized(new { message = "Invalid username or password" });

        return Ok(new
        {
            id            = user.Id,
            username      = user.Username,
            role          = user.Role,
            accountNumber = user.AccountNumber,
            isFrozen      = user.IsFrozen
        });
    }

    [HttpPost("register")]
    public IActionResult Register([FromBody] LoginRequest request)
    {
        if (string.IsNullOrWhiteSpace(request.Username) || request.Username.Length < 3)
            return BadRequest(new { message = "Username must be at least 3 characters" });
        if (string.IsNullOrWhiteSpace(request.Password) || request.Password.Length < 4)
            return BadRequest(new { message = "Password must be at least 4 characters" });

        var db = _dbService.GetDatabase();
        if (db.Users.Any(u => u.Username.ToLower() == request.Username.ToLower()))
            return BadRequest(new { message = "Username already exists" });

        var newId = db.Users.Any() ? db.Users.Max(u => u.Id) + 1 : 1;
        var newUser = new User
        {
            Id            = newId,
            Username      = request.Username,
            Password      = request.Password,
            Role          = "User",
            Balance       = 0,
            AccountNumber = DatabaseService.GenerateAccountNumber(newId),
            CreatedAt     = DateTime.UtcNow
        };

        db.Users.Add(newUser);
        _dbService.SaveDatabase(db);

        return Ok(new { message = "Account created successfully", id = newUser.Id });
    }
}
