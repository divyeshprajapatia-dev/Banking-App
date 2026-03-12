namespace LocalBankingApp.Models;

public class User
{
    public int Id { get; set; }
    public string Username { get; set; } = string.Empty;
    public string Password { get; set; } = string.Empty;
    public string Role { get; set; } = "User"; // "Admin" or "User"
    public decimal Balance { get; set; }
    public bool IsFrozen { get; set; } = false;

    /// <summary>
    /// 10-digit account number derived from registration ID, e.g. "4000100002"
    /// Stored so it never changes even if Id ordering shifts.
    /// </summary>
    public string AccountNumber { get; set; } = string.Empty;

    /// <summary>Timestamp when the account was created (UTC)</summary>
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}
