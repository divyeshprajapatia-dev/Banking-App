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
        var db = _dbService.GetDatabase();
        var user = db.Users.FirstOrDefault(u => u.Username == request.Username && u.Password == request.Password);

        if (user == null)
        {
            return Unauthorized(new { message = "Invalid username or password" });
        }

        // Return user details (In a real app, you would return a JWT token here)
        return Ok(new { id = user.Id, username = user.Username, role = user.Role });
    }

    [HttpPost("register")]
    public IActionResult Register([FromBody] LoginRequest request)
    {
        var db = _dbService.GetDatabase();
        if (db.Users.Any(u => u.Username == request.Username))
        {
            return BadRequest(new { message = "Username already exists" });
        }

        var newUser = new User
        {
            Id = db.Users.Any() ? db.Users.Max(u => u.Id) + 1 : 1,
            Username = request.Username,
            Password = request.Password, // In a real app, hash this!
            Role = "User",
            Balance = 0
        };

        db.Users.Add(newUser);
        _dbService.SaveDatabase(db);

        return Ok(new { message = "User registered successfully", id = newUser.Id });
    }
}
