using Microsoft.AspNetCore.Mvc;
using LocalBankingApp.Models;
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

    // ── GET /api/admin/stats ─────────────────────────────────────────────────
    [HttpGet("stats")]
    public IActionResult GetStats()
    {
        var db = _dbService.GetDatabase();
        var regularUsers = db.Users.Where(u => u.Role != "Admin").ToList();
        return Ok(new
        {
            totalUsers        = regularUsers.Count,
            frozenUsers       = regularUsers.Count(u => u.IsFrozen),
            totalBalance      = regularUsers.Sum(u => u.Balance),
            totalTransactions = db.Transactions.Count
        });
    }

    // ── GET /api/admin/users ─────────────────────────────────────────────────
    [HttpGet("users")]
    public IActionResult GetAllUsers()
    {
        var db = _dbService.GetDatabase();
        var safeUsers = db.Users
            .Where(u => u.Role != "Admin")
            .Select(u => new
            {
                u.Id,
                u.Username,
                u.Role,
                u.Balance,
                u.IsFrozen,
                u.AccountNumber,
                u.CreatedAt
            });
        return Ok(safeUsers);
    }

    // ── GET /api/admin/transactions ──────────────────────────────────────────
    [HttpGet("transactions")]
    public IActionResult GetAllTransactions()
    {
        var db = _dbService.GetDatabase();
        return Ok(db.Transactions.OrderByDescending(t => t.Timestamp));
    }

    // ── GET /api/admin/users/{id}/transactions ───────────────────────────────
    [HttpGet("users/{id}/transactions")]
    public IActionResult GetUserTransactions(int id)
    {
        var db = _dbService.GetDatabase();
        var list = db.Transactions
            .Where(t => t.UserId == id)
            .OrderByDescending(t => t.Timestamp)
            .ToList();
        return Ok(list);
    }

    // ── POST /api/admin/users/{id}/freeze ───────────────────────────────────
    [HttpPost("users/{id}/freeze")]
    public IActionResult ToggleFreeze(int id)
    {
        var db = _dbService.GetDatabase();
        var user = db.Users.FirstOrDefault(u => u.Id == id);
        if (user == null) return NotFound(new { message = "User not found" });
        if (user.Role == "Admin") return BadRequest(new { message = "Cannot freeze admin accounts" });

        user.IsFrozen = !user.IsFrozen;
        _dbService.SaveDatabase(db);
        return Ok(new { isFrozen = user.IsFrozen, message = user.IsFrozen ? "Account frozen" : "Account unfrozen" });
    }

    // ── POST /api/admin/users/{id}/adjust ───────────────────────────────────
    public class AdjustRequest
    {
        public decimal Amount  { get; set; }
        public string  AdjType { get; set; } = "Credit"; // "Credit" or "Debit"
        public string  Reason  { get; set; } = string.Empty;
    }

    [HttpPost("users/{id}/adjust")]
    public IActionResult AdjustBalance(int id, [FromBody] AdjustRequest req)
    {
        if (req.Amount <= 0) return BadRequest(new { message = "Amount must be positive" });

        var db   = _dbService.GetDatabase();
        var user = db.Users.FirstOrDefault(u => u.Id == id);
        if (user == null) return NotFound(new { message = "User not found" });

        if (req.AdjType == "Credit")
        {
            user.Balance += req.Amount;
        }
        else
        {
            if (user.Balance < req.Amount) return BadRequest(new { message = "Insufficient balance for debit adjustment" });
            user.Balance -= req.Amount;
        }

        var txRef = GenerateRef();
        db.Transactions.Add(new Transaction
        {
            Id          = db.Transactions.Any() ? db.Transactions.Max(t => t.Id) + 1 : 1,
            UserId      = id,
            Type        = req.AdjType == "Credit" ? "Admin Credit" : "Admin Debit",
            Amount      = req.Amount,
            Timestamp   = DateTime.UtcNow,
            Description = string.IsNullOrWhiteSpace(req.Reason) ? $"Admin {req.AdjType}" : req.Reason,
            Reference   = txRef
        });

        _dbService.SaveDatabase(db);
        return Ok(new { newBalance = user.Balance, message = $"Balance adjusted by admin ({req.AdjType})" });
    }

    // ── DELETE /api/admin/users/{id} ────────────────────────────────────────
    [HttpDelete("users/{id}")]
    public IActionResult DeleteUser(int id)
    {
        var db = _dbService.GetDatabase();
        var user = db.Users.FirstOrDefault(u => u.Id == id);
        if (user == null) return NotFound(new { message = "User not found" });
        if (user.Role == "Admin") return BadRequest(new { message = "Cannot delete admin accounts" });

        db.Users.Remove(user);
        db.Transactions.RemoveAll(t => t.UserId == id);
        _dbService.SaveDatabase(db);
        return Ok(new { message = $"User '{user.Username}' deleted" });
    }

    // ── Helpers ──────────────────────────────────────────────────────────────
    private static string GenerateRef()
    {
        const string chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
        var rng = new Random();
        return "REF-" + new string(Enumerable.Range(0, 6).Select(_ => chars[rng.Next(chars.Length)]).ToArray());
    }
}
