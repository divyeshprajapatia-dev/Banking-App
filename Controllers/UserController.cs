using Microsoft.AspNetCore.Mvc;
using LocalBankingApp.Models;
using LocalBankingApp.Services;

namespace LocalBankingApp.Controllers;

[ApiController]
[Route("api/[controller]")]
public class UserController : ControllerBase
{
    private readonly DatabaseService _dbService;

    public UserController(DatabaseService dbService)
    {
        _dbService = dbService;
    }

    // ── GET /api/user/{id}/balance ───────────────────────────────────────────
    [HttpGet("{id}/balance")]
    public IActionResult GetBalance(int id)
    {
        var db   = _dbService.GetDatabase();
        var user = db.Users.FirstOrDefault(u => u.Id == id);
        if (user == null) return NotFound(new { message = "User not found" });

        return Ok(new
        {
            balance       = user.Balance,
            isFrozen      = user.IsFrozen,
            accountNumber = user.AccountNumber,
            username      = user.Username,
            createdAt     = user.CreatedAt
        });
    }

    // ── Request DTOs ─────────────────────────────────────────────────────────
    public class AmountRequest       { public decimal Amount { get; set; } }
    public class TransferRequest     { public int ToUserId { get; set; } public decimal Amount { get; set; } }
    public class ChangePasswordRequest
    {
        public string CurrentPassword { get; set; } = string.Empty;
        public string NewPassword     { get; set; } = string.Empty;
    }

    // ── POST /api/user/{id}/deposit ──────────────────────────────────────────
    [HttpPost("{id}/deposit")]
    public IActionResult Deposit(int id, [FromBody] AmountRequest request)
    {
        if (request.Amount <= 0) return BadRequest(new { message = "Amount must be positive" });

        var db   = _dbService.GetDatabase();
        var user = db.Users.FirstOrDefault(u => u.Id == id);
        if (user == null) return NotFound(new { message = "User not found" });
        if (user.IsFrozen) return StatusCode(403, new { message = "Account is frozen. Contact support." });

        user.Balance += request.Amount;
        AddTransaction(db, id, "Deposit", request.Amount, "Cash Deposit");
        _dbService.SaveDatabase(db);

        return Ok(new { message = "Deposit successful", newBalance = user.Balance });
    }

    // ── POST /api/user/{id}/withdraw ─────────────────────────────────────────
    [HttpPost("{id}/withdraw")]
    public IActionResult Withdraw(int id, [FromBody] AmountRequest request)
    {
        if (request.Amount <= 0) return BadRequest(new { message = "Amount must be positive" });

        var db   = _dbService.GetDatabase();
        var user = db.Users.FirstOrDefault(u => u.Id == id);
        if (user == null) return NotFound(new { message = "User not found" });
        if (user.IsFrozen) return StatusCode(403, new { message = "Account is frozen. Contact support." });
        if (user.Balance < request.Amount) return BadRequest(new { message = "Insufficient funds" });

        user.Balance -= request.Amount;
        AddTransaction(db, id, "Withdraw", request.Amount, "Cash Withdrawal");
        _dbService.SaveDatabase(db);

        return Ok(new { message = "Withdrawal successful", newBalance = user.Balance });
    }

    // ── POST /api/user/{id}/transfer ─────────────────────────────────────────
    [HttpPost("{id}/transfer")]
    public IActionResult Transfer(int id, [FromBody] TransferRequest request)
    {
        if (request.Amount <= 0) return BadRequest(new { message = "Amount must be positive" });
        if (id == request.ToUserId) return BadRequest(new { message = "Cannot transfer to yourself" });

        var db       = _dbService.GetDatabase();
        var fromUser = db.Users.FirstOrDefault(u => u.Id == id);
        var toUser   = db.Users.FirstOrDefault(u => u.Id == request.ToUserId);

        if (fromUser == null) return NotFound(new { message = "Sender not found" });
        if (toUser   == null) return NotFound(new { message = "Recipient not found" });
        if (fromUser.IsFrozen) return StatusCode(403, new { message = "Your account is frozen. Contact support." });
        if (toUser.IsFrozen)   return BadRequest(new { message = "Recipient's account is frozen" });
        if (fromUser.Balance < request.Amount) return BadRequest(new { message = "Insufficient funds" });

        fromUser.Balance -= request.Amount;
        toUser.Balance   += request.Amount;

        var nextId = db.Transactions.Any() ? db.Transactions.Max(t => t.Id) + 1 : 1;
        var refCode = GenerateRef();

        db.Transactions.Add(new Transaction
        {
            Id          = nextId,
            UserId      = fromUser.Id,
            Type        = "Transfer Out",
            Amount      = request.Amount,
            Timestamp   = DateTime.UtcNow,
            Description = $"Transfer to {toUser.Username} ({toUser.AccountNumber})",
            Reference   = refCode
        });
        db.Transactions.Add(new Transaction
        {
            Id          = nextId + 1,
            UserId      = toUser.Id,
            Type        = "Transfer In",
            Amount      = request.Amount,
            Timestamp   = DateTime.UtcNow,
            Description = $"Transfer from {fromUser.Username}",
            Reference   = refCode
        });

        _dbService.SaveDatabase(db);
        return Ok(new { message = "Transfer successful", newBalance = fromUser.Balance });
    }

    // ── GET /api/user/{id}/transactions ─────────────────────────────────────
    [HttpGet("{id}/transactions")]
    public IActionResult GetTransactions(int id)
    {
        var db   = _dbService.GetDatabase();
        var list = db.Transactions
            .Where(t => t.UserId == id)
            .OrderByDescending(t => t.Timestamp)
            .ToList();
        return Ok(list);
    }

    // ── POST /api/user/{id}/changepassword ───────────────────────────────────
    [HttpPost("{id}/changepassword")]
    public IActionResult ChangePassword(int id, [FromBody] ChangePasswordRequest req)
    {
        if (string.IsNullOrWhiteSpace(req.NewPassword) || req.NewPassword.Length < 4)
            return BadRequest(new { message = "New password must be at least 4 characters" });

        var db   = _dbService.GetDatabase();
        var user = db.Users.FirstOrDefault(u => u.Id == id);
        if (user == null) return NotFound(new { message = "User not found" });
        if (user.Password != req.CurrentPassword) return BadRequest(new { message = "Current password is incorrect" });

        user.Password = req.NewPassword;
        _dbService.SaveDatabase(db);
        return Ok(new { message = "Password changed successfully" });
    }

    // ── Helpers ──────────────────────────────────────────────────────────────
    private static void AddTransaction(
        Services.Database db, int userId, string type, decimal amount, string description)
    {
        db.Transactions.Add(new Transaction
        {
            Id          = db.Transactions.Any() ? db.Transactions.Max(t => t.Id) + 1 : 1,
            UserId      = userId,
            Type        = type,
            Amount      = amount,
            Timestamp   = DateTime.UtcNow,
            Description = description,
            Reference   = GenerateRef()
        });
    }

    private static string GenerateRef()
    {
        const string chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
        var rng = new Random();
        return "REF-" + new string(Enumerable.Range(0, 6).Select(_ => chars[rng.Next(chars.Length)]).ToArray());
    }
}
