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

    [HttpGet("{id}/balance")]
    public IActionResult GetBalance(int id)
    {
        var db = _dbService.GetDatabase();
        var user = db.Users.FirstOrDefault(u => u.Id == id);
        if (user == null) return NotFound("User not found");

        return Ok(new { balance = user.Balance });
    }

    public class AmountRequest
    {
        public decimal Amount { get; set; }
    }

    public class TransferRequest
    {
        public int ToUserId { get; set; }
        public decimal Amount { get; set; }
    }

    [HttpPost("{id}/deposit")]
    public IActionResult Deposit(int id, [FromBody] AmountRequest request)
    {
        if (request.Amount <= 0) return BadRequest("Amount must be positive");

        var db = _dbService.GetDatabase();
        var user = db.Users.FirstOrDefault(u => u.Id == id);
        if (user == null) return NotFound("User not found");

        user.Balance += request.Amount;

        var transaction = new Transaction
        {
            Id = db.Transactions.Any() ? db.Transactions.Max(t => t.Id) + 1 : 1,
            UserId = id,
            Type = "Deposit",
            Amount = request.Amount,
            Timestamp = DateTime.UtcNow,
            Description = "Deposit"
        };
        db.Transactions.Add(transaction);
        _dbService.SaveDatabase(db);

        return Ok(new { message = "Deposit successful", newBalance = user.Balance });
    }

    [HttpPost("{id}/withdraw")]
    public IActionResult Withdraw(int id, [FromBody] AmountRequest request)
    {
        if (request.Amount <= 0) return BadRequest("Amount must be positive");

        var db = _dbService.GetDatabase();
        var user = db.Users.FirstOrDefault(u => u.Id == id);
        if (user == null) return NotFound("User not found");

        if (user.Balance < request.Amount) return BadRequest("Insufficient funds");

        user.Balance -= request.Amount;

        var transaction = new Transaction
        {
            Id = db.Transactions.Any() ? db.Transactions.Max(t => t.Id) + 1 : 1,
            UserId = id,
            Type = "Withdraw",
            Amount = request.Amount,
            Timestamp = DateTime.UtcNow,
            Description = "Withdrawal"
        };
        db.Transactions.Add(transaction);
        _dbService.SaveDatabase(db);

        return Ok(new { message = "Withdrawal successful", newBalance = user.Balance });
    }

    [HttpPost("{id}/transfer")]
    public IActionResult Transfer(int id, [FromBody] TransferRequest request)
    {
        if (request.Amount <= 0) return BadRequest("Amount must be positive");
        if (id == request.ToUserId) return BadRequest("Cannot transfer to self");

        var db = _dbService.GetDatabase();
        var fromUser = db.Users.FirstOrDefault(u => u.Id == id);
        var toUser = db.Users.FirstOrDefault(u => u.Id == request.ToUserId);

        if (fromUser == null) return NotFound("Sender not found");
        if (toUser == null) return NotFound("Recipient not found");
        if (fromUser.Balance < request.Amount) return BadRequest("Insufficient funds");

        // Execute transfer
        fromUser.Balance -= request.Amount;
        toUser.Balance += request.Amount;

        // Create transaction records
        var nextTxId = db.Transactions.Any() ? db.Transactions.Max(t => t.Id) + 1 : 1;

        db.Transactions.Add(new Transaction
        {
            Id = nextTxId,
            UserId = fromUser.Id,
            Type = "Transfer Out",
            Amount = request.Amount,
            Timestamp = DateTime.UtcNow,
            Description = $"Transfer to {toUser.Username}"
        });

        db.Transactions.Add(new Transaction
        {
            Id = nextTxId + 1,
            UserId = toUser.Id,
            Type = "Transfer In",
            Amount = request.Amount,
            Timestamp = DateTime.UtcNow,
            Description = $"Transfer from {fromUser.Username}"
        });

        _dbService.SaveDatabase(db);

        return Ok(new { message = "Transfer successful", newBalance = fromUser.Balance });
    }

    [HttpGet("{id}/transactions")]
    public IActionResult GetTransactions(int id)
    {
        var db = _dbService.GetDatabase();
        var list = db.Transactions.Where(t => t.UserId == id).OrderByDescending(t => t.Timestamp).ToList();
        return Ok(list);
    }
}
