using Microsoft.AspNetCore.Mvc;
using LocalBankingApp.Services;

namespace LocalBankingApp.Controllers;

[ApiController]
[Route("api/[controller]")]
public class AdminController : ControllerBase
{
    private readonly DatabaseService _dbService;

    public AdminController(DatabaseService dbService)
    {
        _dbService = dbService;
    }

    [HttpGet("users")]
    public IActionResult GetAllUsers()
    {
        var db = _dbService.GetDatabase();
        // Return users without passwords
        var safeUsers = db.Users.Select(u => new
        {
            u.Id,
            u.Username,
            u.Role,
            u.Balance
        });
        return Ok(safeUsers);
    }

    [HttpGet("transactions")]
    public IActionResult GetAllTransactions()
    {
        var db = _dbService.GetDatabase();
        return Ok(db.Transactions.OrderByDescending(t => t.Timestamp));
    }
}
